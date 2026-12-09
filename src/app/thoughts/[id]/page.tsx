import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { addEvidence, addThoughtConnection, updateThought } from "@/app/actions";
import { signOut } from "@/app/auth-actions";
import { createClient } from "@/lib/supabase/server";

type ThoughtDetailProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string; evidence?: string; connection?: string }>;
};

export default async function ThoughtDetailPage({ params, searchParams }: ThoughtDetailProps) {
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [
    { data: thought, error },
    { data: revisions },
    { data: events },
    { data: evidenceLinks },
    { data: outgoing },
    { data: incoming },
    { data: otherThoughts },
  ] = await Promise.all([
    supabase.from("thoughts").select("*").eq("id", id).single(),
    supabase.from("thought_revisions").select("id, revision_number, title, body, change_note, created_at").eq("thought_id", id).order("revision_number", { ascending: false }),
    supabase.from("timeline_events").select("id, event_type, summary, created_at").eq("thought_id", id).order("created_at", { ascending: false }),
    supabase.from("thought_evidence").select("id, relationship, interpretation, created_at, evidence:evidence!thought_evidence_evidence_id_fkey(id, description, source_title, source_url, source_type)").eq("thought_id", id).order("created_at", { ascending: false }),
    supabase.from("thought_connections").select("id, relationship, note, created_at, target:thoughts!thought_connections_target_thought_id_fkey(id, title, kind)").eq("source_thought_id", id).order("created_at", { ascending: false }),
    supabase.from("thought_connections").select("id, relationship, note, created_at, source:thoughts!thought_connections_source_thought_id_fkey(id, title, kind)").eq("target_thought_id", id).order("created_at", { ascending: false }),
    supabase.from("thoughts").select("id, title, kind").neq("id", id).neq("status", "archived").order("updated_at", { ascending: false }).limit(100),
  ]);

  if (error || !thought) notFound();

  const messages: Record<string, string> = {
    "invalid-evidence": "Check the evidence description and field lengths.",
    "invalid-evidence-url": "Use a valid HTTP or HTTPS source URL.",
    "evidence-save-failed": "Evidence could not be attached. Confirm the database migration has been applied.",
    "invalid-connection": "Choose a different thought and keep the note under 2,000 characters.",
    "connection-save-failed": "The connection could not be saved. It may already exist or the selected thought may be unavailable.",
    "save-failed": "The update could not be saved. Please try again.",
  };

  return (
    <main className="app-shell narrow-shell">
      <header className="app-header">
        <Link className="wordmark" href="/">continuum<span>.</span></Link>
        <div className="header-actions">
          <Link className="text-button" href="/thoughts">All thoughts</Link>
          <form action={signOut}><button className="text-button" type="submit">Sign out</button></form>
        </div>
      </header>
      <section className="detail-heading">
        <p className="eyebrow">{thought.kind.toUpperCase()} / THOUGHT HISTORY</p>
        <h1 className="page-title">{thought.title}</h1>
        <p className="detail-meta">Created {new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(thought.created_at))}</p>
      </section>

      {query.saved === "1" ? <p className="notice success" role="status">Your thought was saved. A revision was added if its content changed.</p> : null}
      {query.evidence === "added" ? <p className="notice success" role="status">Evidence attached. Its source and relationship are now part of this thought&apos;s history.</p> : null}
      {query.connection === "added" ? <p className="notice success" role="status">Thought connection created.</p> : null}
      {query.error ? <p className="notice error" role="alert">{messages[query.error] ?? "Something went wrong. Please try again."}</p> : null}

      <section className="detail-section">
        <div className="section-heading"><h2>Current thinking</h2><span>{thought.status.replace("_", " ")}</span></div>
        <form action={updateThought} className="stack-form thought-form">
          <input type="hidden" name="id" value={thought.id} />
          <label htmlFor="title">Title</label>
          <input id="title" name="title" required maxLength={200} defaultValue={thought.title} />
          <label htmlFor="body">Notes</label>
          <textarea id="body" name="body" rows={8} defaultValue={thought.body} />
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={thought.status}>
            <option value="active">Active</option>
            <option value="on_hold">On hold</option>
            <option value="resolved">Resolved</option>
            <option value="archived">Archived</option>
          </select>
          <div className="form-actions"><button type="submit" className="primary-button">Save changes</button></div>
        </form>
      </section>

      <section className="detail-section">
        <div className="section-heading"><h2>Evidence</h2><span>{evidenceLinks?.length ?? 0} sources</span></div>
        <form action={addEvidence} className="stack-form thought-form subform">
          <input type="hidden" name="thought_id" value={thought.id} />
          <label htmlFor="evidence-description">What does this evidence contain?</label>
          <textarea id="evidence-description" name="description" rows={3} required maxLength={5000} placeholder="Summarize the observation, finding, or source." />
          <label htmlFor="source-title">Source title <span className="optional-label">OPTIONAL</span></label>
          <input id="source-title" name="source_title" maxLength={300} placeholder="Article, paper, conversation…" />
          <label htmlFor="source-url">Source URL <span className="optional-label">OPTIONAL</span></label>
          <input id="source-url" name="source_url" type="url" placeholder="https://" />
          <div className="form-grid">
            <div>
              <label htmlFor="source-type">Source type</label>
              <select id="source-type" name="source_type" defaultValue="url">
                <option value="url">Web page</option>
                <option value="document">Document</option>
                <option value="conversation">Conversation</option>
                <option value="observation">Observation</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="evidence-relationship">Relationship</label>
              <select id="evidence-relationship" name="relationship" defaultValue="supports">
                <option value="supports">Supports this thought</option>
                <option value="challenges">Challenges this thought</option>
                <option value="context">Provides context</option>
              </select>
            </div>
          </div>
          <label htmlFor="interpretation">Why does it matter? <span className="optional-label">OPTIONAL</span></label>
          <textarea id="interpretation" name="interpretation" rows={2} maxLength={3000} placeholder="Your interpretation of this source." />
          <div className="form-actions"><button type="submit" className="primary-button">Attach evidence</button></div>
        </form>

        {evidenceLinks?.length ? (
          <ul className="resource-list">
            {evidenceLinks.map((item) => {
              const source = Array.isArray(item.evidence) ? item.evidence[0] : item.evidence;
              if (!source) return null;
              return (
                <li className="resource-item" key={item.id}>
                  <div className="resource-topline"><span className={`relationship-tag relation-${item.relationship}`}>{item.relationship}</span><time dateTime={item.created_at}>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(item.created_at))}</time></div>
                  <h3>{source.source_url ? <a href={source.source_url} target="_blank" rel="noreferrer">{source.source_title || source.source_url}</a> : source.source_title || source.source_type}</h3>
                  <p>{source.description}</p>
                  {item.interpretation ? <p className="resource-interpretation">{item.interpretation}</p> : null}
                </li>
              );
            })}
          </ul>
        ) : <p className="muted-copy">No evidence attached yet. Keep sources and your interpretation alongside the thought they inform.</p>}
      </section>

      <section className="detail-section">
        <div className="section-heading"><h2>Connections</h2><span>{(outgoing?.length ?? 0) + (incoming?.length ?? 0)} links</span></div>
        <form action={addThoughtConnection} className="stack-form thought-form subform">
          <input type="hidden" name="thought_id" value={thought.id} />
          <label htmlFor="target-thought">Connect to another thought</label>
          <select id="target-thought" name="target_thought_id" required defaultValue="">
            <option value="" disabled>Select a thought…</option>
            {otherThoughts?.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
          <label htmlFor="connection-relationship">How are they related?</label>
          <select id="connection-relationship" name="relationship" defaultValue="related_to">
            <option value="supports">Supports</option>
            <option value="challenges">Challenges</option>
            <option value="refines">Refines</option>
            <option value="derives_from">Derives from</option>
            <option value="related_to">Related to</option>
            <option value="duplicates">Duplicates</option>
          </select>
          <label htmlFor="connection-note">Context <span className="optional-label">OPTIONAL</span></label>
          <textarea id="connection-note" name="note" rows={2} maxLength={2000} placeholder="Explain the relationship." />
          <div className="form-actions"><button type="submit" className="primary-button" disabled={!otherThoughts?.length}>Create connection</button></div>
        </form>

        <ul className="resource-list connection-list">
          {outgoing?.map((item) => {
            const target = Array.isArray(item.target) ? item.target[0] : item.target;
            if (!target) return null;
            return <li className="resource-item" key={item.id}><div className="resource-topline"><span className="relationship-tag">{item.relationship.replace(/_/g, " ")}</span><span className="direction-label">FROM THIS THOUGHT</span></div><h3><Link href={`/thoughts/${target.id}`}>{target.title}</Link></h3>{item.note ? <p>{item.note}</p> : null}</li>;
          })}
          {incoming?.map((item) => {
            const source = Array.isArray(item.source) ? item.source[0] : item.source;
            if (!source) return null;
            return <li className="resource-item" key={item.id}><div className="resource-topline"><span className="relationship-tag">{item.relationship.replace(/_/g, " ")}</span><span className="direction-label">TO THIS THOUGHT</span></div><h3><Link href={`/thoughts/${source.id}`}>{source.title}</Link></h3>{item.note ? <p>{item.note}</p> : null}</li>;
          })}
        </ul>
        {!outgoing?.length && !incoming?.length ? <p className="muted-copy">No connections yet. Link this thought to another idea to make the relationships visible.</p> : null}
      </section>

      <section className="detail-section timeline-section">
        <div className="section-heading"><h2>Activity timeline</h2><span>{events?.length ?? 0} events</span></div>
        {events?.length ? (
          <ol className="timeline">
            {events.map((event) => (
              <li key={event.id} className="timeline-item">
                <div className="timeline-marker" />
                <div className="timeline-content">
                  <div className="timeline-topline">
                    <strong>{event.event_type.replace(/_/g, " ")}</strong>
                    <time dateTime={event.created_at}>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.created_at))}</time>
                  </div>
                  <p>{event.summary || "Thought activity recorded."}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="muted-copy">Activity will appear here as this thought develops.</p>}
      </section>

      <section className="detail-section timeline-section">
        <div className="section-heading"><h2>Revision history</h2><span>{revisions?.length ?? 0} versions</span></div>
        {revisions?.length ? (
          <ol className="timeline">
            {revisions.map((revision) => (
              <li key={revision.id} className="timeline-item">
                <div className="timeline-marker" />
                <div className="timeline-content">
                  <div className="timeline-topline">
                    <strong>Version {revision.revision_number}</strong>
                    <time dateTime={revision.created_at}>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(revision.created_at))}</time>
                  </div>
                  <h3>{revision.title}</h3>
                  <p>{revision.body || "No additional notes in this version."}</p>
                  {revision.change_note ? <small>{revision.change_note}</small> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="muted-copy">No revision history is available yet.</p>}
      </section>
    </main>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { updateThought } from "@/app/actions";
import { signOut } from "@/app/auth-actions";
import { createClient } from "@/lib/supabase/server";

type ThoughtDetailProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
};

export default async function ThoughtDetailPage({ params, searchParams }: ThoughtDetailProps) {
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: thought, error }, { data: revisions }] = await Promise.all([
    supabase.from("thoughts").select("*").eq("id", id).single(),
    supabase.from("thought_revisions").select("id, revision_number, title, body, change_note, created_at").eq("thought_id", id).order("revision_number", { ascending: false }),
  ]);

  if (error || !thought) notFound();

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
      {query.error ? <p className="notice error" role="alert">The update could not be saved. Please try again.</p> : null}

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

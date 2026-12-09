import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/auth-actions";
import { createClient } from "@/lib/supabase/server";

const kinds = ["idea", "question", "hypothesis", "observation", "interpretation", "decision"] as const;
const statuses = ["active", "on_hold", "resolved", "archived"] as const;

type ThoughtsPageProps = {
  searchParams: Promise<{ q?: string; kind?: string; status?: string }>;
};

export default async function ThoughtsPage({ searchParams }: ThoughtsPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Restrict the query to ordinary Unicode letters, numbers, spaces, and
  // hyphens before embedding it in PostgREST's OR-filter expression.
  const q = (params.q ?? "").slice(0, 100).replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();
  const kind = kinds.includes(params.kind as (typeof kinds)[number]) ? params.kind : "";
  const status = statuses.includes(params.status as (typeof statuses)[number]) ? params.status : "";

  let thoughtsQuery = supabase
    .from("thoughts")
    .select("id, title, body, kind, status, updated_at")
    .order("updated_at", { ascending: false });

  if (q) thoughtsQuery = thoughtsQuery.or(`title.ilike.%${q}%,body.ilike.%${q}%`);
  if (kind) thoughtsQuery = thoughtsQuery.eq("kind", kind);
  if (status) thoughtsQuery = thoughtsQuery.eq("status", status);
  else thoughtsQuery = thoughtsQuery.neq("status", "archived");

  const { data: thoughts, error } = await thoughtsQuery;
  if (error) throw new Error("Unable to load thoughts.");

  const hasFilters = Boolean(q || kind || status);

  return (
    <main className="app-shell">
      <header className="app-header">
        <Link className="wordmark" href="/">continuum<span>.</span></Link>
        <div className="header-actions">
          <span className="user-label">{user.email}</span>
          <form action={signOut}><button className="text-button" type="submit">Sign out</button></form>
        </div>
      </header>
      <section className="page-heading">
        <div>
          <p className="eyebrow">YOUR KNOWLEDGE SPACE</p>
          <h1 className="page-title">Thoughts</h1>
          <p className="page-description">A record of what you are exploring, and how your understanding changes.</p>
        </div>
        <Link className="primary-link" href="/thoughts/new">New thought <span>＋</span></Link>
      </section>

      <form method="get" action="/thoughts" className="thought-filters">
        <label className="search-field" htmlFor="thought-search">
          <span className="sr-only">Search thoughts</span>
          <input id="thought-search" name="q" type="search" maxLength={100} defaultValue={q} placeholder="Search titles and notes…" />
        </label>
        <label className="filter-select" htmlFor="kind-filter">
          <span className="sr-only">Filter by thought type</span>
          <select id="kind-filter" name="kind" defaultValue={kind}>
            <option value="">All types</option>
            <option value="idea">Ideas</option>
            <option value="question">Questions</option>
            <option value="hypothesis">Hypotheses</option>
            <option value="observation">Observations</option>
            <option value="interpretation">Interpretations</option>
            <option value="decision">Decisions</option>
          </select>
        </label>
        <label className="filter-select" htmlFor="status-filter">
          <span className="sr-only">Filter by status</span>
          <select id="status-filter" name="status" defaultValue={status}>
            <option value="">All current thoughts</option>
            <option value="active">Active</option>
            <option value="on_hold">On hold</option>
            <option value="resolved">Resolved</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <button className="filter-submit" type="submit">Search</button>
        {hasFilters ? <Link className="filter-reset" href="/thoughts">Clear</Link> : null}
      </form>

      <section className="thought-list" aria-label="Thought list">
        <div className="list-count">{thoughts?.length ?? 0} {thoughts?.length === 1 ? "thought" : "thoughts"}{hasFilters ? " found" : ""}</div>
        {thoughts?.length ? thoughts.map((thought) => (
          <Link className="thought-row" href={`/thoughts/${thought.id}`} key={thought.id}>
            <div className="thought-main">
              <span className="thought-kind">{thought.kind.replace("_", " ")}</span>
              <h2>{thought.title}</h2>
              <p>{thought.body ? thought.body.slice(0, 180) : "No details yet."}</p>
            </div>
            <div className="thought-meta">
              <span>{thought.status.replace("_", " ")}</span>
              <time dateTime={thought.updated_at}>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(thought.updated_at))}</time>
            </div>
          </Link>
        )) : (
          <div className="list-empty">
            <span className="empty-mark">∿</span>
            <h2>{hasFilters ? "No matching thoughts." : "No thoughts yet."}</h2>
            <p>{hasFilters ? "Try another search or clear the filters to see your full thought archive." : "Start with a question, an observation, or an idea you want to return to."}</p>
            {hasFilters ? <Link className="text-button" href="/thoughts">Clear search and filters</Link> : <Link className="primary-link" href="/thoughts/new">Capture your first thought</Link>}
          </div>
        )}
      </section>
    </main>
  );
}

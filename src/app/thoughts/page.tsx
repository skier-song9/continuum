import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/auth-actions";
import { createClient } from "@/lib/supabase/server";

export default async function ThoughtsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: thoughts, error } = await supabase
    .from("thoughts")
    .select("id, title, body, kind, status, updated_at")
    .neq("status", "archived")
    .order("updated_at", { ascending: false });

  if (error) throw new Error("Unable to load thoughts.");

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
      <section className="thought-list" aria-label="Thought list">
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
            <h2>No thoughts yet.</h2>
            <p>Start with a question, an observation, or an idea you want to return to.</p>
            <Link className="primary-link" href="/thoughts/new">Capture your first thought</Link>
          </div>
        )}
      </section>
    </main>
  );
}

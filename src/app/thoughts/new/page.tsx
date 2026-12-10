import Link from "next/link";
import { redirect } from "next/navigation";
import { createThought } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";

export default async function NewThoughtPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="app-shell narrow-shell">
      <header className="app-header">
        <Link className="wordmark" href="/">continuum<span>.</span></Link>
        <Link className="text-button" href="/thoughts">Back to thoughts</Link>
      </header>
      <section className="form-page">
        <p className="eyebrow">CAPTURE</p>
        <h1 className="page-title">A thought begins here.</h1>
        <p className="page-description">It does not need to be complete. You can refine it over time.</p>
        <form action={createThought} className="stack-form thought-form">
          <label htmlFor="title">What is on your mind?</label>
          <input id="title" name="title" required maxLength={200} autoFocus placeholder="Give this thought a title" />
          <label htmlFor="kind">This is a…</label>
          <select id="kind" name="kind" defaultValue="idea">
            <option value="idea">Idea</option>
            <option value="question">Question</option>
            <option value="hypothesis">Hypothesis</option>
            <option value="observation">Observation</option>
            <option value="interpretation">Interpretation</option>
            <option value="decision">Decision</option>
          </select>
          <label htmlFor="body">Add context <span className="optional-label">OPTIONAL</span></label>
          <textarea id="body" name="body" rows={7} placeholder="Write freely. What prompted this thought? What do you currently think?" />
          <div className="form-actions">
            <Link className="text-button" href="/thoughts">Cancel</Link>
            <button type="submit" className="primary-button">Save thought</button>
          </div>
        </form>
      </section>
    </main>
  );
}

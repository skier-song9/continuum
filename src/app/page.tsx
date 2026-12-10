import Link from "next/link";

const principles = [
  { number: "01", title: "Capture the thought", description: "Start with an idea, question, observation, or decision. Structure can come later." },
  { number: "02", title: "Keep what changed", description: "Revisions preserve earlier thinking instead of silently overwriting it." },
  { number: "03", title: "See what shaped it", description: "Evidence and connections make the path to your current understanding visible." },
];

export default function HomePage() {
  return (
    <main className="shell">
      <header className="topbar">
        <Link className="wordmark" href="/" aria-label="Continuum home">continuum<span>.</span></Link>
        <Link className="text-button" href="/login">Sign in</Link>
      </header>

      <section className="hero">
        <p className="eyebrow">A WORKSPACE FOR THINKING</p>
        <h1>Understand how<br />your thinking <em>evolves.</em></h1>
        <p className="hero-copy">
          Ideas change. Evidence accumulates. Perspectives shift.
          Continuum helps you keep the history, not just the latest version.
        </p>
        <div className="hero-actions">
          <Link className="primary-link" href="/login">Enter Continuum <span>→</span></Link>
        </div>
        <div className="hero-rule" />
        <div className="workspace-preview">
          <div className="preview-heading">
            <div>
              <p className="eyebrow">YOUR THOUGHTS</p>
              <h2>A clearer view of what you know.</h2>
            </div>
            <span className="preview-count">01 / THE BEGINNING</span>
          </div>
          <div className="empty-state">
            <div className="empty-mark">∿</div>
            <h3>Your timeline starts with a thought.</h3>
            <p>Capture an idea, revise it, and understand what changed. Your history stays attached to the thought.</p>
            <span className="status-note"><i /> PRIVATE ALPHA FOUNDATION</span>
          </div>
        </div>
      </section>

      <section className="principles" aria-label="Product principles">
        {principles.map((item) => (
          <article className="principle" key={item.number}>
            <span className="principle-number">{item.number}</span>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </article>
        ))}
      </section>

      <footer className="footer">
        <span>CONTINUUM © {new Date().getFullYear()}</span>
        <span>YOUR IDEAS, WITH THEIR HISTORY.</span>
      </footer>
    </main>
  );
}

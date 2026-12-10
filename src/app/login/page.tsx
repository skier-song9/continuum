import Link from "next/link";
import { sendMagicLink } from "@/app/auth-actions";

type LoginPageProps = {
  searchParams: Promise<{ sent?: string; error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <main className="auth-shell">
      <Link className="wordmark" href="/">continuum<span>.</span></Link>
      <section className="auth-card">
        <p className="eyebrow">YOUR PRIVATE KNOWLEDGE SPACE</p>
        <h1 className="auth-title">Continue thinking.</h1>
        <p className="auth-copy">Enter your email and we will send you a secure sign-in link.</p>
        {params.sent === "1" ? (
          <p className="notice success" role="status">If the address is eligible, a sign-in link is on its way. Check your inbox.</p>
        ) : null}
        {params.error ? (
          <p className="notice error" role="alert">
            {params.error === "invalid-email" ? "Enter a valid email address." : "We could not send the sign-in link. Please try again."}
          </p>
        ) : null}
        <form action={sendMagicLink} className="stack-form">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" />
          <button type="submit" className="primary-button">Send sign-in link</button>
        </form>
        <p className="auth-footnote">Passwordless sign-in. No password to remember.</p>
      </section>
    </main>
  );
}

import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, EyeSlash, Fingerprint, LockKey, ShieldCheck, WarningCircle } from "@phosphor-icons/react";
import { getPendingMfaEmail, signIn, signInDemo, useSession } from "../../lib/store";
import { usePageMeta } from "../../lib/seo";
import { Logo } from "../../components/brand/Logo";

export function AdminLoginPage() {
  usePageMeta("Team sign in", "Protected access to TK Client Intelligence.");
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/admin";
  const [email, setEmail] = useState("owner@tksoftwaresolutions.com");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mfaEmail, setMfaEmail] = useState<string | null>(null);
  const [demoRole, setDemoRole] = useState<"owner" | "admin" | "analyst" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState<"owner" | "admin" | "analyst" | null>(null);
  const demoAvailable = import.meta.env.DEV || ["localhost", "127.0.0.1"].includes(window.location.hostname);

  useEffect(() => {
    const pending = getPendingMfaEmail();
    if (pending) setMfaEmail(pending);
  }, []);

  if (session) return <Navigate to={from} replace />;

  const openDemo = async (role: "owner" | "admin" | "analyst") => {
    setError("");
    setDemoBusy(role);
    const result = await signInDemo(role, code || undefined);
    setDemoBusy(null);
    if (result.ok) {
      navigate(from, { replace: true });
      return;
    }
    if ("mfaRequired" in result && result.mfaRequired) {
      setDemoRole(role);
      setMfaEmail(result.email);
      return;
    }
    if ("error" in result) setError(result.error);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (mfaEmail && demoRole) {
      await openDemo(demoRole);
      return;
    }
    if (!email.trim() || !password) {
      setError("Enter your email and password, or use a local demo role below.");
      return;
    }
    setBusy(true);
    const result = await signIn(email, password, code || undefined);
    setBusy(false);
    if (result.ok) {
      navigate(from, { replace: true });
      return;
    }
    if ("mfaRequired" in result && result.mfaRequired) {
      setMfaEmail(result.email);
      return;
    }
    if ("error" in result) setError(result.error);
  };

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-ink-950">
      <div className="pointer-events-none absolute inset-0">
        <div className="hero-tiles opacity-40" />
        <div className="absolute -left-40 top-1/4 h-[500px] w-[500px] rounded-full bg-electric-600/15 blur-[120px]" />
        <div className="absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-royal-600/15 blur-[120px]" />
      </div>

      <div className="relative hidden w-[46%] flex-col justify-between border-r border-white/[0.07] p-10 lg:flex xl:p-14">
        <Logo />
        <div className="max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-royal-400/25 bg-royal-500/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.15em] text-royal-400">
            <SparkleIcon /> Client Intelligence
          </div>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-white xl:text-5xl">
            The operating picture behind the work.
          </h1>
          <p className="mt-5 text-sm leading-7 text-mist-400">
            A protected workspace for leads, client relationships, delivery, proposals, analytics and AI-assisted business intelligence.
          </p>
          <div className="mt-9 space-y-3">
            {[
              { title: "Role-based access", body: "Owner, admin, analyst and viewer permissions." },
              { title: "Human approval", body: "AI drafts and pricing changes require authority." },
              { title: "Audit history", body: "Actions and approvals are recorded." },
            ].map((item) => (
              <div key={item.title} className="flex gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-mint-400/25 bg-mint-400/10 text-mint-400"><ShieldCheck size={11} /></span>
                <div><div className="text-[11.5px] font-medium text-mist-200">{item.title}</div><div className="mt-0.5 text-[10.5px] text-mist-500">{item.body}</div></div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-[10px] leading-5 text-mist-600">Protected internal system. Unauthorised access attempts are logged. Public visitors cannot access client or CRM records.</p>
      </div>

      <div className="relative flex w-full flex-col items-center justify-center px-4 py-10 lg:w-[54%]">
        <div className="w-full max-w-[410px]">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Logo />
            <Link to="/" className="text-[10px] text-mist-500">Back to site</Link>
          </div>
          <div className="rounded-2xl border border-white/[0.1] bg-[#080726]/90 p-6 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl md:p-8">
            <div className="flex items-center gap-2 font-mono text-[8.5px] uppercase tracking-[0.16em] text-electric-300">
              <LockKey size={12} /> Secure sign in
            </div>
            <h2 className="mt-3 text-xl font-semibold text-white">{mfaEmail ? "Verify your session" : "TK Client Intelligence"}</h2>
            <p className="mt-1.5 text-[11.5px] leading-5 text-mist-500">
              {mfaEmail ? `Enter the current six-digit code from the authenticator enrolled for ${mfaEmail}.` : "This is a protected internal platform. Sign in with your TK team credentials."}
            </p>

            <form className="mt-6 space-y-4" onSubmit={submit}>
              {!mfaEmail ? (
                <>
                  <div>
                    <label htmlFor="admin-email" className="field-label">Work email</label>
                    <input id="admin-email" type="email" autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@tksoftwaresolutions.com" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="admin-password" className="field-label">Password</label>
                      <span className="mb-2 text-[9px] text-mist-600">Session expires after 8 hours</span>
                    </div>
                    <div className="relative">
                      <input id="admin-password" type={showPassword ? "text" : "password"} autoComplete="current-password" className="input pr-10" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-mist-500 hover:text-mist-200">
                        {showPassword ? <EyeSlash size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <label htmlFor="admin-code" className="field-label">Authenticator code</label>
                  <input
                    id="admin-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    className="input text-center font-mono text-xl tracking-[0.4em]"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    autoFocus
                  />
                  <div className="mt-3 flex items-center justify-between">
                    <button type="button" className="text-[10px] text-electric-300" onClick={() => { setMfaEmail(null); setDemoRole(null); setCode(""); setError(""); }}>Use a different account</button>
                    <span className="text-[9px] text-mist-600">Codes refresh every 30 seconds</span>
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-400/25 bg-rose-400/[0.07] p-3 text-[10.5px] leading-5 text-rose-100/90">
                  <WarningCircle size={14} className="mt-0.5 shrink-0 text-rose-400" />{error}
                </div>
              )}

              <button type="submit" className="btn btn-primary w-full" disabled={busy}>
                {busy ? "Verifying..." : demoBusy ? "Opening demo..." : mfaEmail ? (demoRole ? "Verify demo session" : "Verify and continue") : "Sign in securely"}
                {!busy && <ArrowRight size={15} weight="bold" />}
              </button>
            </form>

            <div className="mt-5 flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
              <Fingerprint size={15} className="shrink-0 text-mist-400" />
              <p className="text-[9.5px] leading-4 text-mist-500">MFA is available from Settings. When a privileged account enrolls, the code is required at every sign-in.</p>
            </div>
          </div>

          {demoAvailable && <div className="mt-4 rounded-xl border border-amber-400/15 bg-amber-400/[0.04] p-4">
            <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-amber-400">Local demo access</div>
            <p className="mt-2 text-[9.5px] leading-4 text-mist-500">Open a local role without a committed password. Demo sessions and data stay in this browser.</p>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {(["owner", "admin", "analyst"] as const).map((role) => (
                <button key={role} type="button" onClick={() => void openDemo(role)} disabled={Boolean(demoBusy)} className="rounded-lg border border-white/10 bg-white/[0.035] px-2 py-2 text-[9px] text-mist-300 transition hover:border-electric-400/30 hover:text-white disabled:opacity-50">
                  {demoBusy === role ? "Opening..." : `${role === "owner" ? "Owner" : role === "admin" ? "Admin" : "Analyst"} demo`}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[8.5px] leading-4 text-mist-600">No demo password is stored in this repository. Production authentication uses server-side credentials and MFA. Remove demo access when the server adapter is enabled.</p>
          </div>}

          <div className="mt-6 flex items-center justify-between text-[10px] text-mist-600">
            <Link to="/" className="flex items-center gap-1.5 hover:text-mist-300"><ArrowLeft size={11} /> Back to website</Link>
            <Link to="/privacy" className="hover:text-mist-300">Privacy & security</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function SparkleIcon() {
  return <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0.8l1.3 4.9L14.2 7l-4.9 1.3L8 13.2 6.7 8.3 1.8 7l4.9-1.3L8 .8z" /></svg>;
}

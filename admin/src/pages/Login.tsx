import { useState, type FormEvent } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { ErrorNote, Spinner } from '../components/ui';
import { errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-navy px-4 py-10 text-paper">
      <div
        className="absolute inset-0 -z-0 bg-cover bg-center opacity-[0.18]"
        style={{ backgroundImage: 'url(/renders/04-main-mosque-hero-perspective.webp)' }}
        aria-hidden
      />
      <div className="absolute inset-0 bg-gradient-to-b from-navy/70 via-navy/90 to-navy" aria-hidden />

      <div className="relative w-full max-w-[420px]">
        <img src="/manage/logo/logo-vertical-inverse.svg" alt="Egba Odeda Central Mosque" className="mx-auto w-36" />
        <form onSubmit={submit} className="rise mt-9 rounded-[28px] bg-paper p-6 text-navy shadow-[0_30px_80px_rgba(0,0,0,0.35)] sm:p-8">
          <div className="eyebrow flex items-center gap-2 text-gold-deep">
            <Lock className="h-3.5 w-3.5" /> Committee access
          </div>
          <h1 className="display mt-2 text-[30px]">
            Sign in to <em>manage</em>
          </h1>
          <p className="mt-2 text-[14.5px] text-navy/60">Donations, pledges, images and the campaign figures.</p>

          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-[13.5px] font-medium text-navy/80">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-[13.5px] font-medium text-navy/80">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {error && (
            <div className="mt-4">
              <ErrorNote message={error} />
            </div>
          )}

          <button type="submit" className="btn btn-primary mt-6 w-full" disabled={busy}>
            {busy ? <Spinner className="h-4 w-4" /> : <>Sign in <ArrowRight className="h-4 w-4" /></>}
          </button>
          <p className="mt-4 text-center text-[13px] text-navy/50">Forgot your password? Ask a super admin to reset it.</p>
        </form>
      </div>
    </div>
  );
}

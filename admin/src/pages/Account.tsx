import { useState, type FormEvent } from 'react';
import { KeyRound, LogOut } from 'lucide-react';
import { ErrorNote, Field, PageHeader, Spinner, useToast } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ROLE_LABELS } from '../lib/format';
import type { User } from '../lib/types';

function PasswordForm({ onDone, submitLabel }: { onDone: (u: User) => void; submitLabel: string }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (next.length < 10) return setError('Use at least 10 characters. A short sentence works well.');
    if (next !== again) return setError("The two new passwords don't match.");
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ user: User }>('/auth/change-password', { method: 'POST', body: { currentPassword: current, newPassword: next } });
      setCurrent('');
      setNext('');
      setAgain('');
      onDone(r.user);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Current password" htmlFor="pw-current">
        <input id="pw-current" type="password" autoComplete="current-password" className="input" value={current} onChange={(e) => setCurrent(e.target.value)} required />
      </Field>
      <Field label="New password" htmlFor="pw-new" hint="At least 10 characters.">
        <input id="pw-new" type="password" autoComplete="new-password" className="input" value={next} onChange={(e) => setNext(e.target.value)} required minLength={10} />
      </Field>
      <Field label="New password again" htmlFor="pw-again">
        <input id="pw-again" type="password" autoComplete="new-password" className="input" value={again} onChange={(e) => setAgain(e.target.value)} required />
      </Field>
      {error && <ErrorNote message={error} />}
      <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={busy}>
        {busy ? <Spinner className="h-4 w-4" /> : submitLabel}
      </button>
    </form>
  );
}

export default function Account({ forced = false }: { forced?: boolean }) {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [savingName, setSavingName] = useState(false);

  if (!user) return null;

  if (forced) {
    return (
      <div className="grid min-h-dvh place-items-center bg-navy px-4 py-10">
        <div className="rise w-full max-w-[440px] rounded-[28px] bg-paper p-6 text-navy sm:p-8">
          <div className="eyebrow flex items-center gap-2 text-gold-deep">
            <KeyRound className="h-3.5 w-3.5" /> One more step
          </div>
          <h1 className="display mt-2 text-[28px]">Choose your own password</h1>
          <p className="mt-2 text-[14.5px] text-navy/60">
            Welcome, {user.name.split(' ')[0]}. You signed in with a temporary password; replace it with one only you know.
          </p>
          <div className="mt-6">
            <PasswordForm submitLabel="Save and continue" onDone={(u) => setUser(u)} />
          </div>
          <button type="button" onClick={logout} className="mt-5 flex items-center gap-2 text-[13.5px] text-navy/55 hover:text-navy">
            <LogOut className="h-4 w-4" /> Sign out instead
          </button>
        </div>
      </div>
    );
  }

  const saveName = async (e: FormEvent) => {
    e.preventDefault();
    setSavingName(true);
    try {
      const r = await api<{ user: User }>('/auth/me', { method: 'PATCH', body: { name } });
      setUser(r.user);
      toast('Name updated');
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={ROLE_LABELS[user.role]} title="My account" />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5 sm:p-7">
          <h2 className="display text-[20px]">Profile</h2>
          <form onSubmit={saveName} className="mt-4 space-y-4">
            <Field label="Name" htmlFor="me-name">
              <input id="me-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
            </Field>
            <Field label="Email" hint="Ask a super admin to change your sign-in email.">
              <div className="text-[15px]">{user.email}</div>
            </Field>
            <button type="submit" className="btn btn-dark btn-sm" disabled={savingName || name.trim() === user.name}>
              {savingName ? <Spinner className="h-4 w-4" /> : 'Save name'}
            </button>
          </form>
        </section>
        <section className="card p-5 sm:p-7">
          <h2 className="display text-[20px]">Change password</h2>
          <p className="mt-1 text-[14px] text-navy/55">Other devices signed in to your account will be signed out.</p>
          <div className="mt-4">
            <PasswordForm submitLabel="Change password" onDone={(u) => { setUser(u); toast('Password changed'); }} />
          </div>
        </section>
      </div>
      <button type="button" onClick={logout} className="btn btn-ghost lg:hidden">
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </div>
  );
}

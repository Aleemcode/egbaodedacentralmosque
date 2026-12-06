import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Plus, ShieldCheck, Trash2, UserX } from 'lucide-react';
import { ErrorNote, Field, Loading, Modal, PageHeader, Spinner, Tag, useConfirm, useToast } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ROLE_LABELS, relative } from '../lib/format';
import type { Role, User } from '../lib/types';
import { useApi } from '../lib/useApi';

const ROLE_HELP: Record<Role, string> = {
  superadmin: 'Everything, including creating and managing admin accounts.',
  admin: 'Record donations, manage pledges, images and campaign figures.',
  viewer: 'Can see everything, change nothing. For auditors and trustees.',
};

/** A readable temporary password: 3 groups of 4, no look-alike characters. */
function tempPassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const buf = crypto.getRandomValues(new Uint32Array(12));
  const s = Array.from(buf, (n) => chars[n % chars.length]).join('');
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}

export default function Users() {
  const { data, error, loading, reload } = useApi<{ users: User[] }>('/admin/users');
  const { user: me } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<User | 'new' | null>(null);
  const [issued, setIssued] = useState<{ email: string; password: string } | null>(null);

  if (!data) return loading ? <Loading /> : <ErrorNote message={error ?? 'Could not load.'} onRetry={reload} />;

  const toggleActive = async (u: User) => {
    if (u.active) {
      const ok = await confirm({
        title: `Deactivate ${u.name}?`,
        body: 'They are signed out at once and cannot sign in again until reactivated. Their past records stay.',
        confirmLabel: 'Deactivate',
        danger: true,
      });
      if (!ok) return;
    }
    try {
      await api(`/admin/users/${u.id}`, { method: 'PATCH', body: { active: !u.active } });
      toast(u.active ? `${u.name} deactivated` : `${u.name} reactivated`);
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const resetPassword = async (u: User) => {
    const ok = await confirm({
      title: `Reset ${u.name}'s password?`,
      body: "You'll get a temporary password to pass on. They'll be signed out and asked to choose their own the next time they sign in.",
      confirmLabel: 'Reset password',
    });
    if (!ok) return;
    const password = tempPassword();
    try {
      await api(`/admin/users/${u.id}`, { method: 'PATCH', body: { password } });
      setIssued({ email: u.email, password });
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const remove = async (u: User) => {
    const ok = await confirm({
      title: `Delete ${u.name}'s account?`,
      body: 'Donations and pledges they recorded stay. Deactivating keeps the account for the record; deleting removes it entirely.',
      confirmLabel: 'Delete account',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/admin/users/${u.id}`, { method: 'DELETE' });
      toast('Account deleted');
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Super admin" title="Admin users">
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Add admin
        </button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(ROLE_HELP) as Role[]).map((r) => (
          <div key={r} className="rounded-2xl bg-paper/60 p-4 ring-1 ring-line">
            <div className="eyebrow text-steel">{ROLE_LABELS[r]}</div>
            <p className="mt-1 text-[13.5px] text-navy/60">{ROLE_HELP[r]}</p>
          </div>
        ))}
      </div>

      <ul className="card divide-y divide-line">
        {data.users.map((u) => (
          <li key={u.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${u.active ? '' : 'opacity-60'}`}>
            <button type="button" className="flex min-w-0 items-center gap-3 text-left" onClick={() => setEditing(u)}>
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy text-[15px] font-semibold text-sand">{u.name.slice(0, 1).toUpperCase()}</div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-[15.5px] font-medium">{u.name}</span>
                  {u.id === me?.id && <Tag tone="blue">You</Tag>}
                  <Tag tone={u.role === 'superadmin' ? 'sand' : 'neutral'}>
                    {u.role === 'superadmin' && <ShieldCheck className="mr-1 h-3 w-3" />}
                    {ROLE_LABELS[u.role]}
                  </Tag>
                  {!u.active && <Tag>Deactivated</Tag>}
                  {u.mustChangePassword && u.active && <Tag tone="sand">Temporary password</Tag>}
                </div>
                <div className="truncate text-[13.5px] text-navy/55">
                  {u.email} · {u.lastLoginAt ? `last signed in ${relative(u.lastLoginAt)}` : 'never signed in'}
                </div>
              </div>
            </button>
            {u.id !== me?.id && (
              <div className="flex shrink-0 gap-1.5 pl-14 sm:pl-0">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => resetPassword(u)}>
                  <KeyRound className="h-4 w-4" /> Reset password
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleActive(u)}>
                  <UserX className="h-4 w-4" /> {u.active ? 'Deactivate' : 'Reactivate'}
                </button>
                <button type="button" className="grid h-9 w-9 place-items-center rounded-full text-danger hover:bg-danger-tint" onClick={() => remove(u)} aria-label={`Delete ${u.name}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <UserEditor
        user={editing === 'new' ? null : editing}
        open={editing !== null}
        isSelf={editing !== 'new' && editing?.id === me?.id}
        onClose={() => setEditing(null)}
        onSaved={(msg, password, email) => {
          setEditing(null);
          if (password && email) setIssued({ email, password });
          else toast(msg);
          reload();
        }}
      />

      <Modal
        open={Boolean(issued)}
        onClose={() => setIssued(null)}
        eyebrow="Share this once"
        title="Temporary password"
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setIssued(null)}>
            Done
          </button>
        }
      >
        {issued && (
          <div className="space-y-4 text-[14.5px] text-navy/70">
            <p>
              Give these to the person privately (in person or a direct message). They'll choose their own password after signing in at{' '}
              <span className="font-medium text-navy">{location.origin}/manage</span>.
            </p>
            <div className="rounded-2xl bg-cream p-4">
              <div className="eyebrow text-navy/50">Email</div>
              <div className="mt-1 text-[16px] text-navy">{issued.email}</div>
              <div className="eyebrow mt-3 text-navy/50">Temporary password</div>
              <div className="num mt-1 select-all font-mono text-[20px] tracking-wide text-navy">{issued.password}</div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigator.clipboard?.writeText(`${issued.email}\n${issued.password}`).then(() => toast('Copied'))}
            >
              Copy both
            </button>
            <p className="text-[13px] text-navy/50">It won't be shown again.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}

function UserEditor({
  user,
  open,
  isSelf,
  onClose,
  onSaved,
}: {
  user: User | null;
  open: boolean;
  isSelf: boolean;
  onClose: () => void;
  onSaved: (message: string, password?: string, email?: string) => void;
}) {
  const [form, setForm] = useState({ name: '', email: '', role: 'admin' as Role });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(user ? { name: user.name, email: user.email, role: user.role } : { name: '', email: '', role: 'admin' });
  }, [open, user]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (user) {
        await api(`/admin/users/${user.id}`, { method: 'PATCH', body: isSelf ? { name: form.name, email: form.email } : form });
        onSaved('Account updated');
      } else {
        const password = tempPassword();
        await api('/admin/users', { method: 'POST', body: { ...form, password } });
        onSaved('Admin added', password, form.email.trim().toLowerCase());
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow={user ? 'Edit account' : 'New account'}
      title={user ? user.name : 'Add an admin'}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="user-form" className="btn btn-primary" disabled={busy}>
            {busy ? <Spinner className="h-4 w-4" /> : user ? 'Save' : 'Create account'}
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} className="space-y-4">
        <Field label="Full name" htmlFor="u-name">
          <input id="u-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={120} autoFocus />
        </Field>
        <Field label="Email" htmlFor="u-email" hint="They sign in with this.">
          <input id="u-email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </Field>
        <fieldset disabled={isSelf}>
          <legend className="mb-1.5 text-[13.5px] font-medium text-navy/80">Role</legend>
          <div className="space-y-2">
            {(Object.keys(ROLE_HELP) as Role[]).map((r) => (
              <label key={r} className={`flex cursor-pointer gap-3 rounded-2xl p-3.5 ring-1 transition ${form.role === r ? 'bg-blue-tint ring-blue' : 'ring-line hover:bg-cream/60'}`}>
                <input type="radio" name="role" className="mt-0.5 h-4 w-4 accent-[#3a7bb9]" checked={form.role === r} onChange={() => setForm({ ...form, role: r })} />
                <span>
                  <span className="block text-[14.5px] font-medium">{ROLE_LABELS[r]}</span>
                  <span className="block text-[13px] text-navy/60">{ROLE_HELP[r]}</span>
                </span>
              </label>
            ))}
          </div>
          {isSelf && <p className="mt-2 text-[13px] text-navy/50">You can't change your own role.</p>}
        </fieldset>
        {!user && <p className="text-[13px] text-navy/55">A temporary password is generated for you to pass on; they'll set their own on first sign-in.</p>}
        {error && <ErrorNote message={error} />}
      </form>
    </Modal>
  );
}

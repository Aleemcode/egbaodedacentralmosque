import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Download, Globe, HandHeart, Mail, MessageCircle, Phone, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import {
  AmountInput,
  EmptyState,
  ErrorNote,
  Field,
  Loading,
  Modal,
  PageHeader,
  Segmented,
  Spinner,
  StatusBadge,
  Tag,
  useConfirm,
  useToast,
} from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { usePermissions } from '../lib/auth';
import { CHANNEL_LABELS, dateLabel, dateTimeLabel, naira, parseAmount, relative, today } from '../lib/format';
import type { Pledge, PledgeStatus } from '../lib/types';
import { useApi } from '../lib/useApi';

interface ListResponse {
  pledges: Pledge[];
  count: number;
  total: number;
  page: number;
  limit: number;
  statusCounts: Record<PledgeStatus, number>;
}

type Filter = 'open' | PledgeStatus | 'all';

/** wa.me wants an international number without "+": 0803… → 234803… */
function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) return '234' + digits.slice(1);
  return digits;
}

export default function Pledges() {
  const [params, setParams] = useSearchParams();
  const { canWrite } = usePermissions();
  const toast = useToast();
  const confirm = useConfirm();

  const initial = (params.get('status') as Filter) || 'open';
  const [filter, setFilter] = useState<Filter>(['open', 'new', 'contacted', 'fulfilled', 'cancelled', 'all'].includes(initial) ? initial : 'open');
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => setDq(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const query = useMemo(() => {
    const s = new URLSearchParams();
    if (filter !== 'all') s.set('status', filter);
    if (dq) s.set('q', dq);
    return s.toString();
  }, [filter, dq]);
  useEffect(() => setPage(1), [query]);

  const { data, error, loading, reload } = useApi<ListResponse>(`/admin/pledges?${query}&page=${page}&limit=50`);
  const [selected, setSelected] = useState<Pledge | null>(null);
  const [creating, setCreating] = useState(Boolean(params.get('new')) && canWrite);
  const [fulfilling, setFulfilling] = useState<Pledge | null>(null);

  const counts = data?.statusCounts;
  const pages = data ? Math.max(1, Math.ceil(data.count / data.limit)) : 1;

  const update = async (p: Pledge, body: Record<string, unknown>, message: string) => {
    try {
      const r = await api<{ pledge: Pledge }>(`/admin/pledges/${p.id}`, { method: 'PATCH', body });
      setSelected((s) => (s?.id === p.id ? r.pledge : s));
      toast(message);
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const remove = async (p: Pledge) => {
    const ok = await confirm({
      title: 'Delete this pledge?',
      body: p.donationId
        ? 'The pledge record goes, but the donation it turned into stays in Donations and in the total raised.'
        : `${p.name}'s pledge of ${naira(p.amount)} will be removed for good. To keep a record, mark it cancelled instead.`,
      confirmLabel: 'Delete pledge',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/admin/pledges/${p.id}`, { method: 'DELETE' });
      setSelected(null);
      toast('Pledge deleted');
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Promised" title="Pledges">
        <a href={`/api/admin/pledges/export.csv?${query}`} className="btn btn-ghost" download>
          <Download className="h-4 w-4" /> CSV
        </a>
        {canWrite && (
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> Add pledge
          </button>
        )}
      </PageHeader>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented<Filter>
          label="Pledge status"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'open', label: 'Open', count: counts ? counts.new + counts.contacted : undefined },
            { value: 'new', label: 'New', count: counts?.new },
            { value: 'contacted', label: 'Contacted', count: counts?.contacted },
            { value: 'fulfilled', label: 'Fulfilled', count: counts?.fulfilled },
            { value: 'cancelled', label: 'Cancelled', count: counts?.cancelled },
            { value: 'all', label: 'All' },
          ]}
        />
        <label className="relative block lg:w-80">
          <span className="sr-only">Search pledges</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/40" />
          <input className="input pl-10" placeholder="Search name, phone, email" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      {data && (
        <div className="flex items-center justify-between px-1 text-[14.5px] text-navy/60">
          <span>
            <span className="num font-semibold text-navy">{data.count}</span> pledge{data.count === 1 ? '' : 's'} ·{' '}
            <span className="num font-semibold text-navy">{naira(data.total)}</span>
          </span>
          {loading && <Spinner className="h-4 w-4 text-navy/40" />}
        </div>
      )}
      {error && <ErrorNote message={error} onRetry={reload} />}
      {!data && loading && <Loading />}

      {data && data.pledges.length === 0 && (
        <div className="card">
          <EmptyState icon={<HandHeart className="h-6 w-6" />} title="No pledges here">
            {filter === 'open'
              ? 'Pledges made on the website land here as “New”. You can also add one someone made by phone or in person.'
              : 'Nothing matches this filter.'}
          </EmptyState>
        </div>
      )}

      {data && data.pledges.length > 0 && (
        <ul className="grid gap-3">
          {data.pledges.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setSelected(p)}
                className="card flex w-full flex-col gap-3 p-4 text-left transition hover:shadow-[0_0_0_1px_rgba(58,123,185,0.4)] sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[16px] font-medium">{p.name}</span>
                    <StatusBadge status={p.status} />
                    {p.source === 'website' ? (
                      <Tag tone="blue">
                        <Globe className="mr-1 h-3 w-3" /> Website
                      </Tag>
                    ) : (
                      <Tag>
                        <UserPlus className="mr-1 h-3 w-3" /> Direct
                      </Tag>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-[13.5px] text-navy/55">
                    {p.phone && <span className="num">{p.phone}</span>}
                    {p.email && <span className="truncate">{p.email}</span>}
                    <span>{relative(p.createdAt)}</span>
                  </div>
                  {p.items.length > 0 && (
                    <div className="mt-1 line-clamp-1 text-[13px] text-navy/50">{p.items.map((i) => `${i.qty} ${i.unit} · ${i.name}`).join(', ')}</div>
                  )}
                </div>
                <div className="display num shrink-0 text-[22px]">{naira(p.amount)}</div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {data && pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span className="num text-[14px] text-navy/60">
            Page {page} of {pages}
          </span>
          <button type="button" className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      )}

      <PledgeDetail
        pledge={selected}
        canWrite={canWrite}
        onClose={() => setSelected(null)}
        onUpdate={update}
        onDelete={remove}
        onFulfil={(p) => {
          setSelected(null);
          setFulfilling(p);
        }}
      />
      <NewPledge
        open={creating}
        onClose={() => {
          setCreating(false);
          if (params.get('new')) setParams({}, { replace: true });
        }}
        onSaved={() => {
          setCreating(false);
          setParams({}, { replace: true });
          toast('Pledge added');
          reload();
        }}
      />
      <FulfilPledge
        pledge={fulfilling}
        onClose={() => setFulfilling(null)}
        onDone={(amount) => {
          setFulfilling(null);
          toast(`Recorded ${naira(amount)} — pledge fulfilled`);
          reload();
        }}
      />
    </div>
  );
}

function PledgeDetail({
  pledge,
  canWrite,
  onClose,
  onUpdate,
  onDelete,
  onFulfil,
}: {
  pledge: Pledge | null;
  canWrite: boolean;
  onClose: () => void;
  onUpdate: (p: Pledge, body: Record<string, unknown>, message: string) => Promise<void>;
  onDelete: (p: Pledge) => void;
  onFulfil: (p: Pledge) => void;
}) {
  const [notes, setNotes] = useState('');
  useEffect(() => setNotes(pledge?.adminNotes ?? ''), [pledge]);
  if (!pledge) return <Modal open={false} onClose={onClose} title="">{null}</Modal>;
  const p = pledge;
  const open = p.status === 'new' || p.status === 'contacted';
  const waText = `Assalamu Alaikum ${p.name.split(' ')[0]}, thank you for your pledge of ${naira(p.amount)} to the Egba Odeda Central Mosque project. Jazakallahu khairan.`;

  return (
    <Modal
      open
      onClose={onClose}
      wide
      eyebrow={p.source === 'website' ? 'Pledged on the website' : `Added by ${p.createdBy ?? 'an admin'}`}
      title={p.name}
      footer={
        canWrite ? (
          <>
            <button type="button" className="btn btn-ghost mr-auto text-danger" onClick={() => onDelete(p)}>
              <Trash2 className="h-4 w-4" /> Delete
            </button>
            {p.status === 'new' && (
              <button type="button" className="btn btn-ghost" onClick={() => onUpdate(p, { status: 'contacted' }, 'Marked as contacted')}>
                Mark contacted
              </button>
            )}
            {open && (
              <button type="button" className="btn btn-ghost" onClick={() => onUpdate(p, { status: 'cancelled' }, 'Pledge cancelled')}>
                Cancel pledge
              </button>
            )}
            {p.status === 'cancelled' && (
              <button type="button" className="btn btn-ghost" onClick={() => onUpdate(p, { status: 'contacted' }, 'Pledge reopened')}>
                Reopen
              </button>
            )}
            {open && (
              <button type="button" className="btn btn-primary" onClick={() => onFulfil(p)}>
                <CheckCircle2 className="h-4 w-4" /> Record payment
              </button>
            )}
          </>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow text-navy/50">Pledged</div>
            <div className="display num mt-1 text-[34px]">{naira(p.amount)}</div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <StatusBadge status={p.status} />
            <span className="text-[13px] text-navy/50">{dateTimeLabel(p.createdAt)}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {p.phone && (
            <>
              <a href={`tel:${p.phone.replace(/\s/g, '')}`} className="btn btn-ghost btn-sm">
                <Phone className="h-4 w-4" /> <span className="num">{p.phone}</span>
              </a>
              <a href={`https://wa.me/${whatsappNumber(p.phone)}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
            </>
          )}
          {p.email && (
            <a href={`mailto:${p.email}`} className="btn btn-ghost btn-sm">
              <Mail className="h-4 w-4" /> {p.email}
            </a>
          )}
        </div>

        {p.items.length > 0 && (
          <div>
            <div className="eyebrow text-navy/50">Materials</div>
            <ul className="mt-2 divide-y divide-line rounded-2xl bg-cream/60 px-4">
              {p.items.map((i) => (
                <li key={i.materialId} className="flex justify-between gap-3 py-2.5 text-[14.5px]">
                  <span>
                    <span className="num">{i.qty.toLocaleString('en-NG')}</span> {i.unit} · {i.name}
                  </span>
                  <span className="num font-medium">{naira(i.subtotal)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {p.message && (
          <div>
            <div className="eyebrow text-navy/50">Their message</div>
            <p className="mt-2 whitespace-pre-wrap rounded-2xl bg-cream/60 p-4 text-[14.5px] leading-relaxed">{p.message}</p>
          </div>
        )}

        {p.donationId && (
          <div className="flex items-center gap-2 rounded-2xl bg-ok-tint p-4 text-[14.5px] text-ok">
            <CheckCircle2 className="h-5 w-5" /> Paid — recorded under Donations and counted in the total raised.
          </div>
        )}

        <Field label="Committee notes" htmlFor="p-notes" hint={canWrite ? 'Only admins see these.' : undefined}>
          <textarea
            id="p-notes"
            className="input min-h-[84px]"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            readOnly={!canWrite}
            placeholder="Called on Friday, will transfer after Jumu'ah…"
            maxLength={2000}
          />
        </Field>
        {canWrite && notes !== (p.adminNotes ?? '') && (
          <button type="button" className="btn btn-dark btn-sm" onClick={() => onUpdate(p, { adminNotes: notes }, 'Notes saved')}>
            Save notes
          </button>
        )}
      </div>
    </Modal>
  );
}

function NewPledge({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const blank = { name: '', phone: '', email: '', amount: '', message: '', adminNotes: '', status: 'contacted' };
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setForm(blank);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = parseAmount(form.amount);
    if (amount === null) return setError('Enter the pledged amount in naira.');
    setBusy(true);
    setError(null);
    try {
      await api('/admin/pledges', { method: 'POST', body: { ...form, amount } });
      onSaved();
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
      eyebrow="Direct pledge"
      title="Add a pledge"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="pledge-form" className="btn btn-primary" disabled={busy}>
            {busy ? <Spinner className="h-4 w-4" /> : 'Add pledge'}
          </button>
        </>
      }
    >
      <form id="pledge-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <p className="text-[14px] text-navy/60 sm:col-span-2">
          For someone who pledged by phone, WhatsApp or in person. It counts as a promise, not money raised, until you record the payment.
        </p>
        <div className="sm:col-span-2">
          <Field label="Name" htmlFor="np-name">
            <input id="np-name" className="input" value={form.name} onChange={(e) => set('name')(e.target.value)} required maxLength={160} autoFocus />
          </Field>
        </div>
        <Field label="Phone" htmlFor="np-phone">
          <input id="np-phone" type="tel" className="input num" value={form.phone} onChange={(e) => set('phone')(e.target.value)} />
        </Field>
        <Field label="Email" htmlFor="np-email" hint="A phone or an email is needed.">
          <input id="np-email" type="email" className="input" value={form.email} onChange={(e) => set('email')(e.target.value)} />
        </Field>
        <Field label="Amount pledged (₦)" htmlFor="np-amount">
          <AmountInput id="np-amount" value={form.amount} onChange={set('amount')} required />
        </Field>
        <Field label="Status" htmlFor="np-status">
          <select id="np-status" className="input" value={form.status} onChange={(e) => set('status')(e.target.value)}>
            <option value="contacted">Contacted (already spoken to)</option>
            <option value="new">New (needs a follow-up)</option>
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="What they said" htmlFor="np-message">
            <textarea id="np-message" className="input min-h-[72px]" value={form.message} onChange={(e) => set('message')(e.target.value)} maxLength={1000} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Committee notes" htmlFor="np-notes">
            <textarea id="np-notes" className="input min-h-[72px]" value={form.adminNotes} onChange={(e) => set('adminNotes')(e.target.value)} maxLength={2000} />
          </Field>
        </div>
        {error && (
          <div className="sm:col-span-2">
            <ErrorNote message={error} />
          </div>
        )}
      </form>
    </Modal>
  );
}

function FulfilPledge({ pledge, onClose, onDone }: { pledge: Pledge | null; onClose: () => void; onDone: (amount: number) => void }) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today());
  const [channel, setChannel] = useState('bank_ngn');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!pledge) return;
    setAmount(String(pledge.amount));
    setDate(today());
    setChannel('bank_ngn');
    setDetails('');
    setError(null);
  }, [pledge]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pledge) return;
    const n = parseAmount(amount);
    if (n === null || n < 1) return setError('Enter the amount actually received.');
    setBusy(true);
    setError(null);
    try {
      await api(`/admin/pledges/${pledge.id}/fulfil`, { method: 'POST', body: { amount: n, date, channel, details: details || undefined } });
      onDone(n);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(pledge)}
      onClose={onClose}
      eyebrow="Pledge → donation"
      title={pledge ? `Record ${pledge.name}'s payment` : ''}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="fulfil-form" className="btn btn-primary" disabled={busy}>
            {busy ? <Spinner className="h-4 w-4" /> : 'Record & mark fulfilled'}
          </button>
        </>
      }
    >
      {pledge && (
        <form id="fulfil-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <p className="text-[14px] text-navy/60 sm:col-span-2">
            Pledged {naira(pledge.amount)} on {dateLabel(pledge.createdAt)}. This adds a donation with their contact details and raises the total on the website.
          </p>
          <Field label="Amount received (₦)" htmlFor="f-amount">
            <AmountInput id="f-amount" value={amount} onChange={setAmount} required autoFocus />
          </Field>
          <Field label="Date received" htmlFor="f-date">
            <input id="f-date" type="date" className="input" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <div className="sm:col-span-2">
            <Field label="How it was received" htmlFor="f-channel">
              <select id="f-channel" className="input" value={channel} onChange={(e) => setChannel(e.target.value)}>
                {Object.entries(CHANNEL_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Additional details" htmlFor="f-details" hint="Transfer reference or other notes (optional).">
              <textarea id="f-details" className="input min-h-[72px]" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={2000} />
            </Field>
          </div>
          {error && (
            <div className="sm:col-span-2">
              <ErrorNote message={error} />
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}

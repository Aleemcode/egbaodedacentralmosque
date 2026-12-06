import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, HandCoins, Link2, Pencil, Search, Trash2, Users } from 'lucide-react';
import { RecordDonationMenu } from '../components/RecordDonationMenu';
import { AmountInput, EmptyState, ErrorNote, Field, Loading, Modal, PageHeader, Segmented, Spinner, Tag, useConfirm, useToast } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { usePermissions } from '../lib/auth';
import { CHANNEL_LABELS, dateLabel, naira, parseAmount, today } from '../lib/format';
import type { Donation, DonationKind } from '../lib/types';
import { useApi } from '../lib/useApi';

interface ListResponse {
  donations: Donation[];
  page: number;
  limit: number;
  count: number;
  total: number;
}

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function Donations() {
  const [params, setParams] = useSearchParams();
  const { canWrite } = usePermissions();
  const toast = useToast();
  const confirm = useConfirm();

  const [q, setQ] = useState('');
  const [kind, setKind] = useState<'' | DonationKind>('');
  const [channel, setChannel] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);

  const query = useMemo(() => {
    const s = new URLSearchParams();
    if (dq) s.set('q', dq);
    if (kind) s.set('kind', kind);
    if (channel) s.set('channel', channel);
    if (from) s.set('from', from);
    if (to) s.set('to', to);
    return s.toString();
  }, [dq, kind, channel, from, to]);
  useEffect(() => setPage(1), [query]);

  const { data, error, loading, reload } = useApi<ListResponse>(`/admin/donations?${query}&page=${page}&limit=50`);
  // A Donation being edited, or the kind of a new one. ?new=public|individual opens the form (dashboard, app shortcut).
  const initialNew = params.get('new');
  const [editing, setEditing] = useState<Donation | DonationKind | null>(
    initialNew && canWrite ? (initialNew === 'public' ? 'public' : 'individual') : null
  );

  const closeEditor = () => {
    setEditing(null);
    if (params.get('new')) setParams({}, { replace: true });
  };

  const remove = async (d: Donation) => {
    const ok = await confirm({
      title: 'Delete this donation?',
      body: (
        <>
          <strong className="num">{naira(d.amount)}</strong> {d.kind === 'public' ? 'raised through' : 'from'} {d.donorName} on {dateLabel(d.date)} will be removed and the total raised
          will go down by that amount.{d.pledgeId ? ' Its pledge goes back to "Contacted".' : ''}
        </>
      ),
      confirmLabel: 'Delete donation',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/admin/donations/${d.id}`, { method: 'DELETE' });
      toast('Donation deleted');
      reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const filtered = Boolean(query);
  const pages = data ? Math.max(1, Math.ceil(data.count / data.limit)) : 1;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Received" title="Donations">
        <a href={`/api/admin/donations/export.csv?${query}`} className="btn btn-ghost" download>
          <Download className="h-4 w-4" /> CSV
        </a>
        {canWrite && <RecordDonationMenu onPick={setEditing} />}
      </PageHeader>

      <Segmented<'' | DonationKind>
        label="Donation type"
        value={kind}
        onChange={setKind}
        options={[
          { value: '', label: 'All donations' },
          { value: 'individual', label: 'Individual donors' },
          { value: 'public', label: 'Public donations' },
        ]}
      />

      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_0.8fr_0.8fr]">
        <label className="relative block">
          <span className="sr-only">Search donations</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/40" />
          <input className="input pl-10" placeholder="Search donor or source, phone, email, notes" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="block">
          <span className="sr-only">Channel</span>
          <select className="input" value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="">All channels</option>
            {Object.entries(CHANNEL_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="sr-only">From date</span>
          <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        </label>
        <label className="block">
          <span className="sr-only">To date</span>
          <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
        </label>
      </div>

      {data && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <div className="text-[14.5px] text-navy/60">
            <span className="num font-semibold text-navy">{data.count.toLocaleString('en-NG')}</span> donation{data.count === 1 ? '' : 's'}
            {filtered ? ' match' : ''} totalling <span className="num font-semibold text-navy">{naira(data.total)}</span>
          </div>
          {loading && <Spinner className="h-4 w-4 text-navy/40" />}
        </div>
      )}

      {error && <ErrorNote message={error} onRetry={reload} />}
      {!data && loading && <Loading />}

      {data && data.donations.length === 0 && (
        <div className="card">
          <EmptyState icon={<HandCoins className="h-6 w-6" />} title={filtered ? 'No matching donations' : 'No donations recorded yet'}>
            {filtered ? 'Try a different search or date range.' : 'Record direct transfers, cash and other gifts here. Each one adds to the total raised on the website.'}
          </EmptyState>
        </div>
      )}

      {data && data.donations.length > 0 && (
        <div className="card overflow-hidden">
          {/* Desktop table */}
          <table className="hidden w-full text-[14.5px] md:table">
            <thead>
              <tr className="eyebrow border-b border-line text-left text-navy/50">
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Donor / source</th>
                <th className="px-3 py-3 font-semibold">Contact</th>
                <th className="px-3 py-3 font-semibold">Channel</th>
                <th className="px-3 py-3 text-right font-semibold">Amount</th>
                {canWrite && <th className="w-24 px-5 py-3" />}
              </tr>
            </thead>
            <tbody>
              {data.donations.map((d) => (
                <tr key={d.id} className="border-b border-line last:border-0 hover:bg-cream/50">
                  <td className="num whitespace-nowrap px-5 py-3.5 text-navy/70">{dateLabel(d.date)}</td>
                  <td className="px-3 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{d.donorName}</span>
                      {d.kind === 'public' && <PublicTag />}
                    </div>
                    {d.details && <div className="line-clamp-1 max-w-xs text-[13px] text-navy/50">{d.details}</div>}
                  </td>
                  <td className="px-3 py-3.5 text-[13.5px] text-navy/65">
                    {d.kind === 'public' ? (
                      <span className="text-navy/40">No contact</span>
                    ) : (
                      <>
                        <div className="num">{d.phone ?? ''}</div>
                        <div className="truncate">{d.email ?? ''}</div>
                        {!d.phone && !d.email && '—'}
                      </>
                    )}
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13.5px] text-navy/65">{CHANNEL_LABELS[d.channel] ?? d.channel}</span>
                      {d.pledgeId && (
                        <Tag tone="ok">
                          <Link2 className="mr-1 h-3 w-3" /> Pledge
                        </Tag>
                      )}
                    </div>
                  </td>
                  <td className="num whitespace-nowrap px-3 py-3.5 text-right font-semibold">{naira(d.amount)}</td>
                  {canWrite && (
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <button type="button" className="inline-grid h-9 w-9 place-items-center rounded-full hover:bg-navy/5" onClick={() => setEditing(d)} aria-label={`Edit donation from ${d.donorName}`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" className="inline-grid h-9 w-9 place-items-center rounded-full text-danger hover:bg-danger-tint" onClick={() => remove(d)} aria-label={`Delete donation from ${d.donorName}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile list */}
          <ul className="divide-y divide-line md:hidden">
            {data.donations.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left active:bg-cream/60"
                  onClick={() => canWrite && setEditing(d)}
                  disabled={!canWrite}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-medium">{d.donorName}</span>
                      {d.kind === 'public' && <PublicTag />}
                    </div>
                    <div className="text-[13px] text-navy/50">
                      {dateLabel(d.date)} · {CHANNEL_LABELS[d.channel] ?? d.channel}
                    </div>
                    {d.details && <div className="mt-0.5 line-clamp-1 text-[13px] text-navy/45">{d.details}</div>}
                  </div>
                  <div className="num shrink-0 text-[15px] font-semibold">{naira(d.amount)}</div>
                </button>
              </li>
            ))}
          </ul>
        </div>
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

      <DonationEditor
        open={editing !== null}
        donation={typeof editing === 'object' ? editing : null}
        newKind={typeof editing === 'string' ? editing : 'individual'}
        onClose={closeEditor}
        onDelete={editing && typeof editing === 'object' ? () => { const d = editing; closeEditor(); remove(d); } : undefined}
        onSaved={(msg) => {
          closeEditor();
          toast(msg);
          reload();
        }}
      />
    </div>
  );
}

function PublicTag() {
  return (
    <Tag tone="sand">
      <Users className="mr-1 h-3 w-3" /> Public
    </Tag>
  );
}

const SOURCE_SUGGESTIONS = ["Jumu'ah collection", 'Ramadan Tafsir appeal', 'Eid prayer collection', 'Fundraising event', 'Donation box'];

function DonationEditor({
  open,
  donation,
  newKind,
  onClose,
  onSaved,
  onDelete,
}: {
  open: boolean;
  donation: Donation | null;
  newKind: DonationKind;
  onClose: () => void;
  onSaved: (message: string) => void;
  onDelete?: () => void;
}) {
  const blank = (kind: DonationKind) => ({
    kind,
    donorName: '',
    amount: '',
    date: today(),
    phone: '',
    email: '',
    channel: kind === 'public' ? 'cash' : 'bank_ngn',
    details: '',
  });
  const [form, setForm] = useState(blank(newKind));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      donation
        ? {
            kind: donation.kind,
            donorName: donation.donorName,
            amount: String(donation.amount),
            date: donation.date,
            phone: donation.phone ?? '',
            email: donation.email ?? '',
            channel: donation.channel,
            details: donation.details ?? '',
          }
        : blank(newKind)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, donation, newKind]);

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const isPublic = form.kind === 'public';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = parseAmount(form.amount);
    if (amount === null || amount < 1) return setError('Enter the amount received in naira.');
    setBusy(true);
    setError(null);
    try {
      // Public donations carry no contact details.
      const body = isPublic ? { ...form, amount, phone: '', email: '' } : { ...form, amount };
      if (donation) await api(`/admin/donations/${donation.id}`, { method: 'PATCH', body });
      else await api('/admin/donations', { method: 'POST', body });
      onSaved(donation ? 'Donation updated' : `Recorded ${naira(amount)} ${isPublic ? 'raised through' : 'from'} ${form.donorName}`);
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
      eyebrow={isPublic ? 'Public donation' : 'Individual donor'}
      title={donation ? 'Edit donation' : isPublic ? 'Record a public donation' : 'Record a donation'}
      footer={
        <>
          {onDelete && (
            <button type="button" className="btn btn-ghost mr-auto text-danger" onClick={onDelete}>
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="donation-form" className="btn btn-primary" disabled={busy}>
            {busy ? <Spinner className="h-4 w-4" /> : donation ? 'Save changes' : 'Record donation'}
          </button>
        </>
      }
    >
      <form id="donation-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Segmented<DonationKind>
            label="Donation type"
            value={form.kind}
            onChange={(k) => setForm((f) => ({ ...f, kind: k }))}
            options={[
              { value: 'individual', label: 'Individual donor' },
              { value: 'public', label: 'Public donation' },
            ]}
          />
          {donation?.pledgeId && isPublic && (
            <p className="mt-2 text-[13px] text-danger">This came from a pledge, so it has to stay an individual donation.</p>
          )}
        </div>
        <div className="sm:col-span-2">
          {isPublic ? (
            <Field label="Source" htmlFor="d-name" hint="Where the money was raised, e.g. a collection or event. Public donations have no contact details.">
              <input
                id="d-name"
                className="input"
                list="donation-sources"
                value={form.donorName}
                onChange={(e) => set('donorName')(e.target.value)}
                required
                maxLength={160}
                autoFocus
                placeholder="Jumu'ah collection"
              />
              <datalist id="donation-sources">
                {SOURCE_SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </Field>
          ) : (
            <Field label="Donor" htmlFor="d-name" hint='Use "Anonymous" if the donor asked not to be named.'>
              <input id="d-name" className="input" value={form.donorName} onChange={(e) => set('donorName')(e.target.value)} required maxLength={160} autoFocus />
            </Field>
          )}
        </div>
        <Field label="Amount (₦)" htmlFor="d-amount">
          <AmountInput id="d-amount" value={form.amount} onChange={set('amount')} required />
        </Field>
        <Field label="Date received" htmlFor="d-date">
          <input id="d-date" type="date" className="input" value={form.date} max={today()} onChange={(e) => set('date')(e.target.value)} required />
        </Field>
        {!isPublic && (
          <>
            <Field label="Contact phone" htmlFor="d-phone">
              <input id="d-phone" type="tel" className="input num" value={form.phone} onChange={(e) => set('phone')(e.target.value)} placeholder="0803 000 0000" />
            </Field>
            <Field label="Contact email" htmlFor="d-email">
              <input id="d-email" type="email" className="input" value={form.email} onChange={(e) => set('email')(e.target.value)} />
            </Field>
          </>
        )}
        <div className="sm:col-span-2">
          <Field label="How it was received" htmlFor="d-channel">
            <select id="d-channel" className="input" value={form.channel} onChange={(e) => set('channel')(e.target.value)}>
              {Object.entries(CHANNEL_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field
            label="Additional details"
            htmlFor="d-details"
            hint={isPublic ? 'Who counted it, where it was banked, the event…' : "Transfer reference, what it's for, who received it, dedication…"}
          >
            <textarea id="d-details" className="input min-h-[96px]" value={form.details} onChange={(e) => set('details')(e.target.value)} maxLength={2000} />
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

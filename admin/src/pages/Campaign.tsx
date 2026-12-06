import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Equal, Minus, Plus } from 'lucide-react';
import { AmountInput, ErrorNote, Field, Loading, PageHeader, ProgressBar, Spinner, useToast } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { usePermissions } from '../lib/auth';
import { dateLabel, naira, parseAmount } from '../lib/format';
import type { Summary } from '../lib/types';
import { useApi } from '../lib/useApi';

function Line({ label, value, sign, strong, tone }: { label: string; value: number; sign?: 'plus' | 'minus' | 'equals'; strong?: boolean; tone?: 'sand' }) {
  const Icon = sign === 'plus' ? Plus : sign === 'minus' ? Minus : sign === 'equals' ? Equal : null;
  return (
    <div className={`flex items-center justify-between gap-4 py-3.5 ${strong ? 'border-t-2 border-navy/80' : 'border-t border-line'}`}>
      <div className="flex items-center gap-3 text-[15px]">
        <span className="grid h-6 w-6 place-items-center text-navy/40">{Icon && <Icon className="h-4 w-4" />}</span>
        <span className={strong ? 'font-semibold' : 'text-navy/75'}>{label}</span>
      </div>
      <span className={`num ${strong ? 'display text-[24px]' : 'text-[16px] font-medium'} ${tone === 'sand' ? 'text-sand-text' : ''}`}>{naira(value)}</span>
    </div>
  );
}

export default function Campaign() {
  const { data, error, loading, reload, setData } = useApi<{ summary: Summary }>('/admin/campaign');
  const { canWrite } = usePermissions();
  const toast = useToast();
  const [target, setTarget] = useState('');
  const [opening, setOpening] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setTarget(String(data.summary.target));
    setOpening(String(data.summary.openingBalance));
  }, [data]);

  if (!data) return loading ? <Loading /> : <ErrorNote message={error ?? 'Could not load.'} onRetry={reload} />;
  const s = data.summary;

  const t = parseAmount(target);
  const o = parseAmount(opening);
  const dirty = t !== s.target || o !== s.openingBalance;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (t === null || t < 1) return setFormError('Enter the campaign target in naira.');
    if (o === null) return setFormError('Enter the opening balance in naira (0 if none).');
    setBusy(true);
    setFormError(null);
    try {
      const r = await api<{ summary: Summary }>('/admin/campaign', { method: 'PATCH', body: { target: t, openingBalance: o } });
      setData(r);
      toast('Campaign figures saved — the website updates within a minute');
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Donation stats" title="Target & total raised" />

      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <section className="card p-5 sm:p-7">
          <div className="eyebrow text-gold-deep">How the website's figures are worked out</div>
          <div className="mt-4">
            <Line label="Opening balance (raised before records were kept here)" value={s.openingBalance} />
            <Line label={`Donations recorded here (${s.donationCount})`} value={s.recordedDonations} sign="plus" />
            <Line label="Total raised" value={s.totalRaised} sign="equals" strong />
          </div>
          <div className="mt-6">
            <Line label="Campaign target" value={s.target} />
            <Line label="Total raised" value={s.totalRaised} sign="minus" />
            <Line label={s.surplus > 0 ? 'Outstanding (target exceeded!)' : 'Outstanding'} value={s.outstanding} sign="equals" strong tone="sand" />
          </div>
          <ProgressBar percent={s.percent} className="mt-6" />
          <div className="mt-2 flex justify-between text-[13.5px] text-navy/55">
            <span className="num">{s.percent.toFixed(2)}% raised</span>
            <span>Updated {dateLabel(s.lastUpdated)}</span>
          </div>
          <Link to="/donations" className="mt-6 inline-flex items-center gap-1.5 text-[14.5px] text-blue">
            Record or correct donations <ArrowRight className="h-4 w-4" />
          </Link>
        </section>

        <section className="card p-5 sm:p-7">
          <div className="eyebrow text-gold-deep">Set by the committee</div>
          <h2 className="display mt-1 text-[22px]">Campaign figures</h2>
          <p className="mt-2 text-[14px] text-navy/60">
            Outstanding is never typed in — it is always the target minus the total raised. To change the total raised, record donations;
            use the opening balance only for money received before this system.
          </p>
          <form onSubmit={save} className="mt-5 space-y-4">
            <Field label="Campaign target (₦)" htmlFor="c-target">
              {canWrite ? <AmountInput id="c-target" value={target} onChange={setTarget} required /> : <div className="num text-[17px]">{naira(s.target)}</div>}
            </Field>
            <Field label="Opening balance (₦)" htmlFor="c-opening" hint={canWrite ? 'Money raised before donations were recorded in this admin.' : undefined}>
              {canWrite ? <AmountInput id="c-opening" value={opening} onChange={setOpening} required /> : <div className="num text-[17px]">{naira(s.openingBalance)}</div>}
            </Field>
            {formError && <ErrorNote message={formError} />}
            {canWrite && (
              <div className="flex gap-2">
                <button type="submit" className="btn btn-primary" disabled={busy || !dirty}>
                  {busy ? <Spinner className="h-4 w-4" /> : 'Save figures'}
                </button>
                {dirty && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setTarget(String(s.target));
                      setOpening(String(s.openingBalance));
                    }}
                  >
                    Reset
                  </button>
                )}
              </div>
            )}
          </form>
        </section>
      </div>
    </div>
  );
}

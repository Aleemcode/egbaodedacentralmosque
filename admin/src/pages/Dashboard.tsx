import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, HandCoins, HandHeart, Plus, Users } from 'lucide-react';
import { RecordDonationMenu } from '../components/RecordDonationMenu';
import { MonthlyChart } from '../components/MonthlyChart';
import { ErrorNote, Loading, PageHeader, ProgressBar, StatusBadge } from '../components/ui';
import { usePermissions } from '../lib/auth';
import { CHANNEL_LABELS, dateLabel, naira, nairaShort, relative } from '../lib/format';
import type { Dashboard } from '../lib/types';
import { useApi } from '../lib/useApi';

function Tile({ label, value, sub, to }: { label: string; value: string; sub?: string; to?: string }) {
  const body = (
    <>
      <div className="eyebrow text-navy/50">{label}</div>
      <div className="display num mt-2 text-[26px]">{value}</div>
      {sub && <div className="mt-1 text-[13px] text-navy/55">{sub}</div>}
    </>
  );
  return to ? (
    <Link to={to} className="card block p-5 transition hover:shadow-[0_0_0_1px_rgba(58,123,185,0.4)]">
      {body}
    </Link>
  ) : (
    <div className="card p-5">{body}</div>
  );
}

export default function DashboardPage() {
  const { data, error, loading, reload } = useApi<Dashboard>('/admin/dashboard');
  const { canWrite } = usePermissions();
  const navigate = useNavigate();

  if (!data) return loading ? <Loading /> : <ErrorNote message={error ?? 'Could not load.'} onRetry={reload} />;
  const s = data.summary;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Dashboard" title={<>As-salamu alaykum</>}>
        {canWrite && (
          <>
            <Link to="/pledges?new=1" className="btn btn-ghost">
              <Plus className="h-4 w-4" /> Pledge
            </Link>
            <RecordDonationMenu onPick={(kind) => navigate(`/donations?new=${kind}`)} />
          </>
        )}
      </PageHeader>

      {/* Headline: target / raised / outstanding */}
      <section className="rise overflow-hidden rounded-[26px] bg-navy p-6 text-paper sm:p-8" aria-label="Campaign progress">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="eyebrow rounded-full bg-gold px-3 py-1.5 text-ink">Campaign progress</span>
          <span className="eyebrow text-paper/50">Updated {dateLabel(s.lastUpdated)}</span>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-[1.3fr_1fr_1fr] md:items-end">
          <div>
            <div className="eyebrow text-paper/55">Total raised</div>
            <div className="display num mt-1 text-[clamp(2.4rem,6vw,3.6rem)]">{naira(s.totalRaised)}</div>
          </div>
          <div>
            <div className="eyebrow text-paper/55">Target</div>
            <div className="display num mt-1 text-[26px]">{naira(s.target)}</div>
          </div>
          <div>
            <div className="eyebrow text-paper/55">Outstanding</div>
            <div className="display num mt-1 text-[26px] text-sand">{naira(s.outstanding)}</div>
          </div>
        </div>
        <ProgressBar percent={s.percent} tone="gold" className="mt-6" />
        <div className="mt-3 flex flex-wrap justify-between gap-2 text-[13.5px] text-paper/60">
          <span className="num">{s.percent.toFixed(2)}% of target</span>
          <span className="num">
            {naira(s.openingBalance)} opening balance + {naira(s.recordedDonations)} recorded
          </span>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tile label="This month" value={nairaShort(data.thisMonth.amount)} sub={`${data.thisMonth.count} donation${data.thisMonth.count === 1 ? '' : 's'}`} to="/donations" />
        <Tile label="Donations recorded" value={s.donationCount.toLocaleString('en-NG')} sub={`${data.donorCount} named donors`} to="/donations" />
        <Tile label="Average individual gift" value={nairaShort(data.averageDonation)} sub={data.largestDonation ? `Largest ${nairaShort(data.largestDonation.amount)}` : 'No gifts yet'} />
        <Tile label="Open pledges" value={nairaShort(data.pledges.open.amount)} sub={`${data.pledges.open.count} waiting · ${data.pledges.byStatus.new.count} new`} to="/pledges?status=open" />
        <Tile label="Pledges fulfilled" value={nairaShort(data.pledges.byStatus.fulfilled.amount)} sub={`${data.pledges.byStatus.fulfilled.count} of ${data.pledges.total} pledges`} to="/pledges?status=fulfilled" />
        <Tile label="Still needed" value={nairaShort(s.outstanding)} sub={`${(100 - s.percent).toFixed(1)}% of target`} to="/campaign" />
        <Tile label="Gallery images" value={String(data.images.published)} sub={`${data.images.total - data.images.published} hidden`} to="/images" />
        <Tile
          label="Public donations"
          value={nairaShort(data.byKind.public.amount)}
          sub={`${data.byKind.public.count} collection${data.byKind.public.count === 1 ? '' : 's'} · ${nairaShort(data.byKind.individual.amount)} from individuals`}
          to="/donations"
        />
      </div>

      <section className="card p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <div className="eyebrow text-gold-deep">Last 12 months</div>
            <h2 className="display mt-1 text-[22px]">Donations received per month</h2>
          </div>
        </div>
        <div className="mt-4">
          <MonthlyChart months={data.months} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="display text-[20px]">Recent donations</h2>
            <Link to="/donations" className="flex items-center gap-1 text-[13.5px] text-blue">
              All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data.recentDonations.length === 0 ? (
            <div className="flex items-center gap-3 py-8 text-[14.5px] text-navy/55">
              <HandCoins className="h-5 w-5 text-steel" /> No donations recorded yet.
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {data.recentDonations.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate text-[15px] font-medium">
                      {d.kind === 'public' && <Users className="h-3.5 w-3.5 shrink-0 text-sand-text" aria-label="Public donation" />}
                      {d.donorName}
                    </div>
                    <div className="text-[13px] text-navy/50">
                      {dateLabel(d.date)} · {d.kind === 'public' ? 'Public' : CHANNEL_LABELS[d.channel] ?? d.channel}
                    </div>
                  </div>
                  <div className="num shrink-0 text-[15px] font-semibold">{naira(d.amount)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="display text-[20px]">Latest pledges</h2>
            <Link to="/pledges" className="flex items-center gap-1 text-[13.5px] text-blue">
              All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data.recentPledges.length === 0 ? (
            <div className="flex items-center gap-3 py-8 text-[14.5px] text-navy/55">
              <HandHeart className="h-5 w-5 text-steel" /> No pledges yet. Pledges from the website appear here.
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {data.recentPledges.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-medium">{p.name}</div>
                    <div className="text-[13px] text-navy/50">
                      {relative(p.createdAt)} · {p.source === 'website' ? 'Website' : 'Added by admin'}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="num text-[15px] font-semibold">{naira(p.amount)}</span>
                    <StatusBadge status={p.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

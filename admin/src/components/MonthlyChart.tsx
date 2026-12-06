import { useState } from 'react';
import { monthLabel, naira, nairaShort } from '../lib/format';

interface Month {
  month: string;
  total: number;
  count: number;
}

/** Clean axis maximum and ticks: 1, 2 or 5 × 10^n steps. */
function niceScale(max: number) {
  if (max <= 0) return { top: 1, ticks: [0] };
  const rough = max / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= rough)!;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
  return { top, ticks };
}

/**
 * Donations received per month, last 12 months. One series in Mosque Blue (validated on the paper surface):
 * columns ≤ 24px with 4px rounded caps, hairline grid, the peak labelled, hover tooltip, table view.
 */
export function MonthlyChart({ months }: { months: Month[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = Math.max(0, ...months.map((m) => m.total));
  const { top, ticks } = niceScale(max);
  const peak = max > 0 ? months.findIndex((m) => m.total === max) : -1;
  const H = 180;

  return (
    <div>
      <div className="flex items-center justify-end">
        <button type="button" onClick={() => setTable((t) => !t)} className="text-[13px] text-blue underline-offset-4 hover:underline">
          {table ? 'Show chart' : 'Show as table'}
        </button>
      </div>

      {table ? (
        <table className="mt-3 w-full text-[14px]">
          <thead>
            <tr className="eyebrow text-left text-navy/50">
              <th className="py-2 font-semibold">Month</th>
              <th className="py-2 text-right font-semibold">Donations</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.month} className="border-t border-line">
                <td className="py-2">{monthLabel(m.month)} {m.month.slice(0, 4)}</td>
                <td className="num py-2 text-right">{m.count}</td>
                <td className="num py-2 text-right">{naira(m.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="mt-6 flex gap-3">
          {/* y axis */}
          <div className="relative w-11 shrink-0" style={{ height: H }} aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="num absolute right-0 -translate-y-1/2 text-[11.5px] text-navy/45" style={{ top: H - (t / top) * H }}>
                {t === 0 ? '0' : nairaShort(t).replace('₦', '')}
              </span>
            ))}
          </div>
          <div className="relative flex-1">
            {/* grid */}
            <div className="absolute inset-x-0 top-0" style={{ height: H }} aria-hidden>
              {ticks.map((t) => (
                <div key={t} className={`absolute inset-x-0 h-px ${t === 0 ? 'bg-navy/25' : 'bg-navy/[0.07]'}`} style={{ top: H - (t / top) * H }} />
              ))}
            </div>
            {/* columns */}
            <div className="relative grid grid-cols-12" style={{ height: H }} role="list" aria-label="Donations per month">
              {months.map((m, i) => {
                const h = (m.total / top) * H;
                return (
                  <div
                    key={m.month}
                    role="listitem"
                    tabIndex={0}
                    aria-label={`${monthLabel(m.month)} ${m.month.slice(0, 4)}: ${naira(m.total)} from ${m.count} donations`}
                    className="relative flex h-full cursor-default items-end justify-center outline-none"
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                  >
                    {hover === i && <div className="absolute inset-y-0 inset-x-[2px] rounded-md bg-navy/[0.04]" aria-hidden />}
                    {m.total > 0 && (
                      <div
                        className={`relative w-full max-w-[24px] rounded-t-[4px] transition-[height] duration-700 ${hover === null || hover === i ? 'bg-blue' : 'bg-blue/45'}`}
                        style={{ height: Math.max(2, h), marginInline: 1 }}
                      />
                    )}
                    {i === peak && hover === null && (
                      <span className="num absolute whitespace-nowrap text-[11.5px] font-medium text-navy/70" style={{ bottom: h + 6 }}>
                        {nairaShort(m.total)}
                      </span>
                    )}
                    {hover === i && (
                      <div
                        className="pointer-events-none absolute z-10 whitespace-nowrap rounded-xl bg-navy px-3 py-2 text-paper shadow-lg"
                        style={{ bottom: Math.min(H - 40, h + 10), ...(i > 8 ? { right: 0 } : i < 3 ? { left: 0 } : {}) }}
                      >
                        <div className="eyebrow text-sand">{monthLabel(m.month)} {m.month.slice(0, 4)}</div>
                        <div className="num mt-0.5 text-[15px] font-semibold">{naira(m.total)}</div>
                        <div className="text-[12px] text-paper/60">{m.count} donation{m.count === 1 ? '' : 's'}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {/* x axis */}
            <div className="mt-2 grid grid-cols-12" aria-hidden>
              {months.map((m, i) => (
                <span key={m.month} className={`text-center text-[11.5px] text-navy/45 ${i % 2 === 1 ? 'max-sm:invisible' : ''}`}>
                  {monthLabel(m.month)}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { PledgeForm } from './PledgeForm';

const fmtNaira = (n: number) => '₦' + Math.round(n).toLocaleString('en-NG');
const fmtShort = (n: number) =>
  n >= 1_000_000 ? `₦${n / 1_000_000}M` : n >= 1000 ? `₦${(n / 1000).toLocaleString('en-NG')}k` : fmtNaira(n);

export interface Material {
  id: string;
  name: string;
  unit: string;
  unitPlural: string;
  unitRate: number;
  category: string;
  description: string;
}

export type PledgeMode = 'materials' | 'amount';

const AMOUNT_PRESETS = [5000, 25000, 100000, 500000, 1000000, 5000000];

/** Short, scannable material names; the full spec stays in the title attribute. */
const shortName = (name: string) => name.replace(/\s*\(.*?\)\s*/g, ' ').trim();

/**
 * One compact panel for pledging: choose (materials or an amount) on the left,
 * the running summary and contact details on the right. Replaces the long
 * material list + separate pledge tab.
 */
export function PledgePanel({
  materials,
  quantities,
  onQty,
  onClear,
  mode,
  onMode,
  amount,
  onAmount,
  contacts,
  focusSignal,
  onSubmitted,
}: {
  materials: Material[];
  quantities: Record<string, number>;
  onQty: (id: string, qty: number) => void;
  onClear: () => void;
  mode: PledgeMode;
  onMode: (m: PledgeMode) => void;
  amount: number;
  onAmount: (n: number) => void;
  contacts: { role: string; display: string; whatsapp: string }[];
  focusSignal: number;
  onSubmitted: () => void;
}) {
  const categories = ['All', ...Array.from(new Set(materials.map((m) => m.category)))];
  const [category, setCategory] = useState('All');
  const [custom, setCustom] = useState('');
  /** Phones show the first few materials until asked for the rest, to keep the page short. */
  const [showAll, setShowAll] = useState(false);
  const MOBILE_PREVIEW = 4;

  const chosen = materials
    .map((m) => ({ m, qty: quantities[m.id] || 0 }))
    .filter((x) => x.qty > 0)
    .map((x) => ({ ...x, subtotal: x.qty * x.m.unitRate }));
  const itemsTotal = chosen.reduce((s, x) => s + x.subtotal, 0);
  const total = mode === 'materials' ? itemsTotal : amount;
  const visible = category === 'All' ? materials : materials.filter((m) => m.category === category);

  const tab = (id: PledgeMode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === id}
      onClick={() => onMode(id)}
      className={`rounded-full px-5 py-2.5 text-[14px] transition ${mode === id ? 'bg-paper text-ink' : 'text-paper/75 hover:bg-white/10'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
      {/* ---------- Step 1 · choose ---------- */}
      <div className="lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="eyebrow text-paper/55">
            <span className="text-sand">Step 1</span> · Choose your gift
          </div>
          <div className="inline-flex gap-1 rounded-full bg-white/[0.06] p-1" role="tablist" aria-label="Pledge type">
            {tab('materials', 'Sponsor materials')}
            {tab('amount', 'Pledge an amount')}
          </div>
        </div>

        {mode === 'materials' ? (
          <>
            <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter materials">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] transition ${
                    category === c ? 'border-sand bg-sand text-ink' : 'border-white/15 text-paper/70 hover:border-white/35'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {visible.map((m, idx) => {
                const qty = quantities[m.id] || 0;
                const active = qty > 0;
                const folded = category === 'All' && !showAll && idx >= MOBILE_PREVIEW && !active;
                return (
                  <li
                    key={m.id}
                    title={`${m.name}: ${m.description}`}
                    className={`${folded ? 'hidden sm:flex' : 'flex'} items-center gap-3 rounded-2xl py-3 pl-4 pr-2 ring-1 transition ${
                      active ? 'bg-white/[0.06] ring-gold/70' : 'ring-white/10 hover:ring-white/25'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-[15px] font-medium leading-snug">{shortName(m.name)}</div>
                      <div className="num mt-0.5 text-[13px] text-paper/50">
                        {fmtNaira(m.unitRate)} / {m.unit}
                        {active && <span className="text-sand"> · {fmtNaira(qty * m.unitRate)}</span>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center rounded-full ring-1 ring-white/15">
                      <button
                        type="button"
                        onClick={() => onQty(m.id, Math.max(0, qty - 1))}
                        disabled={qty === 0}
                        className="grid h-10 w-10 place-items-center text-paper/70 hover:text-paper disabled:opacity-30"
                        aria-label={`Fewer ${m.unitPlural}`}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        inputMode="numeric"
                        aria-label={`${m.unitPlural} of ${shortName(m.name)}`}
                        value={qty || ''}
                        placeholder="0"
                        onChange={(e) => onQty(m.id, Math.min(100000, Number(e.target.value.replace(/\D/g, '')) || 0))}
                        className="num w-10 bg-transparent text-center text-[15px] placeholder:text-paper/35 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => onQty(m.id, qty + 1)}
                        className="grid h-10 w-10 place-items-center text-paper/70 hover:text-paper"
                        aria-label={`More ${m.unitPlural}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {category === 'All' && !showAll && visible.length > MOBILE_PREVIEW && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="pill mt-3 w-full justify-center py-3 text-[14px] text-paper/80 ring-1 ring-white/15 hover:bg-white/5 sm:hidden"
              >
                Show all {visible.length} materials <Plus className="h-4 w-4" />
              </button>
            )}
          </>
        ) : (
          <div className="mt-6">
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Pledge amount">
              {AMOUNT_PRESETS.map((a) => (
                <button
                  key={a}
                  type="button"
                  role="radio"
                  aria-checked={amount === a && !custom}
                  onClick={() => {
                    setCustom('');
                    onAmount(a);
                  }}
                  className={`num rounded-2xl py-4 text-[17px] transition ${
                    amount === a && !custom ? 'bg-paper text-ink' : 'ring-1 ring-white/15 hover:ring-white/35'
                  }`}
                >
                  {fmtShort(a)}
                </button>
              ))}
            </div>
            <label htmlFor="pl-custom" className="eyebrow mt-6 block text-paper/55">
              Or enter your own amount (₦)
            </label>
            <input
              id="pl-custom"
              inputMode="numeric"
              value={custom}
              placeholder="e.g. 50,000"
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                setCustom(digits ? Number(digits).toLocaleString('en-NG') : '');
                onAmount(Number(digits) || 0);
              }}
              className="num mt-2 w-full rounded-2xl bg-ink-2 px-4 py-3.5 text-[17px] text-paper ring-1 ring-white/12 placeholder:text-paper/35 focus:outline-none focus:ring-2 focus:ring-sand"
            />
            {amount >= 1000 && (
              <p className="mt-4 text-[15px] font-light text-paper/65">
                {fmtNaira(amount)} lays <span className="text-sand">{Math.floor(amount / 1000).toLocaleString('en-NG')} blocks</span> in the mosque walls.
              </p>
            )}
          </div>
        )}
      </div>

      {/* ---------- Step 2 · summary + details ---------- */}
      <div className="lg:col-span-5">
        <div className="rounded-[28px] bg-ink-2 p-6 ring-1 ring-white/10 sm:p-7 lg:sticky lg:top-24">
          <div className="eyebrow text-paper/55">
            <span className="text-sand">Step 2</span> · Your pledge
          </div>
          <div className="display num mt-3 text-[clamp(2.2rem,4vw,3rem)] leading-none">
            {total > 0 ? fmtNaira(total) : <span className="text-paper/35">₦0</span>}
          </div>

          {mode === 'materials' && chosen.length > 0 ? (
            <ul className="mt-4 space-y-1.5">
              {chosen.map(({ m, qty, subtotal }) => (
                <li key={m.id} className="flex items-center justify-between gap-3 text-[14px]">
                  <span className="min-w-0 truncate text-paper/75">
                    <span className="num">{qty.toLocaleString('en-NG')}</span> × {shortName(m.name)}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <span className="num text-paper/60">{fmtNaira(subtotal)}</span>
                    <button
                      type="button"
                      onClick={() => onQty(m.id, 0)}
                      className="grid h-7 w-7 place-items-center rounded-full text-paper/45 hover:bg-white/10 hover:text-paper"
                      aria-label={`Remove ${shortName(m.name)}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </li>
              ))}
              <li>
                <button type="button" onClick={onClear} className="text-[13px] text-paper/45 underline-offset-4 hover:text-paper hover:underline">
                  Clear all
                </button>
              </li>
            </ul>
          ) : (
            <p className="mt-3 text-[14px] font-light text-paper/50">
              {mode === 'materials' ? 'Add materials and your total builds up here.' : 'Pick or type an amount to pledge.'}
            </p>
          )}

          <PledgeForm
            embedded
            suggestedAmount={mode === 'amount' ? amount : 0}
            items={
              mode === 'materials'
                ? chosen.map(({ m, qty, subtotal }) => ({ materialId: m.id, qty, label: `${qty} × ${m.name}`, subtotal }))
                : []
            }
            contacts={contacts}
            focusSignal={focusSignal}
            onSubmitted={onSubmitted}
          />
        </div>
      </div>
    </div>
  );
}

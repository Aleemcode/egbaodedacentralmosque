import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, User, Users } from 'lucide-react';
import type { DonationKind } from '../lib/types';

export const KIND_OPTIONS: { kind: DonationKind; label: string; hint: string; icon: typeof User }[] = [
  { kind: 'public', label: 'Public donation', hint: "A sum raised from the public, e.g. a Jumu'ah collection", icon: Users },
  { kind: 'individual', label: 'Individual donor', hint: 'One named person or family, with their contact', icon: User },
];

/** "Record donation" button that asks which kind first. */
export function RecordDonationMenu({ onPick, align = 'right' }: { onPick: (kind: DonationKind) => void; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    items.current[0]?.focus();
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        wrap.current?.querySelector<HTMLButtonElement>('[aria-haspopup]')?.focus();
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const i = items.current.findIndex((el) => el === document.activeElement);
        const next = (i + (e.key === 'ArrowDown' ? 1 : -1) + KIND_OPTIONS.length) % KIND_OPTIONS.length;
        items.current[next]?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative">
      <button type="button" className="btn btn-primary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Plus className="h-4 w-4" /> Record donation <ChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Type of donation"
          className={`rise absolute top-full z-40 mt-2 w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl bg-paper p-1.5 shadow-[0_18px_50px_rgba(11,22,34,0.22)] ring-1 ring-line ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {KIND_OPTIONS.map((o, i) => (
            <button
              key={o.kind}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onPick(o.kind);
              }}
              className="flex w-full items-start gap-3 rounded-xl p-3 text-left outline-none transition hover:bg-cream focus:bg-cream"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-tint text-blue">
                <o.icon className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-[14.5px] font-medium text-navy">{o.label}</span>
                <span className="mt-0.5 block text-[12.5px] text-navy/55">{o.hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

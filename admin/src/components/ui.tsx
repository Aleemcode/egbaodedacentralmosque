import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { parseAmount, naira } from '../lib/format';
import type { PledgeStatus } from '../lib/types';

/* ------------------------------ layout bits ------------------------------ */

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <div className="eyebrow flex items-center gap-2 text-gold-deep">
            <span className="h-1.5 w-1.5 bg-gold" aria-hidden />
            {eyebrow}
          </div>
        )}
        <h1 className="display mt-2 text-[clamp(1.9rem,4vw,2.6rem)]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden />;
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-16 text-navy/55" role="status">
      <Spinner /> {label}
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-danger-tint p-4 text-[14.5px] text-danger" role="alert">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="flex-1">{message}</div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-medium underline underline-offset-4">
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-cream text-steel">{icon}</div>
      <div className="display mt-4 text-[20px]">{title}</div>
      {children && <div className="mt-2 max-w-sm text-[14.5px] text-navy/60">{children}</div>}
    </div>
  );
}

const STATUS_STYLES: Record<PledgeStatus, string> = {
  new: 'bg-blue-tint text-blue',
  contacted: 'bg-sand-tint text-sand-text',
  fulfilled: 'bg-ok-tint text-ok',
  cancelled: 'bg-navy/[0.06] text-navy/55',
};
const STATUS_TEXT: Record<PledgeStatus, string> = { new: 'New', contacted: 'Contacted', fulfilled: 'Fulfilled', cancelled: 'Cancelled' };

export function StatusBadge({ status }: { status: PledgeStatus }) {
  return <span className={`eyebrow inline-flex rounded-full px-2.5 py-1 ${STATUS_STYLES[status]}`}>{STATUS_TEXT[status]}</span>;
}

export function Tag({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'blue' | 'sand' | 'ok' }) {
  const tones = {
    neutral: 'bg-navy/[0.06] text-navy/65',
    blue: 'bg-blue-tint text-blue',
    sand: 'bg-sand-tint text-sand-text',
    ok: 'bg-ok-tint text-ok',
  };
  return <span className={`eyebrow inline-flex rounded-full px-2.5 py-1 ${tones[tone]}`}>{children}</span>;
}

/* ------------------------------ forms ------------------------------ */

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13.5px] font-medium text-navy/80">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-[13px] text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] text-navy/50">{hint}</p>
      ) : null}
    </div>
  );
}

/** A naira input that accepts "250,000", "250k" or "1.5m" and shows what it read. */
export function AmountInput({
  id,
  value,
  onChange,
  required,
  placeholder = 'e.g. 250,000',
  autoFocus,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const parsed = parseAmount(value);
  const invalid = value.trim() !== '' && parsed === null;
  return (
    <div>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-navy/45">₦</span>
        <input
          id={id}
          className="input num pl-8"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          aria-invalid={invalid}
          autoFocus={autoFocus}
        />
      </div>
      <p className={`num mt-1.5 text-[13px] ${invalid ? 'text-danger' : 'text-navy/50'}`}>
        {invalid ? 'Enter a whole naira amount, e.g. 250000 or 250k' : parsed !== null ? naira(parsed) : ' '}
      </p>
    </div>
  );
}

/* ------------------------------ dialogs ------------------------------ */

/** Native <dialog>: focus trapping, Esc and the backdrop come for free. */
export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-[26px] bg-paper p-0 text-navy shadow-2xl sm:m-auto sm:rounded-[26px] ${
        wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'
      }`}
    >
      {open && (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 pb-4 pt-5">
            <div>
              {eyebrow && <div className="eyebrow text-gold-deep">{eyebrow}</div>}
              <h2 id={titleId} className="display mt-1 text-[22px]">
                {title}
              </h2>
            </div>
            <button type="button" onClick={onClose} className="-mr-2 grid h-10 w-10 place-items-center rounded-full hover:bg-navy/5" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 pt-4" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

interface ConfirmOptions {
  title: string;
  body?: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
}

const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmContext);

/* ------------------------------ toasts ------------------------------ */

interface Toast {
  id: number;
  message: string;
  tone: 'ok' | 'error';
}
const ToastContext = createContext<(message: string, tone?: 'ok' | 'error') => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pending, setPending] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);

  const toast = useCallback((message: string, tone: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ ...o, resolve })), []);
  const settle = (v: boolean) => {
    pending?.resolve(v);
    setPending(null);
  };

  return (
    <ToastContext.Provider value={toast}>
      <ConfirmContext.Provider value={confirm}>
        {children}
        <Modal
          open={Boolean(pending)}
          onClose={() => settle(false)}
          title={pending?.title ?? ''}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => settle(false)}>
                Cancel
              </button>
              <button type="button" className={`btn ${pending?.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => settle(true)} autoFocus>
                {pending?.confirmLabel ?? 'Confirm'}
              </button>
            </>
          }
        >
          <div className="text-[15px] leading-relaxed text-navy/70">{pending?.body}</div>
        </Modal>
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rise pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full px-5 py-3 text-[14.5px] shadow-[0_12px_40px_rgba(11,22,34,0.3)] ${
                t.tone === 'ok' ? 'bg-navy text-paper' : 'bg-danger text-paper'
              }`}
            >
              {t.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 text-sand" /> : <AlertCircle className="h-4 w-4" />}
              {t.message}
            </div>
          ))}
        </div>
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  );
}

/* ------------------------------ misc ------------------------------ */

export function ProgressBar({ percent, tone = 'blue', className = '' }: { percent: number; tone?: 'blue' | 'gold'; className?: string }) {
  const width = percent > 0 ? Math.max(1.2, Math.min(100, percent)) : 0;
  return (
    <div
      className={`h-2 overflow-hidden rounded-full ${tone === 'gold' ? 'bg-white/10' : 'bg-navy/[0.08]'} ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={`h-full rounded-full transition-all duration-700 ${tone === 'gold' ? 'bg-gold' : 'bg-blue'}`} style={{ width: `${width}%` }} />
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
}) {
  return (
    <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
      <div className="inline-flex gap-1 rounded-full bg-navy/[0.05] p-1" role="tablist" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={value === o.value}
            onClick={() => onChange(o.value)}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[14px] transition ${
              value === o.value ? 'bg-paper text-navy shadow-sm' : 'text-navy/60 hover:text-navy'
            }`}
          >
            {o.label}
            {o.count !== undefined && <span className={`num text-[12.5px] ${value === o.value ? 'text-navy/50' : 'text-navy/40'}`}>{o.count}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check, Loader2, X } from 'lucide-react';
import { submitPledge } from './live';

const fmtNaira = (n: number) => '₦' + Math.round(n).toLocaleString('en-NG');

export interface PledgeItemChoice {
  materialId: string;
  qty: number;
  label: string;
  subtotal: number;
}

/**
 * "Pledge now, give later": name, contact and an amount (or the materials chosen above).
 * The pledge lands in the committee's /manage inbox; nothing is charged.
 */
export function PledgeForm({
  suggestedAmount,
  items,
  contacts,
  focusSignal = 0,
  onSubmitted,
  embedded = false,
}: {
  suggestedAmount: number;
  items: PledgeItemChoice[];
  contacts: { role: string; display: string; whatsapp: string }[];
  /** Bump to scroll the form into view and put the cursor in the name field. */
  focusSignal?: number;
  /** Called when the person closes the thank-you modal (e.g. to clear the chosen materials). */
  onSubmitted?: () => void;
  /** Inside the pledge panel: no card chrome or heading, the summary above shows the amount. */
  embedded?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const itemsTotal = items.reduce((s, i) => s + i.subtotal, 0);
  const useItems = itemsTotal > 0;
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState(String(suggestedAmount));
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ amount: number; firstName: string; fullName: string } | null>(null);
  const [touchedAmount, setTouchedAmount] = useState(false);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    if (!focusSignal) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    formRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    nameRef.current?.focus({ preventScroll: true });
  }, [focusSignal]);

  // The thank-you modal: native <dialog> gives focus trapping and Esc for free.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (done && !d.open) d.showModal();
    if (!done && d.open) d.close();
    document.body.style.overflow = done ? 'hidden' : '';
  }, [done]);

  const closeThanks = () => {
    setDone(null);
    onSubmitted?.();
  };

  // Follow the gift picker above until the person types their own amount.
  useEffect(() => {
    if (!touchedAmount) setAmount(String(suggestedAmount));
  }, [suggestedAmount, touchedAmount]);

  const parsed = embedded ? suggestedAmount : Number(amount.replace(/[₦,\s]/g, ''));
  const amountValid = Number.isInteger(parsed) && parsed >= 100;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phone.trim() && !email.trim()) return setError('Please add a phone number or an email so the committee can reach you.');
    if (!useItems && !amountValid) return setError('Enter the amount you would like to pledge (₦100 or more).');
    if (!consent) return setError('Please tick the box so the committee may contact you about your pledge.');
    setBusy(true);
    const result = await submitPledge({
      name,
      phone,
      email,
      ...(useItems ? { items: items.map((i) => ({ materialId: i.materialId, qty: i.qty })) } : { amount: parsed }),
      message,
      consent,
      website: honeypot,
    });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setDone({ amount: result.amount, firstName: name.trim().split(/\s+/)[0], fullName: name.trim() });
    // Fresh form for whoever pledges next on this device.
    setName('');
    setPhone('');
    setEmail('');
    setMessage('');
    setConsent(false);
    setTouchedAmount(false);
    setShowMessage(false);
  };

  const waText = done
    ? `Assalamu Alaikum, I just pledged ${fmtNaira(done.amount)} on the Egba Odeda Central Mosque website. My name is ${done.fullName}.`
    : '';

  const input =
    'w-full rounded-2xl bg-ink px-4 py-3.5 text-[15px] text-paper ring-1 ring-white/12 placeholder:text-paper/35 focus:outline-none focus:ring-2 focus:ring-sand';
  const label = 'eyebrow mb-2 block text-paper/55';

  return (
    <>
    <form
      ref={formRef}
      id="pledge-form"
      onSubmit={submit}
      className={
        embedded
          ? 'mt-6 scroll-mt-28 border-t border-line-dark pt-6'
          : 'mt-6 scroll-mt-28 rounded-[28px] bg-ink-2 p-6 ring-1 ring-white/10 sm:p-8'
      }
      noValidate
    >
      {!embedded && (
        <>
          <div className="eyebrow text-sand">Pledge now, give when you can</div>
          <p className="mt-3 max-w-lg text-[15px] font-light leading-relaxed text-paper/65">
            Tell the committee what you intend to give. Nothing is charged here. They'll follow up, and you transfer when ready.
          </p>
        </>
      )}

      <div className={`${embedded ? '' : 'mt-6 '}grid gap-4 sm:grid-cols-2`}>
        <div className="sm:col-span-2">
          <label htmlFor="pl-name" className={label}>
            Your name
          </label>
          <input id="pl-name" ref={nameRef} className={input} value={name} onChange={(e) => setName(e.target.value)} required maxLength={160} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="pl-phone" className={label}>
            Phone / WhatsApp
          </label>
          <input id="pl-phone" type="tel" className={`${input} num`} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="0803 000 0000" />
        </div>
        <div>
          <label htmlFor="pl-email" className={label}>
            Email <span className="normal-case tracking-normal text-paper/35">(optional with phone)</span>
          </label>
          <input id="pl-email" type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>

        {!embedded && (
        <div className="sm:col-span-2">
          {useItems ? (
            <div className="rounded-2xl bg-ink p-4 ring-1 ring-gold/40">
              <div className="flex items-baseline justify-between gap-3">
                <span className="eyebrow text-paper/55">Your material pledge</span>
                <span className="display num text-[24px]">{fmtNaira(itemsTotal)}</span>
              </div>
              <p className="mt-2 text-[13px] font-light text-paper/60">{items.map((i) => i.label).join(' · ')}</p>
            </div>
          ) : (
            <>
              <label htmlFor="pl-amount" className={label}>
                Amount (₦)
              </label>
              <input
                id="pl-amount"
                inputMode="numeric"
                className={`${input} num`}
                value={amount}
                onChange={(e) => {
                  setTouchedAmount(true);
                  setAmount(e.target.value);
                }}
                aria-invalid={!amountValid}
              />
              <p className="num mt-1.5 text-[13px] text-paper/45">{amountValid ? fmtNaira(parsed) : 'Whole naira, ₦100 or more'}</p>
            </>
          )}
        </div>
        )}

        {embedded && !showMessage ? (
          <button
            type="button"
            onClick={() => setShowMessage(true)}
            className="justify-self-start text-[14px] text-sand underline-offset-4 hover:underline sm:col-span-2"
          >
            + Add a message or dedication
          </button>
        ) : (
          <div className="sm:col-span-2">
            <label htmlFor="pl-message" className={label}>
              Message <span className="normal-case tracking-normal text-paper/35">(optional)</span>
            </label>
            <textarea
              id="pl-message"
              className={`${input} min-h-[88px]`}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1000}
              autoFocus={embedded}
              placeholder="When you plan to give, a dedication, or a question"
            />
          </div>
        )}

        {/* Honeypot: hidden from people and screen readers, tempting to bots. */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
          </label>
        </div>

        <label className="flex cursor-pointer items-start gap-3 text-[14px] font-light text-paper/70 sm:col-span-2">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#edb893]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          The building committee may contact me about this pledge. My details are used for nothing else.
        </label>
      </div>

      {error && (
        <p className="mt-5 rounded-2xl bg-[#3a1d17] px-4 py-3 text-[14px] text-[#f4c3b5]" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || (embedded && !useItems && !amountValid)}
        className={`pill mt-6 bg-gold px-6 py-3.5 text-[15px] text-ink hover:bg-sand disabled:opacity-50 ${embedded ? 'w-full justify-center' : ''}`}
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            Send my pledge{embedded && (useItems || amountValid) ? ` · ${fmtNaira(useItems ? itemsTotal : parsed)}` : ''}{' '}
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
      {embedded && (
        <p className="mt-3 text-center text-[13px] font-light text-paper/45">Nothing is charged here. The committee follows up and you transfer when ready.</p>
      )}
    </form>

    <dialog
      ref={dialogRef}
      aria-labelledby="pledge-thanks-title"
      aria-describedby="pledge-thanks-body"
      onCancel={(e) => {
        e.preventDefault();
        closeThanks();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) closeThanks();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[28px] bg-ink-2 p-0 text-paper shadow-[0_30px_80px_rgba(0,0,0,0.5)] ring-1 ring-sand/30 backdrop:bg-ink/80 backdrop:backdrop-blur-sm"
    >
      {done && (
        <div className="relative p-7 sm:p-8">
          <button
            type="button"
            onClick={closeThanks}
            className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full ring-1 ring-white/20 hover:bg-white/10"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="grid h-12 w-12 place-items-center rounded-full bg-sand text-ink">
            <Check className="h-6 w-6" />
          </div>
          <h3 id="pledge-thanks-title" className="display mt-5 text-[30px] leading-tight">
            Jazakallahu khairan, <em className="text-sand">{done.firstName}.</em>
          </h3>
          <div id="pledge-thanks-body" className="mt-3 space-y-3 text-[15px] font-light leading-relaxed text-paper/75">
            <p>
              Your pledge of <span className="num font-medium text-paper">{fmtNaira(done.amount)}</span> has been received.
            </p>
            <p className="rounded-2xl bg-ink p-4 text-paper/85 ring-1 ring-white/10">
              A member of the building committee will reach out to you shortly to arrange your gift.
            </p>
            <p className="text-[14px] text-paper/55">
              Ready sooner? Transfer to the Zenith Bank account on this page, then confirm on WhatsApp.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={closeThanks} className="pill bg-gold px-5 py-3 text-[14px] text-ink hover:bg-sand" autoFocus>
              Done
            </button>
            {contacts.slice(0, 1).map((c) => (
              <a
                key={c.whatsapp}
                href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent(waText)}`}
                target="_blank"
                rel="noreferrer"
                className="pill px-5 py-3 text-[14px] ring-1 ring-white/25 hover:bg-white/10"
              >
                Message the committee <ArrowUpRight className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
      )}
    </dialog>
    </>
  );
}

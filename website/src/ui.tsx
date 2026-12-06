import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';

/** Fades/slides children in the first time they enter the viewport. */
export function Reveal({
  children,
  delay = 0,
  as: Tag = 'div',
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  as?: ElementType;
  className?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${inView ? 'is-in' : ''} ${className}`}
      style={{ '--d': `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

/** Counts up to `value` once visible. */
export function Counter({
  value,
  format = (n: number) => Math.round(n).toLocaleString('en-NG'),
  duration = 1600,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      if (reduce) {
        setDisplay(value);
        return;
      }
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(value * eased);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className="num">
      {format(display)}
    </span>
  );
}

/** "01 / 08 · LABEL" section marker used across the page. */
export function SectionMark({
  index,
  total,
  label,
  tone = 'dark',
}: {
  index: number;
  total: number;
  label: string;
  tone?: 'dark' | 'light';
}) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <div
      className={`eyebrow flex items-center gap-2.5 ${
        tone === 'dark' ? 'text-paper/60' : 'text-navy/55'
      }`}
    >
      <span className="h-1.5 w-1.5 bg-gold" aria-hidden />
      <span className={tone === 'dark' ? 'text-sand' : 'text-gold-deep'}>
        {pad(index)} / {pad(total)}
      </span>
      <span>·</span>
      <span>{label}</span>
    </div>
  );
}

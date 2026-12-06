import { useEffect, useRef, useState } from 'react';

/* Logo mark geometry (assets/logo/logo-mark-primary.svg, viewBox 796×727). */
const BODY =
  'M560.551 0C560.472 3.12368 561.008 6.31531 562.236 9.40234C567.103 21.6367 580.967 27.6093 593.201 22.7432C596.974 21.2424 600.15 18.8847 602.598 15.9844C602.364 25.2406 596.718 33.9085 587.57 37.5469C586.029 38.1601 584.461 38.6008 582.889 38.8789V59.0479C590.953 60.0224 598.51 63.6684 604.313 69.4717C611.157 76.3151 615.002 85.5965 615.002 95.2744H609.641L605.758 282.108L705.501 362.39V220.66H696.743C696.743 213.009 699.783 205.671 705.193 200.261C709.781 195.674 715.754 192.792 722.129 192.021V176.005C716.071 174.8 710.728 170.648 708.275 164.481C705.615 157.792 707.053 150.488 711.393 145.346C711.33 147.815 711.755 150.337 712.726 152.777C716.573 162.449 727.532 167.171 737.204 163.324C740.187 162.138 742.698 160.274 744.633 157.98C744.449 165.298 739.986 172.152 732.754 175.028C731.535 175.513 730.296 175.861 729.053 176.081V192.021C735.428 192.792 741.403 195.673 745.99 200.261C751.4 205.671 754.439 213.009 754.439 220.66H746.372V390.123L796 428.074V726.331H0V506.409L537.154 313.248L525.477 290.866L547.858 282.108V95.2744H542.019C542.019 85.5964 545.864 76.3151 552.707 69.4717C558.51 63.6686 566.066 60.0225 574.131 59.0479V38.7822C566.468 37.2581 559.709 32.0042 556.606 24.2041C553.241 15.7429 555.062 6.5043 560.551 0ZM12.6514 539.494V707.355H607.705V351.198L12.6514 539.494ZM622.302 707.355H784.323V440.237L622.302 351.198V707.355Z';
const PORTAL_OUTER =
  'M648.787 469.195C648.787 469.195 682.153 452.814 705.352 453.21C728.551 453.607 758.145 469.195 758.145 469.195V707.671H648.787V469.195Z';
const PORTAL_INNER =
  'M666.663 510.584C666.663 510.584 689.441 497.045 705.279 497.373C721.117 497.701 741.321 510.584 741.321 510.584V707.671H666.663V510.584Z';
const ARCHES = [
  'M49.5283 572.418C49.5283 572.418 68.1362 555.352 83.5363 551.718C98.9364 548.084 126.289 555.768 126.289 555.768V707.419H49.5283V572.418Z',
  'M163.092 538.894C163.092 538.894 181.7 517.59 197.1 513.054C212.5 508.518 239.853 518.11 239.853 518.11V707.419H163.092V538.894Z',
  'M275.604 505.371C275.604 505.371 294.212 479.828 309.612 474.39C325.013 468.952 352.365 480.452 352.365 480.452V707.418H275.604V505.371Z',
  'M387.983 468.658C387.983 468.658 406.591 438.419 421.991 431.981C437.391 425.543 464.744 439.157 464.744 439.157V707.853H387.983V468.658Z',
  'M501.574 433.14C501.574 433.14 520.182 398.434 535.582 391.045C550.982 383.656 578.335 399.281 578.335 399.281V707.671H501.574V433.14Z',
];

/**
 * Footer sign-off: the logo mark drawn as a thin outline that fills with the
 * brand colours from the ground up as the visitor scrolls to the very bottom.
 */
export function FooterMark() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setP(1);
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const vh = window.innerHeight;
      const rect = el.getBoundingClientRect();
      const topAbs = rect.top + window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - vh;
      // starts once the mark's top is ~35% into the viewport, full at the page bottom
      const start = Math.min(topAbs - vh * 0.65, maxScroll - 1);
      const t = (window.scrollY - start) / Math.max(1, maxScroll - start);
      setP(Math.min(1, Math.max(0, t)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // fill level in mark units: 727 = empty (ground), -5 = full (above the crescent)
  const eased = 1 - Math.pow(1 - p, 2);
  const level = 727 - eased * 732;
  const full = p >= 0.999;

  return (
    <div ref={ref} className="mx-auto w-full max-w-[min(760px,86vw)]" aria-hidden>
      <svg viewBox="-4 -4 804 735" className="block h-auto w-full overflow-visible">
        <defs>
          <clipPath id="footer-mark-fill">
            <rect x={-10} y={level} width={820} height={760} />
          </clipPath>
          {/* the coloured areas of the mark, so the waterline only shows inside them */}
          <clipPath id="footer-mark-shape">
            <path d={BODY} clipRule="evenodd" />
            {ARCHES.map((d) => (
              <path key={d} d={d} />
            ))}
            <path d={PORTAL_OUTER} />
          </clipPath>
        </defs>

        {/* outline */}
        <g
          fill="none"
          stroke="rgb(250 249 245 / 0.28)"
          strokeWidth={1.25}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        >
          <path d={BODY} vectorEffect="non-scaling-stroke" />
          {ARCHES.map((d) => (
            <path key={d} d={d} vectorEffect="non-scaling-stroke" />
          ))}
          <path d={PORTAL_OUTER} vectorEffect="non-scaling-stroke" />
          <path d={PORTAL_INNER} vectorEffect="non-scaling-stroke" />
        </g>

        {/* colour, rising with the scroll */}
        <g clipPath="url(#footer-mark-fill)">
          <path d={BODY} fill="#3A7BB9" fillRule="evenodd" />
          {ARCHES.map((d) => (
            <path key={d} d={d} fill="#EDB893" />
          ))}
          <path d={PORTAL_OUTER} fill="#EDB893" />
          <path d={PORTAL_INNER} fill="#FAF9F5" />
        </g>

        {/* waterline at the fill edge */}
        {!full && p > 0 && (
          <line
            x1={0}
            x2={796}
            y1={level}
            y2={level}
            stroke="#EDB893"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            opacity={0.9}
            clipPath="url(#footer-mark-shape)"
          />
        )}
      </svg>
    </div>
  );
}

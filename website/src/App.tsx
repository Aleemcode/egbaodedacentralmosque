import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Minus,
  Phone,
  Play,
  Plus,
  X,
} from 'lucide-react';
import campaignData from './data/campaign-data.json';
import { Counter, Reveal, SectionMark } from './ui';
import { FooterMark } from './FooterMark';
import { useLiveImages, useLiveSummary } from './live';
import { PledgeForm } from './PledgeForm';

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

interface GalleryItem {
  id: string;
  title: string;
  category: 'exterior' | 'interior' | 'progress' | 'community';
  image: string;
  caption: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'hero-34',
    title: 'The Central Mosque',
    category: 'exterior',
    image: '/renders/04-main-mosque-hero-perspective.webp',
    caption: 'Twin golden-domed minarets over two storeys of arched colonnades.',
  },
  {
    id: 'front-elev',
    title: 'The front courtyard',
    category: 'exterior',
    image: '/renders/01-main-mosque-front.webp',
    caption: 'Interlocked courtyard, parking and the double-level gallery.',
  },
  {
    id: 'interior-threshold',
    title: 'Through the entrance',
    category: 'interior',
    image: '/renders/06-interior-entrance-threshold.webp',
    caption: 'Eye-level view through the arched doors into the prayer hall.',
  },
  {
    id: 'interior-hall',
    title: 'The prayer hall & mihrab',
    category: 'interior',
    image: '/renders/07-interior-main-prayer-hall.webp',
    caption: 'Sculpted ceiling, mezzanine balustrades and prayer carpets.',
  },
  {
    id: 'washing-centre',
    title: 'Spiritual Washing Centre',
    category: 'exterior',
    image: '/renders/02-washing-centre-courtyard.webp',
    caption: 'Dignified Janazah preparation, with an Ayat al-Kursi frieze.',
  },
  {
    id: 'waqf-shops',
    title: 'Five Waqf shops',
    category: 'exterior',
    image: '/renders/03-commercial-shops-waqf.webp',
    caption: 'Road-facing units whose rent maintains the mosque for good.',
  },
  {
    id: 'aerial-master',
    title: 'The site from above',
    category: 'exterior',
    image: '/renders/05-aerial-site-masterplan.webp',
    caption: 'Ribbed dome, gated parking, annex and the shop block.',
  },
];

interface MapHotspot {
  id: string;
  n: string;
  label: string;
  x: string;
  y: string;
  title: string;
  summary: string;
  image: string;
  highlights: string[];
}

const SITE_HOTSPOTS: MapHotspot[] = [
  {
    id: 'mosque',
    n: '01',
    label: 'Central Mosque',
    x: '52%',
    y: '23%',
    title: 'Two-storey Central Mosque',
    summary:
      'A ribbed golden dome and twin minarets over ground and mezzanine prayer halls, tall lattice windows and coffered ceilings.',
    image: '/renders/07-interior-main-prayer-hall.webp',
    highlights: ['Two-storey prayer gallery', 'Twin golden-domed minarets', '90m steel mezzanine balustrades'],
  },
  {
    id: 'washing',
    n: '02',
    label: 'Washing Centre & Hall',
    x: '84%',
    y: '31%',
    title: 'Washing Centre & Multipurpose Hall',
    summary:
      'A quiet, purpose-built washing centre beside a hall for lectures, Nikah, Ramadan Tafsir and community events.',
    image: '/renders/02-washing-centre-courtyard.webp',
    highlights: ['Private, dignified Janazah care', 'Multipurpose community hall', 'Direct courtyard access'],
  },
  {
    id: 'shops',
    n: '03',
    label: '5 Waqf Shops',
    x: '40%',
    y: '68%',
    title: 'Five commercial Waqf units',
    summary:
      'Five lock-up shops held as a permanent Waqf. Their rent pays for utilities, cleaning and upkeep long after the builders leave.',
    image: '/renders/03-commercial-shops-waqf.webp',
    highlights: ['5 roll-up shuttered units', 'Ongoing maintenance income', 'Road-facing access'],
  },
  {
    id: 'courtyard',
    n: '04',
    label: 'Courtyard & Water',
    x: '65%',
    y: '55%',
    title: 'Courtyard, parking & water',
    summary:
      '663 m² of interlocking paving, marked parking, solar lighting, a 120m borehole and a 30,000L overhead water tower.',
    image: '/renders/01-main-mosque-front.webp',
    highlights: ['663 m² interlocked courtyard', '120m borehole + 2HP pump', '30,000L elevated tower'],
  },
];

const GIFT_PRESETS = [5000, 25000, 100000, 500000];

const CATEGORY_LABELS: Record<string, string> = {
  exterior: 'Exterior render',
  interior: 'Interior concept',
  progress: 'Construction progress',
  community: 'Community',
};

const fmtNaira = (amount: number) => '₦' + Math.round(amount).toLocaleString('en-NG');
const fmtShort = (amount: number) => {
  if (amount >= 1_000_000) return '₦' + (amount / 1_000_000).toLocaleString('en-NG', { maximumFractionDigits: 1 }) + 'M';
  if (amount >= 1_000) return '₦' + (amount / 1_000).toLocaleString('en-NG', { maximumFractionDigits: 0 }) + 'k';
  return '₦' + amount;
};
const pad2 = (n: number) => String(n).padStart(2, '0');

const TOTAL_SECTIONS = 7;

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

export default function App() {
  /* Figures: bundled campaign-data.json first, then the live API (admin-managed) once it answers. */
  const live = useLiveSummary();
  const target = live?.target ?? campaignData.campaignTarget;
  const received = live?.totalRaised ?? campaignData.amountReceived;
  const shortfall = live?.outstanding ?? Math.max(0, target - received);
  const lastUpdated = live?.lastUpdated ?? campaignData.lastUpdated;

  /* Gallery: the admin's published images, or the built-in renders. */
  const liveImages = useLiveImages();
  const gallery: GalleryItem[] = useMemo(
    () =>
      liveImages
        ? liveImages.map((g) => ({
            id: g.id,
            title: g.title,
            category: g.category as GalleryItem['category'],
            image: g.src,
            caption: g.caption ?? '',
          }))
        : GALLERY_ITEMS,
    [liveImages]
  );
  const pct = Math.min(100, Math.max(0, (received / target) * 100));
  const barWidth = received > 0 ? Math.max(1.5, pct) : 0;

  const ngnAccount = campaignData.bankAccounts.find((b) => b.currency === 'NGN')!;
  const usdAccount = campaignData.bankAccounts.find((b) => b.currency === 'USD')!;

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [gift, setGift] = useState<number>(25000);
  const [activeFacility, setActiveFacility] = useState(0);
  const [tourTab, setTourTab] = useState<'map' | 'renders' | 'video'>('map');
  const [activeHotspot, setActiveHotspot] = useState<MapHotspot>(SITE_HOTSPOTS[0]);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [hasTourVideo, setHasTourVideo] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [activeStage, setActiveStage] = useState(
    Math.max(0, campaignData.constructionMilestones.findIndex((m) => m.status === 'in_progress'))
  );
  const [donateTab, setDonateTab] = useState<'ngn' | 'usd' | 'pledge' | 'confirm'>('ngn');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [donateInView, setDonateInView] = useState(false);
  /** Bumped to make the pledge form scroll into view and focus its first field. */
  const [pledgeFocus, setPledgeFocus] = useState(0);
  const openPledgeForm = (e?: { preventDefault: () => void }) => {
    e?.preventDefault();
    setDonateTab('pledge');
    setPledgeFocus((n) => n + 1);
  };
  const stripRef = useRef<HTMLDivElement | null>(null);

  /* Nav background on scroll */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Lock scroll under overlays */
  useEffect(() => {
    document.body.style.overflow = menuOpen || lightbox !== null ? 'hidden' : '';
  }, [menuOpen, lightbox]);

  /* Keyboard for lightbox */
  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') setLightbox((i) => (i === null ? i : (i + 1) % gallery.length));
      if (e.key === 'ArrowLeft')
        setLightbox((i) => (i === null ? i : (i - 1 + gallery.length) % gallery.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, gallery.length]);

  /* Detect the rendered tour video */
  useEffect(() => {
    fetch('/media/virtual-tour.mp4', { method: 'HEAD' })
      .then((res) => {
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && !ct.includes('text/html')) setHasTourVideo(true);
      })
      .catch(() => setHasTourVideo(false));
  }, []);

  /* Hide the floating pledge bar while the donate section is on screen */
  useEffect(() => {
    const el = document.getElementById('donate');
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setDonateInView(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const selectedItems = useMemo(
    () =>
      campaignData.sponsorMaterials
        .map((m) => ({ material: m, qty: quantities[m.id] || 0, subtotal: (quantities[m.id] || 0) * m.unitRate }))
        .filter((x) => x.qty > 0),
    [quantities]
  );
  const pledgeTotal = useMemo(() => selectedItems.reduce((s, x) => s + x.subtotal, 0), [selectedItems]);

  const whatsAppText = useMemo(() => {
    if (selectedItems.length > 0) {
      const breakdown = selectedItems
        .map(
          (x) =>
            `• ${x.qty} ${x.qty === 1 ? x.material.unit : x.material.unitPlural} of ${x.material.name} (${fmtNaira(x.subtotal)})`
        )
        .join('\n');
      return `Assalamu Alaikum, I am sponsoring materials for the Egba Odeda Central Mosque Project:\n${breakdown}\nTotal Pledge: ${fmtNaira(pledgeTotal)}\nPlease confirm receipt.`;
    }
    return `Assalamu Alaikum, I have contributed ${fmtNaira(gift)} toward the ₦500M Egba Odeda Central Mosque Project. Please confirm receipt.`;
  }, [selectedItems, pledgeTotal, gift]);

  const copyText = async (value: string, id: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    } catch {
      /* clipboard blocked: ignore */
    }
  };

  const adjustMaterial = (id: string, delta: number) =>
    setQuantities((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] || 0) + delta) }));
  const setMaterialQty = (id: string, qty: number) =>
    setQuantities((prev) => ({ ...prev, [id]: prev[id] === qty ? 0 : Math.max(0, qty) }));

  const scrollStrip = (dir: 1 | -1) => {
    const el = stripRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(560, el.clientWidth * 0.8), behavior: 'smooth' });
  };

  const navLinks = [
    { href: '#complex', label: 'The Complex' },
    { href: '#tour', label: 'Virtual Tour' },
    { href: '#materials', label: 'Sponsor' },
    { href: '#stages', label: 'Stages' },
    { href: '#visit', label: 'Visit' },
  ];

  const shareWhatsAppUrl = `https://wa.me/?text=${encodeURIComponent(
    `Build a House of Allah! Support the ₦500M Egba Odeda Central Mosque Complex (Orile Emere, Odeda LGA, Ogun State).\nZenith Bank PLC (EGBA ODEDA CENTRAL MOSQUE PROJECT): 1312913910 (NGN) | 5076230045 (USD)\nSponsor from ₦1,000 & explore 3D renders: ${campaignData.websiteUrl}`
  )}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    'Orile Emere Abeokuta Ibadan Road Odeda Ogun State Nigeria'
  )}`;

  const facilities = campaignData.facilities;
  const stages = campaignData.constructionMilestones;
  const stage = stages[activeStage];

  return (
    <div className="min-h-screen bg-ink text-paper">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-sand focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>

      {/* ============================ NAV ============================ */}
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
        <div
          className={`mx-auto flex max-w-[1360px] items-center justify-between rounded-full px-3 py-2 transition-all duration-500 sm:px-4 ${
            scrolled ? 'bg-ink/75 shadow-[0_8px_30px_rgba(0,0,0,0.25)] ring-1 ring-white/10 backdrop-blur-xl' : ''
          }`}
        >
          <a href="#" className="flex items-center gap-2 pl-1" aria-label="Egba Odeda Central Mosque, home">
            <img src="/logo/logo-horizontal-inverse.svg" alt="Egba Odeda Central Mosque" className="h-9 w-auto sm:h-10" />
          </a>

          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-full px-4 py-2 text-[14px] text-paper/80 transition hover:bg-white/10 hover:text-paper"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a href="#donate" className="pill bg-paper px-5 py-2.5 text-[14px] text-ink hover:bg-sand">
              Donate <ArrowRight className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-white/30 transition hover:bg-white/10 lg:hidden"
              aria-label="Open menu"
            >
              <span className="flex flex-col gap-[5px]">
                <span className="block h-px w-4 bg-paper" />
                <span className="block h-px w-4 bg-paper" />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-[55] flex flex-col bg-ink px-6 pb-8 pt-5" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="flex items-center justify-between">
            <img src="/logo/logo-horizontal-inverse.svg" alt="" className="h-9 w-auto" />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-white/30"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="mt-14 flex flex-col">
            {[...navLinks, { href: '#donate', label: 'Donate' }].map((l, i) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="flex items-baseline gap-4 border-b border-line-dark py-4"
              >
                <span className="eyebrow text-sand">{pad2(i + 1)}</span>
                <span className="display text-4xl">{l.label}</span>
              </a>
            ))}
          </nav>
          <div className="mt-auto eyebrow text-paper/50">
            {campaignData.contacts[0].display} · {campaignData.websiteDomain}
          </div>
        </div>
      )}

      <main id="main">
        {/* ============================ HERO ============================ */}
        <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <img
              src="/renders/04-main-mosque-hero-perspective.webp"
              alt=""
              className="hero-img h-full w-full object-cover object-[70%_35%]"
            />
            <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(11,22,34,0.94)_0%,rgba(11,22,34,0.78)_42%,rgba(11,22,34,0.35)_75%,rgba(11,22,34,0.55)_100%)]" />
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink via-ink/60 to-transparent" />
          </div>

          <div className="mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 items-center gap-10 px-5 pb-10 pt-32 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:pt-36">
            <div className="lg:col-span-7">
              <Reveal>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="eyebrow rounded-full bg-gold px-3 py-1.5 text-ink">Sadaqah Jariyah appeal</span>
                  <span className="eyebrow text-paper/70">Orile Emere · Odeda LGA · Ogun State</span>
                </div>
              </Reveal>
              <Reveal delay={120}>
                <h1 className="display mt-7 text-[clamp(3.2rem,8.2vw,7.4rem)]">
                  Build a house
                  <br />
                  <em className="text-sand">for Allah.</em>
                </h1>
              </Reveal>
              <Reveal delay={220}>
                <p className="mt-7 max-w-xl text-[17px] font-light leading-relaxed text-paper/80 sm:text-lg">
                  A Central Mosque, a Multipurpose Hall, a Spiritual Washing Centre and five Waqf shops whose rent keeps
                  it all running. Along the Abeokuta–Ibadan Road, built by the people who will pray in it.
                </p>
              </Reveal>
              <Reveal delay={320}>
                <div className="mt-9 flex flex-wrap items-center gap-3">
                  <a href="#donate" className="pill bg-gold px-6 py-3.5 text-[15px] text-ink hover:bg-sand">
                    Give now <ArrowRight className="h-4 w-4" />
                  </a>
                  <a
                    href="#materials"
                    className="pill px-6 py-3.5 text-[15px] text-paper ring-1 ring-white/30 hover:bg-white/10"
                  >
                    Sponsor a block from ₦1,000
                  </a>
                </div>
              </Reveal>
            </div>

            {/* Gift card */}
            <Reveal delay={360} className="lg:col-span-5 lg:justify-self-end">
              <div className="w-full max-w-[440px] rounded-[28px] bg-ink/70 p-5 ring-1 ring-white/12 backdrop-blur-xl sm:p-6">
                <div className="flex items-center justify-between">
                  <span className="eyebrow text-paper/60">Choose your gift</span>
                  <span className="eyebrow text-sand">NGN</span>
                </div>
                <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-full bg-white/[0.06] p-1.5" role="radiogroup" aria-label="Gift amount">
                  {GIFT_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      role="radio"
                      aria-checked={gift === amt}
                      onClick={() => setGift(amt)}
                      className={`num rounded-full py-2.5 text-[14px] transition ${
                        gift === amt ? 'bg-paper text-ink' : 'text-paper/80 hover:bg-white/10'
                      }`}
                    >
                      {fmtShort(amt)}
                    </button>
                  ))}
                </div>
                <p className="display mt-5 text-[28px] leading-tight">
                  {fmtNaira(gift)} <em className="text-sand">lays {(gift / 1000).toLocaleString('en-NG')} blocks</em>{' '}
                  in the mosque walls.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <a href="#donate" className="pill bg-gold px-5 py-3 text-[14px] text-ink hover:bg-sand">
                    Give {fmtShort(gift)} <ArrowRight className="h-4 w-4" />
                  </a>
                  <a href="#stages" className="pill px-5 py-3 text-[14px] ring-1 ring-white/25 hover:bg-white/10">
                    See where it goes
                  </a>
                </div>

                <div className="mt-6 border-t border-line-dark pt-5">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <div className="eyebrow text-paper/55">Raised so far</div>
                      <div className="display num mt-1 text-[34px]">{fmtNaira(received)}</div>
                    </div>
                    <div className="text-right">
                      <div className="eyebrow text-paper/55">of {fmtShort(target)}</div>
                      <div className="eyebrow num mt-1 text-sand">{pct.toFixed(1)}%</div>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gold transition-all duration-1000" style={{ width: `${barWidth}%` }} />
                  </div>
                  <div className="mt-3 flex justify-between gap-3">
                    <span className="eyebrow num text-paper/55">Still needed · {fmtNaira(shortfall)}</span>
                    <span className="eyebrow text-paper/40">Updated {lastUpdated}</span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Bottom strip */}
          <div className="mx-auto w-full max-w-[1360px] px-5 pb-7 sm:px-8">
            <div className="flex flex-col justify-between gap-3 border-t border-line-dark pt-5 md:flex-row md:items-center">
              <p className="max-w-2xl text-[15px] font-light text-paper/75">
                “{campaignData.hadithQuote}”
                <span className="eyebrow mt-1.5 block text-sand">— {campaignData.hadithSource}</span>
              </p>
              <span className="eyebrow text-paper/50">Zenith Bank · {ngnAccount.accountNumber}</span>
            </div>
          </div>
        </section>

        {/* ============================ 01 · INTRO / STATS ============================ */}
        <section id="complex" className="bg-cream text-navy">
          <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:py-36">
            <Reveal>
              <SectionMark index={1} total={TOTAL_SECTIONS} label="Why this mosque" tone="light" />
            </Reveal>
            <Reveal delay={100}>
              <p className="display mt-10 max-w-[1100px] text-[clamp(2.1rem,4.6vw,4.4rem)] leading-[1.06]">
                Egba Odeda Central Mosque is one complex with{' '}
                <span className="inline-block h-[0.78em] w-[1.7em] translate-y-[0.08em] overflow-hidden rounded-full align-baseline">
                  <img src="/renders/07-interior-main-prayer-hall.webp" alt="" className="h-full w-full object-cover" />
                </span>{' '}
                a place to pray, a hall to gather, a{' '}
                <span className="inline-block h-[0.78em] w-[1.7em] translate-y-[0.08em] overflow-hidden rounded-full align-baseline">
                  <img src="/renders/02-washing-centre-courtyard.webp" alt="" className="h-full w-full object-cover" />
                </span>{' '}
                dignified farewell, and{' '}
                <em className="text-gold-deep">five shops that keep the lights on</em> for generations.
              </p>
            </Reveal>

            <div className="mt-20 grid grid-cols-2 gap-x-6 gap-y-12 border-t border-line-light pt-10 md:grid-cols-4">
              {[
                { v: target / 1_000_000, f: (n: number) => '₦' + Math.round(n) + 'M', l: 'Campaign target' },
                { v: 4, f: (n: number) => String(Math.round(n)), l: 'Buildings, one site' },
                { v: 5, f: (n: number) => String(Math.round(n)), l: 'Waqf shops for upkeep' },
                { v: 1000, f: (n: number) => '₦' + Math.round(n).toLocaleString('en-NG'), l: 'Smallest way to give' },
              ].map((s, i) => (
                <Reveal key={s.l} delay={i * 90}>
                  <div className="display text-[clamp(3rem,6vw,5.5rem)] leading-none">
                    <Counter value={s.v} format={s.f} />
                  </div>
                  <div className="eyebrow mt-4 text-navy/60">{s.l}</div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ============================ 02 · FACILITIES ============================ */}
        <section className="bg-ink">
          <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:py-32">
            <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div>
                <Reveal>
                  <SectionMark index={2} total={TOTAL_SECTIONS} label="The complex" />
                </Reveal>
                <Reveal delay={100}>
                  <h2 className="display mt-7 text-[clamp(2.8rem,6vw,5.6rem)]">
                    Four buildings,
                    <br />
                    <em className="text-sand">one purpose.</em>
                  </h2>
                </Reveal>
              </div>
              <Reveal delay={200}>
                <p className="max-w-sm text-[16px] font-light leading-relaxed text-paper/65">
                  Worship, community, care for the departed, and an endowment that pays for itself. Choose one to see
                  it.
                </p>
              </Reveal>
            </div>

            <div className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
              <ol className="lg:col-span-6">
                {facilities.map((f, i) => {
                  const active = i === activeFacility;
                  return (
                    <li key={f.id} className={`border-t ${active ? 'border-gold' : 'border-line-dark'} transition-colors`}>
                      <button
                        type="button"
                        onClick={() => setActiveFacility(i)}
                        onMouseEnter={() => setActiveFacility(i)}
                        className="group grid w-full grid-cols-[3rem_1fr_auto] items-baseline gap-2 py-7 text-left"
                        aria-expanded={active}
                      >
                        <span className={`eyebrow ${active ? 'text-sand' : 'text-paper/45'}`}>{pad2(i + 1)}</span>
                        <span
                          className={`display text-[clamp(1.8rem,3vw,2.6rem)] transition-colors ${
                            active ? 'text-paper' : 'text-paper/55 group-hover:text-paper/85'
                          }`}
                        >
                          {f.title}
                        </span>
                        <span className="eyebrow hidden text-paper/45 sm:inline">{f.tag}</span>
                      </button>
                      <div
                        className={`grid transition-all duration-500 ${
                          active ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <p className="max-w-lg pb-7 pl-12 text-[15px] font-light leading-relaxed text-paper/70">
                            {f.description}
                          </p>
                          <img
                            src={f.image}
                            alt={f.title}
                            className="mb-7 aspect-[4/3] w-full rounded-2xl object-cover lg:hidden"
                            loading="lazy"
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="relative hidden lg:col-span-6 lg:block">
                <div className="sticky top-28 aspect-[4/5] overflow-hidden rounded-[28px] bg-ink-2">
                  {facilities.map((f, i) => (
                    <img
                      key={f.id}
                      src={f.image}
                      alt={i === activeFacility ? f.title : ''}
                      className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${
                        i === activeFacility ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
                      }`}
                      loading="lazy"
                    />
                  ))}
                  <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink/85 to-transparent" />
                  <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full bg-ink/70 px-3.5 py-2 backdrop-blur">
                    <span className="h-1.5 w-1.5 bg-gold" />
                    <span className="eyebrow text-paper/85">
                      {pad2(activeFacility + 1)} / {pad2(facilities.length)} · {facilities[activeFacility].tag}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ 03 · VIRTUAL TOUR ============================ */}
        <section id="tour" className="bg-cream text-navy">
          <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:py-32">
            <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div>
                <Reveal>
                  <SectionMark index={3} total={TOTAL_SECTIONS} label="Virtual tour" tone="light" />
                </Reveal>
                <Reveal delay={100}>
                  <h2 className="display mt-7 text-[clamp(2.8rem,6vw,5.6rem)]">
                    Walk the site
                    <br />
                    <em className="text-gold-deep">before it stands.</em>
                  </h2>
                </Reveal>
              </div>
              <Reveal delay={200}>
                <div className="flex rounded-full bg-navy/[0.06] p-1.5" role="tablist" aria-label="Tour view">
                  {(
                    [
                      ['map', 'Site map'],
                      ['renders', 'Renders'],
                      ['video', 'Walkthrough'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={tourTab === id}
                      onClick={() => setTourTab(id)}
                      className={`rounded-full px-4 py-2.5 text-[14px] transition sm:px-5 ${
                        tourTab === id ? 'bg-navy text-paper' : 'text-navy/70 hover:text-navy'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </Reveal>
            </div>

            {tourTab === 'map' && (
              <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="relative overflow-hidden rounded-[28px] bg-navy lg:col-span-7">
                  <img
                    src="/renders/05-aerial-site-masterplan.webp"
                    alt="Aerial masterplan of the complex"
                    className="aspect-square w-full object-cover sm:aspect-[5/4]"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-navy/15" />
                  {SITE_HOTSPOTS.map((s) => {
                    const active = s.id === activeHotspot.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveHotspot(s)}
                        style={{ left: s.x, top: s.y }}
                        aria-pressed={active}
                        aria-label={s.label}
                        className="group absolute -translate-x-1/2 -translate-y-1/2"
                      >
                        <span
                          className={`absolute inset-0 rounded-full ${active ? 'animate-ping bg-gold/50' : ''}`}
                          aria-hidden
                        />
                        <span
                          className={`relative flex items-center gap-2 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12px] shadow-lg transition ${
                            active ? 'bg-gold text-ink' : 'bg-ink/85 text-paper hover:bg-ink'
                          }`}
                        >
                          <span className="eyebrow !text-[10px]">{s.n}</span>
                          <span className="hidden sm:inline">{s.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col lg:col-span-5">
                  <div className="eyebrow text-gold-deep">
                    Stop {activeHotspot.n} / {pad2(SITE_HOTSPOTS.length)}
                  </div>
                  <h3 className="display mt-4 text-[clamp(2rem,3.4vw,3rem)]">{activeHotspot.title}</h3>
                  <p className="mt-4 text-[16px] font-light leading-relaxed text-navy/70">{activeHotspot.summary}</p>
                  <img
                    src={activeHotspot.image}
                    alt=""
                    className="mt-7 aspect-[16/9] w-full rounded-2xl object-cover"
                    loading="lazy"
                  />
                  <ul className="mt-6 divide-y divide-line-light border-y border-line-light">
                    {activeHotspot.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-3 py-3 text-[15px]">
                        <span className="h-1.5 w-1.5 bg-gold" /> {h}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 flex gap-2">
                    {SITE_HOTSPOTS.map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveHotspot(s)}
                        className={`h-1 flex-1 rounded-full transition ${
                          s.id === activeHotspot.id ? 'bg-navy' : 'bg-navy/15 hover:bg-navy/30'
                        }`}
                        aria-label={`Stop ${i + 1}: ${s.label}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tourTab === 'renders' && (
              <div className="mt-14">
                <div className="mb-5 flex items-center justify-between">
                  <span className="eyebrow text-navy/55">
                    {gallery.length} views · drag or scroll the photographs
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => scrollStrip(-1)}
                      className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-navy/20 hover:bg-navy hover:text-paper"
                      aria-label="Previous photographs"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollStrip(1)}
                      className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-navy/20 hover:bg-navy hover:text-paper"
                      aria-label="Next photographs"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
                <div
                  ref={stripRef}
                  className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8"
                >
                  {gallery.map((g, i) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setLightbox(i)}
                      className="group relative w-[78vw] shrink-0 snap-start overflow-hidden rounded-[24px] text-left sm:w-[46vw] lg:w-[30vw]"
                    >
                      <img
                        src={g.image}
                        alt={g.title}
                        className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
                      <span className="eyebrow absolute left-4 top-4 rounded-full bg-ink/70 px-3 py-1.5 text-paper/85 backdrop-blur">
                        {CATEGORY_LABELS[g.category] ?? 'Exterior render'}
                      </span>
                      <div className="absolute inset-x-0 bottom-0 p-5 text-paper">
                        <div className="eyebrow text-sand">{pad2(i + 1)}</div>
                        <div className="display mt-2 text-[26px]">{g.title}</div>
                        <p className="mt-1.5 text-[13px] font-light text-paper/70">{g.caption}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tourTab === 'video' && (
              <div className="mt-14 overflow-hidden rounded-[28px] bg-navy text-paper">
                {hasTourVideo ? (
                  <>
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      className="aspect-video w-full bg-black"
                      poster="/renders/06-interior-entrance-threshold.webp"
                    >
                      <source src="/media/virtual-tour.mp4" type="video/mp4" />
                    </video>
                    <div className="flex flex-col items-start justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center">
                      <div>
                        <div className="eyebrow text-sand">48-second architectural tour</div>
                        <p className="mt-1 text-[14px] font-light text-paper/70">
                          Exterior, a walk into the prayer hall, and the project accounts.
                        </p>
                      </div>
                      <a
                        href="/media/virtual-tour.mp4"
                        download="Egba-Odeda-Central-Mosque-Virtual-Tour.mp4"
                        className="pill bg-paper px-5 py-3 text-[14px] text-ink hover:bg-sand"
                      >
                        <Download className="h-4 w-4" /> Download to share
                      </a>
                    </div>
                  </>
                ) : (
                  <div className="relative">
                    <img
                      src="/renders/06-interior-entrance-threshold.webp"
                      alt="Entrance threshold of the prayer hall"
                      className="aspect-video w-full object-cover opacity-70"
                    />
                    <div className="absolute inset-0 grid place-items-center">
                      <button
                        type="button"
                        onClick={() => setTourTab('renders')}
                        className="pill bg-paper px-6 py-3.5 text-ink hover:bg-sand"
                      >
                        <Play className="h-4 w-4" /> Browse the renders
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ============================ 04 · SPONSOR MATERIALS ============================ */}
        <section id="materials" className="bg-ink">
          <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:py-32">
            <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div>
                <Reveal>
                  <SectionMark index={4} total={TOTAL_SECTIONS} label="Sponsor a material" />
                </Reveal>
                <Reveal delay={100}>
                  <h2 className="display mt-7 text-[clamp(2.8rem,6vw,5.6rem)]">
                    Put your name
                    <br />
                    <em className="text-sand">in the walls.</em>
                  </h2>
                </Reveal>
              </div>
              <Reveal delay={200}>
                <p className="max-w-sm text-[16px] font-light leading-relaxed text-paper/65">
                  Choose the blocks, cement, tiles, doors or water you want to pay for. The total adds up as you go and
                  fills in your WhatsApp confirmation.
                </p>
              </Reveal>
            </div>

            <ul className="mt-16 border-b border-line-dark">
              {campaignData.sponsorMaterials.map((m, i) => {
                const qty = quantities[m.id] || 0;
                const active = qty > 0;
                return (
                  <li
                    key={m.id}
                    className={`grid grid-cols-1 gap-5 border-t py-7 transition-colors lg:grid-cols-12 lg:items-center lg:gap-6 ${
                      active ? 'border-gold' : 'border-line-dark'
                    }`}
                  >
                    <div className="flex items-baseline gap-4 lg:col-span-5">
                      <span className={`eyebrow w-8 shrink-0 ${active ? 'text-sand' : 'text-paper/40'}`}>{pad2(i + 1)}</span>
                      <div className="min-w-0">
                        <div className="eyebrow text-paper/45">{m.category}</div>
                        <h3 className="display mt-2 text-[clamp(1.5rem,2.4vw,2.1rem)] leading-tight">{m.name}</h3>
                        <p className="mt-1.5 text-[14px] font-light text-paper/55">{m.description}</p>
                      </div>
                    </div>

                    <div className="pl-12 lg:col-span-2 lg:pl-0">
                      <div className="display num text-[24px]">{fmtNaira(m.unitRate)}</div>
                      <div className="eyebrow mt-1 text-paper/45">per {m.unit}</div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pl-12 lg:col-span-3 lg:pl-0">
                      {m.presets.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setMaterialQty(m.id, p)}
                          aria-pressed={qty === p}
                          className={`num rounded-full px-3.5 py-2 text-[13px] transition ${
                            qty === p ? 'bg-paper text-ink' : 'text-paper/75 ring-1 ring-white/15 hover:ring-white/40'
                          }`}
                        >
                          {p.toLocaleString('en-NG')} {p === 1 ? m.unit : m.unitPlural}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-4 pl-12 lg:col-span-2 lg:flex-col lg:items-end lg:pl-0">
                      <div className="inline-flex items-center rounded-full ring-1 ring-white/15">
                        <button
                          type="button"
                          onClick={() => adjustMaterial(m.id, -1)}
                          className="grid h-10 w-10 place-items-center text-paper/70 hover:text-paper disabled:opacity-30"
                          disabled={qty === 0}
                          aria-label={`Fewer ${m.unitPlural} of ${m.name}`}
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="num min-w-[2.5rem] text-center text-[15px]">{qty}</span>
                        <button
                          type="button"
                          onClick={() => adjustMaterial(m.id, 1)}
                          className="grid h-10 w-10 place-items-center text-paper/70 hover:text-paper"
                          aria-label={`More ${m.unitPlural} of ${m.name}`}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <div className={`num text-[15px] ${active ? 'text-sand' : 'text-paper/35'}`}>
                        {fmtNaira(qty * m.unitRate)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <Reveal>
              <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-[28px] bg-cream p-6 text-navy sm:p-8 md:flex-row md:items-center">
                <div>
                  <div className="eyebrow text-gold-deep">Your material pledge</div>
                  <div className="display num mt-2 text-[clamp(2.2rem,4vw,3.4rem)]">
                    {pledgeTotal > 0 ? fmtNaira(pledgeTotal) : 'Nothing chosen yet'}
                  </div>
                  {selectedItems.length > 0 && (
                    <p className="mt-2 max-w-2xl text-[14px] text-navy/60">
                      {selectedItems.map((x) => `${x.qty} × ${x.material.name}`).join(' · ')}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {pledgeTotal > 0 && (
                    <button
                      type="button"
                      onClick={() => setQuantities({})}
                      className="pill px-5 py-3.5 text-[14px] ring-1 ring-navy/20 hover:bg-navy/5"
                    >
                      Clear
                    </button>
                  )}
                  <a
                    href="#pledge-form"
                    onClick={openPledgeForm}
                    className="pill bg-navy px-6 py-3.5 text-[14px] text-paper hover:bg-ink-3"
                  >
                    Give this pledge <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============================ 05 · STAGES ============================ */}
        <section id="stages" className="bg-cream text-navy">
          <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:py-32">
            <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div>
                <Reveal>
                  <SectionMark index={5} total={TOTAL_SECTIONS} label="Five building stages" tone="light" />
                </Reveal>
                <Reveal delay={100}>
                  <h2 className="display mt-7 text-[clamp(2.8rem,6vw,5.6rem)]">
                    Every naira,
                    <br />
                    <em className="text-gold-deep">accounted for.</em>
                  </h2>
                </Reveal>
              </div>
              <Reveal delay={200}>
                <p className="max-w-sm text-[16px] font-light leading-relaxed text-navy/65">
                  The {fmtShort(target)} target, split across the five stages from foundation to the first prayer.
                </p>
              </Reveal>
            </div>

            {/* Route line */}
            <div className="mt-16">
              <div className="flex items-center justify-between">
                <span className="eyebrow text-navy/55">The build, stage by stage</span>
                <span className="eyebrow hidden text-navy/55 sm:inline">Choose a stage</span>
              </div>
              <div className="relative mt-6">
                <div className="absolute left-0 right-0 top-[9px] h-px bg-navy/20" />
                <div
                  className="absolute left-0 top-[9px] h-px bg-gold transition-all duration-700"
                  style={{ width: `${(activeStage / (stages.length - 1)) * 100}%` }}
                />
                <ol className="relative grid grid-cols-5">
                  {stages.map((s, i) => {
                    const active = i === activeStage;
                    const passed = i <= activeStage;
                    return (
                      <li key={s.phase}>
                        <button
                          type="button"
                          onClick={() => setActiveStage(i)}
                          aria-pressed={active}
                          className="group flex w-full flex-col items-start text-left"
                        >
                          <span
                            className={`grid h-[19px] w-[19px] place-items-center rounded-full transition ${
                              active
                                ? 'bg-gold ring-[6px] ring-gold/25'
                                : passed
                                  ? 'bg-gold'
                                  : 'bg-cream ring-1 ring-navy/35 group-hover:ring-navy'
                            }`}
                          >
                            {s.status === 'in_progress' && <span className="h-1.5 w-1.5 rounded-full bg-ink" />}
                          </span>
                          <span className={`eyebrow mt-4 ${active ? 'text-gold-deep' : 'text-navy/50'}`}>
                            {s.phase}
                          </span>
                          <span
                            className={`mt-1.5 hidden pr-4 text-[14px] leading-snug md:block ${
                              active ? 'text-navy' : 'text-navy/55'
                            }`}
                          >
                            {s.title.split(',')[0]}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div key={activeStage} className="mt-12 grid grid-cols-1 gap-8 border-t border-line-light pt-10 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <div className="display text-[clamp(5rem,12vw,10rem)] leading-[0.85]">
                    {Math.round((stage.allocation / target) * 100)}
                    <span className="text-gold-deep">%</span>
                  </div>
                  <div className="eyebrow mt-4 text-navy/55">of the {fmtShort(target)} target</div>
                </div>
                <div className="lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="eyebrow text-gold-deep">
                      {stage.phase} · {pad2(activeStage + 1)} / {pad2(stages.length)}
                    </span>
                    {stage.status === 'in_progress' && (
                      <span className="eyebrow rounded-full bg-navy px-2.5 py-1 text-sand">In progress</span>
                    )}
                  </div>
                  <h3 className="display mt-4 text-[clamp(2rem,3.4vw,3rem)] leading-tight">{stage.title}</h3>
                  <p className="mt-4 max-w-xl text-[16px] font-light leading-relaxed text-navy/70">{stage.summary}</p>
                  <div className="mt-7 flex items-baseline gap-3 border-t border-line-light pt-5">
                    <span className="eyebrow text-navy/55">Allocation</span>
                    <span className="display num text-[30px]">{fmtNaira(stage.allocation)}</span>
                  </div>
                </div>
              </div>

              {/* allocation bars */}
              <div className="mt-14 grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
                {stages.map((s, i) => (
                  <button key={s.phase} type="button" onClick={() => setActiveStage(i)} className="text-left">
                    <div className="flex items-center justify-between">
                      <span className="eyebrow text-navy/55">{s.phase}</span>
                      <span className="eyebrow num text-navy/70">{fmtShort(s.allocation)}</span>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-navy/10">
                      <div
                        className={`h-full rounded-full ${i === activeStage ? 'bg-gold' : 'bg-navy/40'}`}
                        style={{ width: `${(s.allocation / Math.max(...stages.map((x) => x.allocation))) * 100}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ============================ 06 · DONATE ============================ */}
        <section id="donate" className="bg-ink">
          <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:py-32">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-7">
                <Reveal>
                  <SectionMark index={6} total={TOTAL_SECTIONS} label="Give" />
                </Reveal>
                <Reveal delay={100}>
                  <h2 className="display mt-7 text-[clamp(2.8rem,6vw,5.6rem)]">
                    Give your
                    <br />
                    <em className="text-sand">Sadaqah Jariyah.</em>
                  </h2>
                </Reveal>
                <Reveal delay={180}>
                  <p className="mt-6 max-w-lg text-[16px] font-light leading-relaxed text-paper/65">
                    Every gift goes straight into the project's dedicated Zenith Bank accounts. Send the transfer, then
                    confirm on WhatsApp for an acknowledgment and weekly building updates.
                  </p>
                </Reveal>

                {/* Mobile: four equal columns (label over currency). Desktop: one pill row. */}
                <div
                  className="mt-10 grid grid-cols-4 gap-1 rounded-2xl bg-white/[0.06] p-1 sm:inline-flex sm:gap-1.5 sm:rounded-full sm:p-1.5"
                  role="tablist"
                  aria-label="Ways to give"
                >
                  {(
                    [
                      ['ngn', 'In Nigeria', 'NGN'],
                      ['usd', 'Diaspora', 'USD'],
                      ['pledge', 'Pledge', 'Give later'],
                      ['confirm', 'Confirm', 'WhatsApp'],
                    ] as const
                  ).map(([id, label, sub]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={donateTab === id}
                      onClick={() => setDonateTab(id)}
                      className={`flex flex-col items-center justify-center rounded-xl px-1 py-2.5 text-center leading-tight transition sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-5 ${
                        donateTab === id ? 'bg-paper text-ink' : 'text-paper/75 hover:bg-white/10'
                      }`}
                    >
                      <span className="text-[14px]">{label}</span>
                      <span className={`text-[12px] sm:text-[14px] ${donateTab === id ? 'text-ink/60' : 'text-paper/50'}`}>
                        <span className="hidden sm:inline">· </span>
                        {sub}
                      </span>
                    </button>
                  ))}
                </div>

                {(donateTab === 'ngn' || donateTab === 'usd') && (
                  <AccountCard
                    account={donateTab === 'ngn' ? ngnAccount : usdAccount}
                    copied={copiedId === `acct-${donateTab}`}
                    onCopy={() =>
                      copyText((donateTab === 'ngn' ? ngnAccount : usdAccount).accountNumber, `acct-${donateTab}`)
                    }
                  />
                )}

                {donateTab === 'usd' && (
                  <div className="mt-4 flex flex-col justify-between gap-4 rounded-[24px] p-6 ring-1 ring-white/12 sm:flex-row sm:items-center">
                    <div>
                      <div className="eyebrow text-paper/55">Card & crowdfunding · {campaignData.internationalGiving.platform}</div>
                      <p className="mt-2 max-w-md text-[14px] font-light text-paper/65">
                        An online card portal is on its way. Until then, use the USD account above or confirm on WhatsApp.
                      </p>
                    </div>
                    {campaignData.internationalGiving.url ? (
                      <a
                        href={campaignData.internationalGiving.url}
                        target="_blank"
                        rel="noreferrer"
                        className="pill shrink-0 bg-paper px-5 py-3 text-[14px] text-ink hover:bg-sand"
                      >
                        Give online <ArrowUpRight className="h-4 w-4" />
                      </a>
                    ) : (
                      <span className="eyebrow shrink-0 rounded-full px-3.5 py-2 text-sand ring-1 ring-sand/40">Coming soon</span>
                    )}
                  </div>
                )}

                {donateTab === 'pledge' && (
                  <PledgeForm
                    suggestedAmount={gift}
                    items={selectedItems.map((x) => ({
                      materialId: x.material.id,
                      qty: x.qty,
                      label: `${x.qty} × ${x.material.name}`,
                      subtotal: x.subtotal,
                    }))}
                    contacts={campaignData.contacts}
                    focusSignal={pledgeFocus}
                    onSubmitted={() => setQuantities({})}
                  />
                )}

                {donateTab === 'confirm' && (
                  <div className="mt-6 rounded-[28px] bg-ink-2 p-6 ring-1 ring-white/10 sm:p-8">
                    <div className="eyebrow text-sand">Your message is ready</div>
                    <pre className="mt-4 whitespace-pre-wrap rounded-2xl bg-ink p-4 font-sans text-[14px] font-light leading-relaxed text-paper/75">
                      {whatsAppText}
                    </pre>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      {campaignData.contacts.map((c) => (
                        <a
                          key={c.whatsapp}
                          href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent(whatsAppText)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="group flex items-center justify-between rounded-2xl p-4 ring-1 ring-white/12 transition hover:bg-white/5 hover:ring-sand/50"
                        >
                          <div>
                            <div className="eyebrow text-paper/50">{c.role}</div>
                            <div className="num mt-1.5 text-[18px]">{c.display}</div>
                          </div>
                          <ArrowUpRight className="h-5 w-5 text-sand transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {donateTab !== 'pledge' && (pledgeTotal > 0 || donateTab !== 'confirm') && (
                  <p className="eyebrow mt-6 text-paper/50">
                    {pledgeTotal > 0
                      ? `Your material pledge: ${fmtNaira(pledgeTotal)}`
                      : `Your chosen gift: ${fmtNaira(gift)}`}{' '}
                    ·{' '}
                    <button type="button" onClick={() => setDonateTab('confirm')} className="text-sand underline-offset-4 hover:underline">
                      Confirm after transfer
                    </button>
                  </p>
                )}
              </div>

              <div className="lg:col-span-5">
                <Reveal delay={150}>
                  <div className="rounded-[28px] bg-cream p-6 text-navy sm:p-8">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="eyebrow text-gold-deep">Scan to give</div>
                        <div className="display mt-2 text-[28px] leading-tight">
                          Share the <em>page</em>,<br />
                          share the reward.
                        </div>
                      </div>
                      <img src="/logo/logo-mark-primary.svg" alt="" className="h-12 w-12" />
                    </div>
                    <div className="mt-6 rounded-2xl bg-paper p-5">
                      <img
                        src="/qr/donate-qr.svg"
                        alt={`QR code for ${campaignData.websiteDomain}`}
                        className="mx-auto aspect-square w-full max-w-[220px]"
                      />
                    </div>
                    <div className="eyebrow mt-4 text-center text-navy/60">{campaignData.websiteDomain}</div>
                  </div>
                </Reveal>

                <div className="mt-6 divide-y divide-line-dark border-y border-line-dark">
                  {campaignData.contacts.map((c) => (
                    <div key={c.tel} className="flex items-center justify-between gap-4 py-4">
                      <div>
                        <div className="eyebrow text-paper/50">{c.role}</div>
                        <div className="num mt-1.5 text-[17px]">{c.display}</div>
                      </div>
                      <div className="flex gap-2">
                        <a
                          href={`tel:${c.tel}`}
                          className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-white/20 hover:bg-white/10"
                          aria-label={`Call ${c.display}`}
                        >
                          <Phone className="h-4 w-4" />
                        </a>
                        <a
                          href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent(whatsAppText)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="pill h-11 bg-gold px-4 text-[14px] text-ink hover:bg-sand"
                          aria-label={`WhatsApp ${c.display}`}
                        >
                          WhatsApp
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ 07 · VISIT / SHARE ============================ */}
        <section id="visit" className="bg-cream text-navy">
          <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:py-28">
            <Reveal>
              <SectionMark index={7} total={TOTAL_SECTIONS} label="Visit & share" tone="light" />
            </Reveal>
            <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
              <Reveal>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex h-full flex-col justify-between rounded-[24px] bg-paper p-7 ring-1 ring-line-light transition hover:ring-navy/30"
                >
                  <div>
                    <div className="eyebrow text-gold-deep">01 · The site</div>
                    <h3 className="display mt-4 text-[30px] leading-tight">Orile Emere, Odeda</h3>
                    <p className="mt-3 text-[15px] font-light text-navy/65">{campaignData.location}</p>
                  </div>
                  <span className="mt-8 inline-flex items-center gap-2 text-[14px]">
                    Get directions <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </a>
              </Reveal>
              <Reveal delay={100}>
                <div className="flex h-full flex-col justify-between rounded-[24px] bg-paper p-7 ring-1 ring-line-light">
                  <div>
                    <div className="eyebrow text-gold-deep">02 · Flyers</div>
                    <h3 className="display mt-4 text-[30px] leading-tight">Print it, post it</h3>
                    <p className="mt-3 text-[15px] font-light text-navy/65">
                      The A4 appeal and this week's shortfall card, for your mosque, family or WhatsApp groups.
                    </p>
                  </div>
                  <div className="mt-8 flex flex-wrap gap-2">
                    <a href="/flyers/flyer-a4-main-appeal.pdf" download className="pill bg-navy px-4 py-2.5 text-[13px] text-paper hover:bg-ink-3">
                      <Download className="h-3.5 w-3.5" /> A4 flyer (PDF)
                    </a>
                    <a
                      href="/flyers/flyer-weekly-shortfall-update.png"
                      download
                      className="pill px-4 py-2.5 text-[13px] ring-1 ring-navy/20 hover:bg-navy/5"
                    >
                      <Download className="h-3.5 w-3.5" /> Weekly update
                    </a>
                  </div>
                </div>
              </Reveal>
              <Reveal delay={200}>
                <div className="flex h-full flex-col justify-between rounded-[24px] bg-navy p-7 text-paper">
                  <div>
                    <div className="eyebrow text-sand">03 · Share</div>
                    <h3 className="display mt-4 text-[30px] leading-tight">
                      Guide someone <em className="text-sand">to good.</em>
                    </h3>
                    <p className="mt-3 text-[15px] font-light text-paper/65">
                      Whoever points to a good deed shares in its reward.
                    </p>
                  </div>
                  <div className="mt-8 flex flex-wrap gap-2">
                    <a
                      href={shareWhatsAppUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="pill bg-gold px-4 py-2.5 text-[13px] text-ink hover:bg-sand"
                    >
                      Share on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(campaignData.websiteUrl, 'share-url')}
                      className="pill px-4 py-2.5 text-[13px] ring-1 ring-white/25 hover:bg-white/10"
                    >
                      {copiedId === 'share-url' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedId === 'share-url' ? 'Copied' : 'Copy link'}
                    </button>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      {/* ============================ FOOTER ============================ */}
      <footer className="relative overflow-hidden bg-ink">
        <div className="mx-auto max-w-[1360px] px-5 pt-24 sm:px-8 lg:pt-32">
          <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
            <Reveal>
              <h2 className="display max-w-3xl text-[clamp(2.4rem,5vw,4.6rem)] leading-[1.02]">
                A house in this world,
                <br />
                <em className="text-sand">a house in Paradise.</em>
              </h2>
            </Reveal>
            <Reveal delay={120}>
              <a href="#donate" className="pill bg-gold px-7 py-4 text-[15px] text-ink hover:bg-sand">
                Donate now <ArrowRight className="h-4 w-4" />
              </a>
            </Reveal>
          </div>

          <div className="mt-20 grid grid-cols-2 gap-10 border-t border-line-dark pt-12 md:grid-cols-4">
            <div>
              <div className="eyebrow text-paper/45">Explore</div>
              <ul className="mt-5 space-y-3 text-[15px] text-paper/80">
                {navLinks.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="hover:text-sand">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="eyebrow text-paper/45">Give</div>
              <ul className="num mt-5 space-y-3 text-[15px] text-paper/80">
                <li>Zenith Bank PLC</li>
                <li>NGN · {ngnAccount.accountNumber}</li>
                <li>USD · {usdAccount.accountNumber}</li>
              </ul>
            </div>
            <div>
              <div className="eyebrow text-paper/45">Call</div>
              <ul className="num mt-5 space-y-3 text-[15px] text-paper/80">
                {campaignData.contacts.map((c) => (
                  <li key={c.tel}>
                    <a href={`tel:${c.tel}`} className="hover:text-sand">
                      {c.display}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="eyebrow text-paper/45">Site</div>
              <p className="mt-5 text-[15px] leading-relaxed text-paper/80">{campaignData.location}</p>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-[1360px] px-5 pt-20 sm:px-8 lg:pt-24">
          <FooterMark />
        </div>
        <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-2 border-t border-line-dark px-5 py-6 sm:flex-row sm:px-8">
          <span className="eyebrow text-paper/45">© {new Date().getFullYear()} Egba Odeda Central Mosque Project</span>
          <a href="#" className="eyebrow text-paper/45 hover:text-sand">
            Back to top ↑
          </a>
        </div>
      </footer>

      {/* Floating pledge bar */}
      {pledgeTotal > 0 && !donateInView && (
        <div className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-full bg-paper py-2 pl-5 pr-2 text-ink shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
          <div className="min-w-0">
            <div className="eyebrow text-ink/55">Your pledge</div>
            <div className="display num truncate text-[22px] leading-tight">{fmtNaira(pledgeTotal)}</div>
          </div>
          <a href="#pledge-form" onClick={openPledgeForm} className="pill shrink-0 bg-ink px-5 py-3 text-[14px] text-paper hover:bg-ink-3">
            Give <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      )}

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[60] flex flex-col bg-ink/95 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={gallery[lightbox].title}
        >
          <div className="flex items-center justify-between px-5 py-4 sm:px-8">
            <span className="eyebrow text-paper/60">
              {pad2(lightbox + 1)} / {pad2(gallery.length)}
            </span>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-white/25 hover:bg-white/10"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4" onClick={(e) => e.stopPropagation()}>
            <img
              src={gallery[lightbox].image}
              alt={gallery[lightbox].title}
              className="max-h-[72vh] max-w-full rounded-2xl object-contain"
            />
            <button
              type="button"
              onClick={() => setLightbox((lightbox - 1 + gallery.length) % gallery.length)}
              className="absolute left-3 grid h-12 w-12 place-items-center rounded-full bg-ink/70 ring-1 ring-white/20 hover:bg-ink sm:left-8"
              aria-label="Previous"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setLightbox((lightbox + 1) % gallery.length)}
              className="absolute right-3 grid h-12 w-12 place-items-center rounded-full bg-ink/70 ring-1 ring-white/20 hover:bg-ink sm:right-8"
              aria-label="Next"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="px-5 pb-8 pt-4 text-center sm:px-8" onClick={(e) => e.stopPropagation()}>
            <div className="display text-[28px]">{gallery[lightbox].title}</div>
            <p className="mt-1 text-[14px] font-light text-paper/65">{gallery[lightbox].caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function AccountCard({
  account,
  copied,
  onCopy,
}: {
  account: (typeof campaignData.bankAccounts)[number];
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="mt-6 rounded-[28px] bg-ink-2 p-6 ring-1 ring-white/10 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="eyebrow text-paper/55">
          {account.bank} · {account.currency}
        </span>
        <span className="eyebrow rounded-full px-3 py-1.5 text-sand ring-1 ring-sand/35">{account.badge}</span>
      </div>
      <div className="eyebrow mt-8 text-paper/45">Account number</div>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-5">
        <div className="num text-[clamp(2.4rem,6vw,4.4rem)] font-semibold leading-none tracking-[-0.02em]">{account.accountNumber}</div>
        <button
          type="button"
          onClick={onCopy}
          className={`pill px-5 py-3 text-[14px] ${copied ? 'bg-sand text-ink' : 'bg-paper text-ink hover:bg-sand'}`}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy number'}
        </button>
      </div>
      <div className="mt-8 border-t border-line-dark pt-5">
        <div className="eyebrow text-paper/45">Account name</div>
        <div className="mt-2 text-[17px]">{account.accountName}</div>
      </div>
    </div>
  );
}

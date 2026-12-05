import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Film,
  Globe,
  HeartHandshake,
  Image as ImageIcon,
  Layers,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import campaignData from './data/campaign-data.json';

type Facility = (typeof campaignData.facilities)[number];
type Material = (typeof campaignData.sponsorMaterials)[number];

interface GalleryItem {
  id: string;
  title: string;
  category: 'exterior' | 'interior';
  image: string;
  caption: string;
  badge?: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'hero-34',
    title: 'Main Central Mosque — 3/4 Perspective',
    category: 'exterior',
    image: '/renders/04-main-mosque-hero-perspective.webp',
    caption: 'Twin golden-domed minarets, arched two-storey mosaic colonnades, and landscaped grounds.',
    badge: 'Architectural Render',
  },
  {
    id: 'front-elev',
    title: 'Main Courtyard Front Elevation',
    category: 'exterior',
    image: '/renders/01-main-mosque-front.webp',
    caption: 'Spacious interlocked courtyard parking and double-level worshipper gallery.',
    badge: 'Architectural Render',
  },
  {
    id: 'interior-threshold',
    title: 'Entrance Threshold Into Prayer Hall',
    category: 'interior',
    image: '/renders/06-interior-entrance-threshold.webp',
    caption: 'Eye-level entry view through the arched double doors into the sunlit sanctuary.',
    badge: 'Illustrative Interior Concept',
  },
  {
    id: 'interior-hall',
    title: 'Grand Two-Storey Prayer Hall & Mihrab',
    category: 'interior',
    image: '/renders/07-interior-main-prayer-hall.webp',
    caption: 'Sculpted P.O.P ceiling, upper mezzanine stainless-steel balustrades, and prayer carpets.',
    badge: 'Illustrative Interior Concept',
  },
  {
    id: 'washing-centre',
    title: 'Spiritual Washing Centre & Annex',
    category: 'exterior',
    image: '/renders/02-washing-centre-courtyard.webp',
    caption: 'Dignified Janazah preparation facility with Ayat al-Kursi facade frieze and illuminated walkway.',
    badge: 'Architectural Render',
  },
  {
    id: 'waqf-shops',
    title: '5 Commercial Waqf Shops Complex',
    category: 'exterior',
    image: '/renders/03-commercial-shops-waqf.webp',
    caption: 'Built-in retail endowment designed to generate steady maintenance income after completion.',
    badge: 'Architectural Render',
  },
  {
    id: 'aerial-master',
    title: 'Aerial Site Masterplan',
    category: 'exterior',
    image: '/renders/05-aerial-site-masterplan.webp',
    caption: 'Bird’s-eye layout showing ribbed golden dome, gated parking, annex, and Waqf shop block.',
    badge: 'Architectural Render',
  },
];

interface MapHotspot {
  id: string;
  label: string;
  x: string;
  y: string;
  title: string;
  tag: string;
  summary: string;
  image: string;
  highlights: string[];
}

const SITE_HOTSPOTS: MapHotspot[] = [
  {
    id: 'mosque',
    label: '1. Central Mosque',
    x: '52%',
    y: '23%',
    title: 'Two-Storey Main Central Mosque',
    tag: 'Primary Sanctuary',
    summary:
      'Anchored by a ribbed golden dome and twin minarets, housing ground and upper mezzanine prayer halls, tall illuminated lattice windows, and P.O.P coffered ceilings.',
    image: '/renders/07-interior-main-prayer-hall.webp',
    highlights: ['Two-storey worship gallery', 'Twin golden-domed minarets', '90m stainless-steel mezzanine balustrades'],
  },
  {
    id: 'washing',
    label: '2. Washing Centre & Hall',
    x: '86%',
    y: '31%',
    title: 'Spiritual Washing Centre & Multipurpose Annex',
    tag: 'Community & Janazah Care',
    summary:
      'A serene, dedicated Islamic washing centre alongside a multipurpose hall for Islamic lectures, Nikah, Ramadan Tafsir, and community events.',
    image: '/renders/02-washing-centre-courtyard.webp',
    highlights: ['Private dignified Janazah care', 'Multipurpose community hall', 'Direct courtyard access'],
  },
  {
    id: 'shops',
    label: '3. 5 Waqf Shops',
    x: '40%',
    y: '68%',
    title: 'Five Commercial Waqf Retail Units',
    tag: 'Self-Sustaining Endowment',
    summary:
      'Five modern lock-up commercial shops built as a permanent Waqf endowment so ongoing rent covers utilities, cleaning, and maintenance.',
    image: '/renders/03-commercial-shops-waqf.webp',
    highlights: ['5 roll-up shuttered units', 'Ongoing maintenance revenue', 'Road-facing commercial access'],
  },
  {
    id: 'courtyard',
    label: '4. Courtyard & Water',
    x: '65%',
    y: '55%',
    title: 'Interlocked Courtyard, Parking & Water Supply',
    tag: 'Infrastructure & Access',
    summary:
      '663 m² of pre-cast interlocking paving stones, organized parking bays, solar/security lighting, a 120m deep borehole, and a 30,000L overhead water tower.',
    image: '/renders/01-main-mosque-front.webp',
    highlights: ['663 m² interlocking courtyard', '120m borehole + 2HP pump', '30,000L elevated water tower'],
  },
];

const fmtNaira = (amount: number) => '₦' + amount.toLocaleString('en-NG');

export default function App() {
  const target = campaignData.campaignTarget;
  const received = campaignData.amountReceived;
  const shortfall = Math.max(0, target - received);
  const pct = Math.min(100, Math.max(0, (received / target) * 100));
  const pctLabel = pct.toFixed(1);
  const barWidth = received > 0 ? Math.max(2.5, pct) : 0;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tourTab, setTourTab] = useState<'map' | 'gallery' | 'video'>('map');
  const [activeHotspot, setActiveHotspot] = useState<MapHotspot>(SITE_HOTSPOTS[0]);
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'exterior' | 'interior'>('all');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [hasTourVideo, setHasTourVideo] = useState(false);

  // Material sponsorship calculator quantities
  const [quantities, setQuantities] = useState<Record<string, number>>({
    blocks: 10,
  });

  // Donation hub tab & copy feedback
  const [donateTab, setDonateTab] = useState<'ngn' | 'usd' | 'whatsapp'>('ngn');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    // Detect virtual-tour.mp4 on Vite dev server, Vercel, or static hosts
    fetch('/media/virtual-tour.mp4', { method: 'HEAD' })
      .then((res) => {
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && !ct.includes('text/html')) {
          setHasTourVideo(true);
        }
      })
      .catch(() => setHasTourVideo(false));
  }, []);

  const selectedItems = useMemo(() => {
    return campaignData.sponsorMaterials
      .map((m) => ({
        material: m,
        qty: quantities[m.id] || 0,
        subtotal: (quantities[m.id] || 0) * m.unitRate,
      }))
      .filter((x) => x.qty > 0);
  }, [quantities]);

  const pledgeTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.subtotal, 0),
    [selectedItems]
  );

  const whatsAppText = useMemo(() => {
    if (selectedItems.length === 0) {
      return `Assalamu Alaikum, I would like to contribute toward the ₦500M Egba Odeda Central Mosque Project and receive confirmation details.`;
    }
    const breakdown = selectedItems
      .map(
        (x) =>
          `• ${x.qty} ${x.qty === 1 ? x.material.unit : x.material.unitPlural} of ${x.material.name} (${fmtNaira(x.subtotal)})`
      )
      .join('\n');
    return `Assalamu Alaikum, I am sponsoring materials for the Egba Odeda Central Mosque Project:\n${breakdown}\nTotal Pledge: ${fmtNaira(pledgeTotal)}\nPlease confirm receipt.`;
  }, [selectedItems, pledgeTotal]);

  const copyText = async (value: string, id: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const adjustMaterial = (id: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      return { ...prev, [id]: next };
    });
  };

  const setMaterialQty = (id: string, qty: number) => {
    setQuantities((prev) => ({ ...prev, [id]: Math.max(0, qty) }));
  };

  const filteredGallery = useMemo(() => {
    if (galleryFilter === 'all') return GALLERY_ITEMS;
    return GALLERY_ITEMS.filter((g) => g.category === galleryFilter);
  }, [galleryFilter]);

  const ngnAccount = campaignData.bankAccounts.find((b) => b.currency === 'NGN')!;
  const usdAccount = campaignData.bankAccounts.find((b) => b.currency === 'USD')!;

  const navLinks = [
    { href: '#vision', label: 'The Complex' },
    { href: '#virtual-tour', label: 'Virtual Tour' },
    { href: '#sponsor-materials', label: 'Sponsor Materials' },
    { href: '#milestones', label: 'Milestones' },
    { href: '#donate', label: 'Donate' },
  ];

  const shareWhatsAppUrl = `https://wa.me/?text=${encodeURIComponent(
    `Build a House of Allah! Support the ₦500M Egba Odeda Central Mosque Complex (Orile Emere, Odeda LGA, Ogun State).\nZenith Bank PLC (EGBA ODEDA CENTRAL MOSQUE PROJECT): 1312913910 (NGN) | 5076230045 (USD)\nSponsor from ₦1,000 & explore 3D renders: ${campaignData.websiteUrl}`
  )}`;

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    'Orile Emere Abeokuta Ibadan Road Odeda Ogun State Nigeria'
  )}`;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F5] text-[#0F1D2B]">
      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#D9E4EE] bg-[#FAF9F5]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <a href="#" className="flex items-center gap-3" aria-label="Egba Odeda Central Mosque Home">
            <img
              src="/logo/logo-horizontal-primary.svg"
              alt="Egba Odeda Central Mosque"
              className="h-10 w-auto sm:h-12"
            />
          </a>

          <nav className="hidden items-center gap-7 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-semibold text-[#4D7398] transition-colors hover:text-[#0F1D2B]"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#donate"
              className="inline-flex items-center gap-2 rounded-lg bg-[#3A7BB9] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#2E679E]"
            >
              Donate Now
              <ArrowRight className="h-4 w-4" />
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex items-center justify-center rounded-lg border border-[#D9E4EE] bg-white p-2 text-[#0F1D2B] md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#D9E4EE] bg-[#FAF9F5] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-base font-semibold text-[#0F1D2B] hover:bg-[#EDF4FA]"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="#donate"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#3A7BB9] px-4 py-3 text-base font-bold text-white"
              >
                Donate Now
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Hero + Live Funding Tracker */}
      <section className="relative overflow-hidden bg-[#0F1D2B] text-[#FAF9F5]">
        <div className="absolute inset-0">
          <img
            src="/renders/04-main-mosque-hero-perspective.webp"
            alt="Egba Odeda Central Mosque 3D Perspective"
            className="h-full w-full object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1D2B] via-[#0F1D2B]/88 to-[#0F1D2B]/55" />
        </div>

        <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:py-16 lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-8 lg:py-20">
          <div className="min-w-0 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#EDB893]/40 bg-[#EDB893]/15 px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest text-[#EDB893]">
              <Sparkles className="h-3.5 w-3.5" />
              Sadaqah Jariyah Building Appeal
            </div>

            <h1 className="mt-5 text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Build a House of Allah.{' '}
              <span className="text-[#EDB893]">Leave a Legacy That Sustains Itself.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              {campaignData.fullProjectTitle} — {campaignData.location}. Featuring a two-storey Central Mosque, Multipurpose Hall, Spiritual Washing Centre, and 5 revenue-generating Waqf shops.
            </p>

            <blockquote className="mt-6 max-w-xl border-l-4 border-[#EDB893] bg-white/5 px-4 py-3 text-sm text-slate-100 backdrop-blur-sm">
              “{campaignData.hadithQuote}”
              <footer className="mt-1 text-xs font-semibold text-[#EDB893]">
                — {campaignData.hadithSource}
              </footer>
            </blockquote>

            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#donate"
                className="inline-flex items-center gap-2 rounded-xl bg-[#3A7BB9] px-6 py-3.5 text-base font-bold text-white shadow-lg transition hover:bg-[#2E679E]"
              >
                Donate Today
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#sponsor-materials"
                className="inline-flex items-center gap-2 rounded-xl border border-[#EDB893]/60 bg-[#0F1D2B]/70 px-6 py-3.5 text-base font-bold text-[#EDB893] transition hover:bg-[#EDB893] hover:text-[#0F1D2B]"
              >
                Sponsor a Material (From ₦1,000)
              </a>
            </div>
          </div>

          {/* Live Funding Progress Card */}
          <div className="min-w-0 lg:col-span-5">
            <div className="rounded-2xl border border-[#EDB893]/40 bg-[#FAF9F5] p-5 text-[#0F1D2B] shadow-2xl sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#3A7BB9]">
                  Live Campaign Tracker
                </span>
                <span className="rounded-full bg-[#EDF4FA] px-3 py-1 text-xs font-bold text-[#3A7BB9] tabular-nums">
                  Updated {campaignData.lastUpdated}
                </span>
              </div>

              <div className="mt-4 rounded-xl bg-[#0F1D2B] p-4 text-white">
                <div className="text-xs font-bold uppercase tracking-wider text-[#EDB893]">
                  Committee Development Target
                </div>
                <div className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
                  {fmtNaira(target)}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0 rounded-xl border border-[#D9E4EE] bg-white p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#4D7398]">
                    Amount Received
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-[#3A7BB9] tabular-nums sm:text-2xl">
                    {fmtNaira(received)}
                  </div>
                </div>
                <div className="min-w-0 rounded-xl border border-[#EDB893] bg-[#FDF5EF] p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A4F28]">
                    Shortfall Needed
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-[#8A4F28] tabular-nums sm:text-2xl">
                    {fmtNaira(shortfall)}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#4D7398] tabular-nums">
                  <span>{pctLabel}% Completed</span>
                  <span>Goal: {fmtNaira(target)}</span>
                </div>
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#3A7BB9] to-[#EDB893] transition-all duration-700"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#D9E4EE] pt-4">
                <div>
                  <div className="text-xs font-bold text-[#0F1D2B]">Zenith Bank PLC (NGN)</div>
                  <div className="text-lg font-extrabold tracking-wider text-[#3A7BB9] tabular-nums">
                    {ngnAccount.accountNumber}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(ngnAccount.accountNumber, 'hero-ngn')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1D2B] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#3A7BB9]"
                >
                  {copiedId === 'hero-ngn' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#EDB893]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Account
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-in-1 Complex Vision */}
      <section id="vision" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-3xl">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#3A7BB9]">
            One Complex · Four Pillars of Service
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1D2B] sm:text-4xl">
            Designed for Worship, Dignity &amp; Self-Sustaining Maintenance
          </h2>
          <p className="mt-3 text-base text-[#4D7398] sm:text-lg">
            Positioned along the busy Abeokuta–Ibadan Road at Orile Emere, this landmark development combines sacred worship spaces with community welfare and built-in Waqf commercial revenue.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {campaignData.facilities.map((fac: Facility) => (
            <article
              key={fac.id}
              className="group overflow-hidden rounded-2xl border border-[#D9E4EE] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="relative h-48 overflow-hidden bg-[#0F1D2B]">
                <img
                  src={fac.image}
                  alt={fac.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-[#0F1D2B]/90 px-3 py-1 text-[11px] font-bold text-[#EDB893]">
                  {fac.tag}
                </span>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-extrabold text-[#0F1D2B]">{fac.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4D7398]">{fac.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Interactive Virtual Tour & Site Map */}
      <section id="virtual-tour" className="border-y border-[#D9E4EE] bg-white py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#3A7BB9]">
                Interactive Architectural Tour
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1D2B] sm:text-4xl">
                Explore the Premises &amp; Walk Inside the Sanctuary
              </h2>
              <p className="mt-2 max-w-2xl text-base text-[#4D7398]">
                Click the pins on the aerial masterplan, inspect all exterior renders alongside our illustrative interior views, or watch the walkthrough preview.
              </p>
            </div>

            <div className="flex flex-wrap self-start rounded-xl border border-[#D9E4EE] bg-[#FAF9F5] p-1">
              <button
                type="button"
                onClick={() => setTourTab('map')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
                  tourTab === 'map'
                    ? 'bg-[#0F1D2B] text-white'
                    : 'text-[#4D7398] hover:text-[#0F1D2B]'
                }`}
              >
                <Compass className="h-4 w-4" />
                Site Map
              </button>
              <button
                type="button"
                onClick={() => setTourTab('gallery')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
                  tourTab === 'gallery'
                    ? 'bg-[#0F1D2B] text-white'
                    : 'text-[#4D7398] hover:text-[#0F1D2B]'
                }`}
              >
                <ImageIcon className="h-4 w-4" />
                3D &amp; Interior
              </button>
              <button
                type="button"
                onClick={() => setTourTab('video')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
                  tourTab === 'video'
                    ? 'bg-[#0F1D2B] text-white'
                    : 'text-[#4D7398] hover:text-[#0F1D2B]'
                }`}
              >
                <Film className="h-4 w-4" />
                Walkthrough
              </button>
            </div>
          </div>

          {tourTab === 'map' && (
            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="relative min-w-0 overflow-hidden rounded-2xl border-2 border-[#D9E4EE] bg-[#0F1D2B] lg:col-span-7">
                <img
                  src="/renders/05-aerial-site-masterplan.webp"
                  alt="Aerial Masterplan of Egba Odeda Central Mosque Complex"
                  className="w-full object-cover"
                />
                {SITE_HOTSPOTS.map((spot) => {
                  const isActive = activeHotspot.id === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveHotspot(spot)}
                      style={{ left: spot.x, top: spot.y }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border-2 px-2 py-1 text-[10px] font-extrabold shadow-lg transition sm:px-3 sm:py-1.5 sm:text-xs ${
                        isActive
                          ? 'scale-105 border-[#0F1D2B] bg-[#EDB893] text-[#0F1D2B]'
                          : 'border-white bg-[#0F1D2B]/90 text-white hover:bg-[#3A7BB9]'
                      }`}
                    >
                      {spot.label}
                    </button>
                  );
                })}
              </div>

              <div className="min-w-0 rounded-2xl border border-[#D9E4EE] bg-[#FAF9F5] p-6 lg:col-span-5">
                <div className="inline-block rounded-full bg-[#EDF4FA] px-3 py-1 text-xs font-bold text-[#3A7BB9]">
                  {activeHotspot.tag}
                </div>
                <h3 className="mt-3 text-2xl font-extrabold text-[#0F1D2B]">
                  {activeHotspot.title}
                </h3>
                <div className="mt-4 overflow-hidden rounded-xl border border-[#D9E4EE]">
                  <img
                    src={activeHotspot.image}
                    alt={activeHotspot.title}
                    className="h-52 w-full object-cover"
                  />
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#4D7398]">
                  {activeHotspot.summary}
                </p>
                <ul className="mt-4 space-y-2">
                  {activeHotspot.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-sm font-semibold text-[#0F1D2B]">
                      <Check className="h-4 w-4 text-[#3A7BB9]" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tourTab === 'gallery' && (
            <div className="mt-8">
              <div className="mb-6 flex flex-wrap gap-2">
                {(['all', 'exterior', 'interior'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGalleryFilter(cat)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                      galleryFilter === cat
                        ? 'bg-[#3A7BB9] text-white'
                        : 'border border-[#D9E4EE] bg-[#FAF9F5] text-[#4D7398] hover:text-[#0F1D2B]'
                    }`}
                  >
                    {cat === 'all' ? 'All Views (7)' : cat === 'exterior' ? 'Exterior Renders (5)' : 'Interior Concepts (2)'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredGallery.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    className="group overflow-hidden rounded-2xl border border-[#D9E4EE] bg-[#FAF9F5] text-left transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="relative h-56 overflow-hidden bg-[#0F1D2B]">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      {item.badge && (
                        <span className="absolute bottom-3 left-3 rounded-md bg-[#0F1D2B]/90 px-2.5 py-1 text-[11px] font-bold text-[#EDB893]">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="text-base font-extrabold text-[#0F1D2B]">{item.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#4D7398]">{item.caption}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tourTab === 'video' && (
            <div className="mt-8 overflow-hidden rounded-2xl border border-[#D9E4EE] bg-[#0F1D2B] text-white">
              {hasTourVideo ? (
                <div>
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    className="aspect-video w-full bg-black"
                    poster="/renders/06-interior-entrance-threshold.webp"
                  >
                    <source src="/media/virtual-tour.mp4" type="video/mp4" />
                  </video>
                  <div className="flex flex-col items-start justify-between gap-3 border-t border-white/10 bg-[#0F1D2B] px-6 py-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#EDB893]">
                        48-Second Architectural Virtual Tour
                      </div>
                      <div className="text-sm text-slate-300">
                        Includes exterior complex, illustrative sanctuary walk-in, and official Zenith Bank accounts.
                      </div>
                    </div>
                    <a
                      href="/media/virtual-tour.mp4"
                      download="Egba-Odeda-Central-Mosque-Virtual-Tour.mp4"
                      className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#3A7BB9] px-4 py-2 text-xs font-bold text-white hover:bg-[#2E679E]"
                    >
                      <Download className="h-4 w-4" />
                      Download MP4 to Share
                    </a>
                  </div>
                </div>
              ) : (
                <div className="grid lg:grid-cols-12">
                  <div className="relative lg:col-span-7">
                    <img
                      src="/renders/06-interior-entrance-threshold.webp"
                      alt="Virtual Walkthrough Preview — Entrance Threshold"
                      className="h-full min-h-[280px] w-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-[#0F1D2B]/40">
                      <span className="rounded-full border border-[#EDB893] bg-[#0F1D2B]/90 px-5 py-2.5 text-sm font-bold text-[#EDB893]">
                        Illustrative Sanctuary Walk-In Preview
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col justify-center p-7 lg:col-span-5">
                    <span className="text-xs font-extrabold uppercase tracking-widest text-[#EDB893]">
                      Walk-In Mosque Experience
                    </span>
                    <h3 className="mt-2 text-2xl font-extrabold">
                      Step Inside the Sanctuary Before the First Brick Settles
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300">
                      Designed with two-storey prayer galleries, stainless-steel mezzanine balustrades, sculpted P.O.P ceilings, tall arched lattice windows, and serene emerald prayer carpets.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setTourTab('gallery')}
                        className="rounded-lg bg-[#3A7BB9] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#2E679E]"
                      >
                        Browse All 7 Renders
                      </button>
                      <a
                        href="#donate"
                        className="rounded-lg border border-[#EDB893]/60 px-4 py-2.5 text-sm font-bold text-[#EDB893] hover:bg-[#EDB893] hover:text-[#0F1D2B]"
                      >
                        Support Construction
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Interactive Sponsor a Material Calculator */}
      <section id="sponsor-materials" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#3A7BB9]">
              Tangible Sadaqah Jariyah
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1D2B] sm:text-4xl">
              Sponsor Real Building Materials
            </h2>
            <p className="mt-2 max-w-2xl text-base text-[#4D7398]">
              Pick the exact blocks, bags of cement, tiles, doors, or water supply units you wish to fund. Your selection calculates live and pre-fills your WhatsApp confirmation.
            </p>
          </div>
          {pledgeTotal > 0 && (
            <button
              type="button"
              onClick={() => setQuantities({})}
              className="self-start text-xs font-bold text-[#4D7398] underline hover:text-[#0F1D2B]"
            >
              Clear Selection
            </button>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {campaignData.sponsorMaterials.map((mat: Material) => {
            const qty = quantities[mat.id] || 0;
            const active = qty > 0;
            return (
              <div
                key={mat.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                  active
                    ? 'border-[#3A7BB9] bg-[#EDF4FA]/60 shadow-sm'
                    : 'border-[#D9E4EE] bg-white'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-bold text-[#4D7398] border border-[#D9E4EE]">
                      {mat.category}
                    </span>
                    <span className="text-lg font-extrabold text-[#3A7BB9] tabular-nums">
                      {fmtNaira(mat.unitRate)}
                      <span className="text-xs font-semibold text-[#4D7398]">/{mat.unit}</span>
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-extrabold text-[#0F1D2B]">{mat.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4D7398]">{mat.description}</p>
                </div>

                <div className="mt-4 border-t border-[#D9E4EE]/80 pt-3.5">
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {mat.presets.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setMaterialQty(mat.id, preset)}
                        className={`rounded-md px-2.5 py-1 text-xs font-bold transition tabular-nums ${
                          qty === preset
                            ? 'bg-[#0F1D2B] text-white'
                            : 'bg-[#FAF9F5] text-[#0F1D2B] border border-[#D9E4EE] hover:border-[#3A7BB9]'
                        }`}
                      >
                        {preset} {preset === 1 ? mat.unit : mat.unitPlural}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg border border-[#D9E4EE] bg-white">
                      <button
                        type="button"
                        onClick={() => adjustMaterial(mat.id, -1)}
                        className="p-2 text-[#4D7398] hover:text-[#0F1D2B]"
                        aria-label={`Decrease ${mat.name}`}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[3rem] text-center text-sm font-extrabold text-[#0F1D2B] tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustMaterial(mat.id, 1)}
                        className="p-2 text-[#4D7398] hover:text-[#0F1D2B]"
                        aria-label={`Increase ${mat.name}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="text-right tabular-nums">
                      <div className="text-[11px] font-semibold text-[#4D7398]">Subtotal</div>
                      <div className="text-base font-extrabold text-[#0F1D2B]">
                        {fmtNaira(qty * mat.unitRate)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pledge Summary Strip */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border-b-4 border-[#EDB893] bg-[#0F1D2B] p-6 text-white sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#EDB893]">
              Your Material Sponsorship Pledge
            </div>
            <div className="mt-1 text-2xl font-extrabold tabular-nums sm:text-3xl">
              {pledgeTotal > 0 ? fmtNaira(pledgeTotal) : 'Select any material above (or donate any amount)'}
            </div>
            {selectedItems.length > 0 && (
              <div className="mt-1 text-xs text-slate-300">
                {selectedItems.map((x) => `${x.qty} ${x.material.name}`).join(' · ')}
              </div>
            )}
          </div>
          <a
            href="#donate"
            onClick={() => setDonateTab('ngn')}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#3A7BB9] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#2E679E]"
          >
            Proceed to Donate Pledge
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* Construction Milestones (5 Stages = ₦500M) */}
      <section id="milestones" className="border-y border-[#D9E4EE] bg-white py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#3A7BB9]">
                Transparent ₦500M Allocation
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1D2B] sm:text-4xl">
                Five Building Stages to Completion
              </h2>
            </div>
            <div className="rounded-xl border border-[#D9E4EE] bg-[#FAF9F5] px-4 py-2.5 text-sm font-bold text-[#0F1D2B] tabular-nums">
              Total Project Roadmap: <span className="text-[#3A7BB9]">{fmtNaira(target)}</span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-5">
            {campaignData.constructionMilestones.map((m) => (
              <div
                key={m.phase}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  m.status === 'in_progress'
                    ? 'border-[#3A7BB9] bg-[#EDF4FA]/65'
                    : 'border-[#D9E4EE] bg-[#FAF9F5]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#3A7BB9]">
                      {m.phase}
                    </span>
                    {m.status === 'in_progress' && (
                      <span className="rounded-full bg-[#0F1D2B] px-2.5 py-0.5 text-[10px] font-bold text-[#EDB893]">
                        Active
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-base font-extrabold text-[#0F1D2B]">{m.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#4D7398]">{m.summary}</p>
                </div>
                <div className="mt-4 border-t border-[#D9E4EE] pt-3">
                  <div className="text-[11px] font-semibold text-[#4D7398]">Stage Allocation</div>
                  <div className="text-lg font-extrabold text-[#0F1D2B] tabular-nums">
                    {fmtNaira(m.allocation)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Frictionless Donation Hub */}
      <section id="donate" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="overflow-hidden rounded-3xl border-b-4 border-[#EDB893] bg-[#0F1D2B] text-white shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="min-w-0 p-6 sm:p-10 lg:col-span-8">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#EDB893]">
                Give Your Sadaqah Jariyah
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Official Project Donation Hub
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
                All donations go directly into the dedicated <strong className="text-white">ZENITH BANK PLC</strong> project accounts. Confirm your transfer on WhatsApp for instant acknowledgment and weekly construction updates.
              </p>

              {/* Channel Tabs */}
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDonateTab('ngn')}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                    donateTab === 'ngn'
                      ? 'bg-[#3A7BB9] text-white'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Building2 className="h-4 w-4" />
                  Nigeria Transfer (NGN)
                </button>
                <button
                  type="button"
                  onClick={() => setDonateTab('usd')}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                    donateTab === 'usd'
                      ? 'bg-[#3A7BB9] text-white'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Globe className="h-4 w-4" />
                  Diaspora &amp; International (USD)
                </button>
                <button
                  type="button"
                  onClick={() => setDonateTab('whatsapp')}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                    donateTab === 'whatsapp'
                      ? 'bg-[#3A7BB9] text-white'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <MessageCircle className="h-4 w-4" />
                  Confirm &amp; Receipt
                </button>
              </div>

              {donateTab === 'ngn' && (
                <div className="mt-6 rounded-2xl border border-[#EDB893]/40 bg-white/5 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#EDB893]">
                        {ngnAccount.bank} · {ngnAccount.label}
                      </div>
                      <div className="mt-1 text-lg font-bold text-white">
                        {ngnAccount.accountName}
                      </div>
                    </div>
                    <span className="rounded-full bg-[#3A7BB9]/30 px-3 py-1 text-xs font-bold text-[#FAF9F5]">
                      NGN Instant Transfer
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#0F1D2B] p-4 border border-white/10">
                    <div>
                      <div className="text-xs font-semibold text-slate-400">Account Number</div>
                      <div className="text-2xl font-extrabold tracking-wider text-white tabular-nums sm:text-4xl">
                        {ngnAccount.accountNumber}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(ngnAccount.accountNumber, 'hub-ngn')}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#EDB893] px-5 py-3 text-sm font-extrabold text-[#0F1D2B] transition hover:bg-white"
                    >
                      {copiedId === 'hub-ngn' ? (
                        <>
                          <Check className="h-4 w-4" /> Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" /> Copy Number
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {donateTab === 'usd' && (
                <div className="mt-6 space-y-4">
                  <div className="rounded-2xl border border-[#EDB893]/40 bg-white/5 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#EDB893]">
                          {usdAccount.bank} · {usdAccount.label}
                        </div>
                        <div className="mt-1 text-lg font-bold text-white">
                          {usdAccount.accountName}
                        </div>
                      </div>
                      <span className="rounded-full bg-[#EDB893]/20 px-3 py-1 text-xs font-bold text-[#EDB893]">
                        USD Domiciliary
                      </span>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#0F1D2B] p-4 border border-white/10">
                      <div>
                        <div className="text-xs font-semibold text-slate-400">USD Account Number</div>
                        <div className="text-2xl font-extrabold tracking-wider text-white tabular-nums sm:text-4xl">
                          {usdAccount.accountNumber}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(usdAccount.accountNumber, 'hub-usd')}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#EDB893] px-5 py-3 text-sm font-extrabold text-[#0F1D2B] transition hover:bg-white"
                      >
                        {copiedId === 'hub-usd' ? (
                          <>
                            <Check className="h-4 w-4" /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" /> Copy USD Number
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-white/5 p-5">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="text-sm font-bold text-white">
                          Online Card / Crowdfunding ({campaignData.internationalGiving.platform})
                        </div>
                        <p className="mt-1 text-xs text-slate-300">
                          {campaignData.internationalGiving.note}
                        </p>
                      </div>
                      {campaignData.internationalGiving.url ? (
                        <a
                          href={campaignData.internationalGiving.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#3A7BB9] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#2E679E]"
                        >
                          Give Online
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      ) : (
                        <span className="inline-flex shrink-0 items-center rounded-xl border border-[#EDB893]/40 px-3.5 py-2 text-xs font-bold text-[#EDB893]">
                          Portal Link Activating Soon
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {donateTab === 'whatsapp' && (
                <div className="mt-6 rounded-2xl border border-[#EDB893]/40 bg-white/5 p-6">
                  <div className="text-sm font-bold text-[#EDB893]">
                    Pre-Filled Confirmation Message Ready
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Tap either committee line below after transferring to share your transfer receipt or material pledge:
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {campaignData.contacts.map((c) => (
                      <a
                        key={c.whatsapp}
                        href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent(whatsAppText)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-xl border border-white/15 bg-[#0F1D2B] p-4 transition hover:border-[#3A7BB9]"
                      >
                        <div>
                          <div className="text-xs font-semibold text-[#EDB893]">{c.role}</div>
                          <div className="mt-0.5 text-lg font-extrabold text-white tabular-nums">
                            {c.display}
                          </div>
                        </div>
                        <MessageCircle className="h-5 w-5 text-[#3A7BB9]" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right QR + Direct Committee Contact Column */}
            <div className="flex min-w-0 flex-col justify-between border-t border-white/10 bg-[#15283B] p-6 sm:p-9 lg:col-span-4 lg:border-l lg:border-t-0">
              <div className="rounded-2xl bg-[#FAF9F5] p-5 text-center text-[#0F1D2B]">
                <img
                  src="/qr/donate-qr.svg"
                  alt="Scan to open Egba Odeda Central Mosque Donation Page"
                  className="mx-auto h-40 w-40"
                />
                <div className="mt-3 text-xs font-extrabold uppercase tracking-wider text-[#3A7BB9]">
                  Official Campaign Portal
                </div>
                <div className="text-sm font-bold text-[#0F1D2B]">{campaignData.websiteDomain}</div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#EDB893]">
                  <ShieldCheck className="h-4 w-4" />
                  Direct Committee Contacts
                </div>
                {campaignData.contacts.map((c) => (
                  <div key={c.tel} className="flex items-center justify-between rounded-xl bg-white/5 px-3.5 py-2.5">
                    <div>
                      <div className="text-[11px] text-slate-300">{c.role}</div>
                      <div className="text-sm font-extrabold tabular-nums">{c.display}</div>
                    </div>
                    <div className="flex gap-2">
                      <a
                        href={`tel:${c.tel}`}
                        className="rounded-lg bg-white/10 p-2 text-white hover:bg-[#3A7BB9]"
                        aria-label={`Call ${c.display}`}
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                      <a
                        href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent(whatsAppText)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg bg-[#3A7BB9] p-2 text-white hover:bg-[#2E679E]"
                        aria-label={`WhatsApp ${c.display}`}
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Location, Downloadable Flyers & Share Kit */}
      <section className="border-t border-[#D9E4EE] bg-white py-14">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="rounded-2xl border border-[#D9E4EE] bg-[#FAF9F5] p-6">
            <MapPin className="h-6 w-6 text-[#3A7BB9]" />
            <h3 className="mt-3 text-lg font-extrabold text-[#0F1D2B]">Site Location</h3>
            <p className="mt-2 text-sm text-[#4D7398]">{campaignData.location}</p>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#3A7BB9] hover:underline"
            >
              Open Directions in Google Maps
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <div className="rounded-2xl border border-[#D9E4EE] bg-[#FAF9F5] p-6">
            <Layers className="h-6 w-6 text-[#3A7BB9]" />
            <h3 className="mt-3 text-lg font-extrabold text-[#0F1D2B]">Download Campaign Flyers</h3>
            <p className="mt-2 text-sm text-[#4D7398]">
              Print or share the latest A4 appeal PDF and weekly shortfall update card with your mosque, family, or club.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <a
                href="/flyers/flyer-a4-main-appeal.pdf"
                download
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1D2B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#3A7BB9]"
              >
                <Download className="h-3.5 w-3.5" />
                A4 Flyer (PDF)
              </a>
              <a
                href="/flyers/flyer-weekly-shortfall-update.png"
                download
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9E4EE] bg-white px-3.5 py-2 text-xs font-bold text-[#0F1D2B] hover:border-[#3A7BB9]"
              >
                <Download className="h-3.5 w-3.5" />
                Weekly Update
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D9E4EE] bg-[#FAF9F5] p-6">
            <HeartHandshake className="h-6 w-6 text-[#3A7BB9]" />
            <h3 className="mt-3 text-lg font-extrabold text-[#0F1D2B]">Share This Sadaqah Jariyah</h3>
            <p className="mt-2 text-sm text-[#4D7398]">
              Whoever guides someone to goodness will have a reward like the one who did it.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <a
                href={shareWhatsAppUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3A7BB9] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#2E679E]"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => copyText(campaignData.websiteUrl, 'share-url')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9E4EE] bg-white px-3.5 py-2 text-xs font-bold text-[#0F1D2B] hover:border-[#3A7BB9]"
              >
                {copiedId === 'share-url' ? <Check className="h-3.5 w-3.5 text-[#3A7BB9]" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedId === 'share-url' ? 'Link Copied' : 'Copy Link'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-4 border-[#EDB893] bg-[#0F1D2B] py-10 text-[#FAF9F5]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <img
              src="/logo/logo-horizontal-inverse.svg"
              alt="Egba Odeda Central Mosque"
              className="h-11 w-auto"
            />
            <p className="mt-3 text-xs text-slate-300">{campaignData.location}</p>
          </div>
          <div className="text-xs text-slate-300 md:text-right tabular-nums">
            <div className="font-bold text-[#EDB893]">
              ZENITH BANK PLC · EGBA ODEDA CENTRAL MOSQUE PROJECT
            </div>
            <div className="mt-1">NGN: {ngnAccount.accountNumber} · USD: {usdAccount.accountNumber}</div>
            <div className="mt-1">
              Inquiries: {campaignData.contacts.map((c) => c.display).join(' / ')} · {campaignData.websiteDomain}
            </div>
          </div>
        </div>
      </footer>

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1D2B]/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="max-w-4xl overflow-hidden rounded-2xl bg-white text-[#0F1D2B] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-[#0F1D2B]">
              <img
                src={lightboxItem.image}
                alt={lightboxItem.title}
                className="max-h-[72vh] w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="absolute right-3 top-3 rounded-full bg-[#0F1D2B]/80 p-2 text-white hover:bg-[#3A7BB9]"
                aria-label="Close Preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#3A7BB9]">
                {lightboxItem.badge}
              </div>
              <h3 className="mt-1 text-xl font-extrabold">{lightboxItem.title}</h3>
              <p className="mt-1 text-sm text-[#4D7398]">{lightboxItem.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

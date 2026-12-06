export const naira = (n: number) => '₦' + Math.round(n).toLocaleString('en-NG');

export const nairaShort = (n: number) => {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return '₦' + (n / 1_000_000_000).toLocaleString('en-NG', { maximumFractionDigits: 2 }) + 'B';
  if (abs >= 1_000_000) return '₦' + (n / 1_000_000).toLocaleString('en-NG', { maximumFractionDigits: 1 }) + 'M';
  if (abs >= 1_000) return '₦' + (n / 1_000).toLocaleString('en-NG', { maximumFractionDigits: 0 }) + 'k';
  return '₦' + n;
};

export const dateLabel = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const dateTimeLabel = (iso?: string | null) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};

export const relative = (iso?: string | null) => {
  if (!iso) return '—';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} d ago`;
  return dateLabel(iso);
};

export const monthLabel = (ym: string) =>
  new Date(`${ym}-15T12:00:00`).toLocaleDateString('en-NG', { month: 'short' });

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Accepts "250,000", "₦250000", "250k", "1.5m". Returns null when it can't read a whole naira figure. */
export function parseAmount(input: string): number | null {
  const s = input.trim().toLowerCase().replace(/[₦,\s]/g, '');
  if (!s) return null;
  const m = s.match(/^(\d+(?:\.\d+)?)([km]?)$/);
  if (!m) return null;
  if (!m[2] && m[1].includes('.')) return null; // kobo aren't tracked
  const n = Math.round(Number(m[1]) * (m[2] === 'k' ? 1_000 : m[2] === 'm' ? 1_000_000 : 1));
  return Number.isFinite(n) ? n : null;
}

export const CHANNEL_LABELS: Record<string, string> = {
  bank_ngn: 'Bank transfer (NGN)',
  bank_usd: 'Bank transfer (USD account)',
  cash: 'Cash',
  pos: 'POS / card',
  online: 'Online platform',
  other: 'Other',
};

export const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  contacted: 'Contacted',
  fulfilled: 'Fulfilled',
  cancelled: 'Cancelled',
};

export const ROLE_LABELS: Record<string, string> = {
  superadmin: 'Super admin',
  admin: 'Admin',
  viewer: 'Viewer',
};

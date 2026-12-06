import { useEffect, useState } from 'react';

/**
 * Where the API lives. Production builds read VITE_API_URL (website/.env.production →
 * https://api.egbaodedacentralmosque.org); in development it's empty and Vite proxies /api.
 */
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const apiUrl = (path: string) => API_BASE + path;
/** Uploaded images are served by the API; built-in renders (/renders/…) by the website itself. */
const assetUrl = (src: string) => (src.startsWith('/api/') ? API_BASE + src : src);

/**
 * Live campaign data from the API. The page renders immediately from the bundled
 * campaign-data.json and swaps in live figures when (and if) the API answers,
 * so a backend outage never blanks the site.
 */

export interface LiveSummary {
  target: number;
  totalRaised: number;
  outstanding: number;
  percent: number;
  lastUpdated: string | null;
}

export interface LiveImage {
  id: string;
  title: string;
  caption: string | null;
  category: string;
  src: string;
}

async function getJson<T>(path: string, signal: AbortSignal): Promise<T | null> {
  try {
    const res = await fetch(path, { signal, headers: { accept: 'application/json' } });
    if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function useLiveSummary() {
  const [summary, setSummary] = useState<LiveSummary | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    getJson<LiveSummary>(apiUrl('/api/public/summary'), ctrl.signal).then((s) => {
      if (s && typeof s.totalRaised === 'number' && s.target > 0) setSummary(s);
    });
    return () => ctrl.abort();
  }, []);
  return summary;
}

export function useLiveImages() {
  const [images, setImages] = useState<LiveImage[] | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    getJson<{ images: LiveImage[] }>(apiUrl('/api/public/images'), ctrl.signal).then((r) => {
      if (r && Array.isArray(r.images) && r.images.length > 0) setImages(r.images.map((i) => ({ ...i, src: assetUrl(i.src) })));
    });
    return () => ctrl.abort();
  }, []);
  return images;
}

export interface PledgeInput {
  name: string;
  phone: string;
  email: string;
  amount?: number;
  items?: { materialId: string; qty: number }[];
  message: string;
  consent: boolean;
  website: string; // honeypot
}

export async function submitPledge(input: PledgeInput): Promise<{ ok: true; amount: number } | { ok: false; error: string }> {
  try {
    const res = await fetch(apiUrl('/api/public/pledges'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (res.headers.get('content-type') || '').includes('json') ? await res.json() : null;
    if (!res.ok) return { ok: false, error: data?.error || 'Your pledge could not be sent. Please try again, or confirm on WhatsApp.' };
    return { ok: true, amount: data?.amount ?? input.amount ?? 0 };
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection, or send your pledge on WhatsApp instead.' };
  }
}

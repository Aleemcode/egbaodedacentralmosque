/** Thin fetch wrapper for the admin API. Same origin, session cookie, JSON in and out. */

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Listener = () => void;
const unauthorizedListeners = new Set<Listener>();
/** Called whenever a request comes back 401, so the app can return to the sign-in screen. */
export function onUnauthorized(fn: Listener) {
  unauthorizedListeners.add(fn);
  return () => {
    unauthorizedListeners.delete(fn);
  };
}

export async function api<T = unknown>(
  path: string,
  { method = 'GET', body, raw, contentType }: { method?: string; body?: unknown; raw?: Blob; contentType?: string } = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: {
        'x-eocm-admin': '1',
        ...(raw ? { 'content-type': contentType || raw.type } : body !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(0, navigator.onLine ? 'Could not reach the server. Please try again.' : 'You are offline. Reconnect and try again.');
  }
  const data = (res.headers.get('content-type') || '').includes('json') ? await res.json() : null;
  // A 5xx without our JSON body came from a proxy (e.g. the Vite dev server) that couldn't reach the API.
  if (!res.ok && res.status >= 500 && !data) {
    throw new ApiError(res.status, "Can't reach the API server. If you're developing locally, start it with `npm run dev` in backend/.");
  }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/login')) unauthorizedListeners.forEach((fn) => fn());
    throw new ApiError(res.status, data?.error || `Request failed (${res.status}).`);
  }
  return data as T;
}

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong.');

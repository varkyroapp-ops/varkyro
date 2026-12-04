let inMemoryBearerToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryBearerToken = token;
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryBearerToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryBearerToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let parsed: unknown = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { error: text || 'Unexpected server response.' };
  }

  if (!res.ok) {
    const errObj = parsed as { error?: string; shortfallInr?: number; costInr?: number; balanceInr?: number };
    const err = new Error(errObj.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      data?: typeof errObj;
    };
    err.status = res.status;
    err.data = errObj;
    throw err;
  }

  return parsed as T;
}

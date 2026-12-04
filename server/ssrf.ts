import dns from 'node:dns/promises';
import net from 'node:net';

const ALLOWED_HOST_SUFFIXES = [
  '.onrender.com',
  '.netlify.app',
  '.pages.dev',
  '.vercel.app',
  '.github.io',
  '.hf.space',
];

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();

  // Strip IPv4-mapped IPv6 prefix
  const v4 = normalized.startsWith('::ffff:') ? normalized.slice(7) : normalized;

  if (net.isIPv4(v4)) {
    const parts = v4.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
    if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
    if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
    if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fe80:')) return true; // link-local
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA fc00::/7
    if (normalized.startsWith('ff')) return true; // multicast
    return false;
  }

  return true;
}

export function normalizeSubmittedUrl(rawInput: string): {
  url: string;
  domain: string;
  hostname: string;
  isCustomDomain: boolean;
} {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 300) {
    throw new Error('Please enter a valid domain or public URL.');
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error('Invalid URL format. Example: yoursite.com or https://app.vercel.app');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS public URLs are allowed.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not supported.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    net.isIP(hostname) !== 0
  ) {
    throw new Error('Private addresses, localhost, and raw IP hosts are not allowed.');
  }

  if (!hostname.includes('.') || hostname.startsWith('.') || hostname.endsWith('.')) {
    throw new Error('Please provide a valid public domain name.');
  }

  const isPlatformSubdomain =
    ALLOWED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix)) ||
    (hostname === 'huggingface.co' && parsed.pathname.startsWith('/spaces/'));

  // Clean trailing slash on root path while preserving space subpaths
  const cleanPath =
    parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.replace(/\/+$/, '') : '';
  const cleanUrl = `${parsed.protocol}//${hostname}${parsed.port ? `:${parsed.port}` : ''}${cleanPath}`;
  const displayDomain = hostname === 'huggingface.co' && cleanPath
    ? `${hostname}${cleanPath}`
    : hostname.replace(/^www\./, '');

  return {
    url: cleanUrl,
    domain: displayDomain,
    hostname,
    isCustomDomain: !isPlatformSubdomain,
  };
}

async function assertPublicHost(hostname: string): Promise<void> {
  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('Blocked private or reserved IP address.');
    }
    return;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error('Could not resolve domain DNS records.');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Domain resolves to a private or restricted IP range.');
    }
  }
}

export async function safeFetchText(
  targetUrl: string,
  maxBytes = 512 * 1024,
  redirectsLeft = 2
): Promise<{ status: number; text: string; finalUrl: string }> {
  const parsed = new URL(targetUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Invalid URL scheme.');
  }

  await assertPublicHost(parsed.hostname);

  const response = await fetch(parsed.toString(), {
    method: 'GET',
    redirect: 'manual',
    signal: AbortSignal.timeout(5500),
    headers: {
      'User-Agent': 'varkyro-verifier/1.0 (+https://varkyro.online)',
      Accept: 'text/html,text/plain,application/xhtml+xml;q=0.9,*/*;q=0.8',
    },
  });

  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get('location');
    if (location && redirectsLeft > 0) {
      const nextUrl = new URL(location, parsed).toString();
      return safeFetchText(nextUrl, maxBytes, redirectsLeft - 1);
    }
    throw new Error('Too many redirects while fetching target URL.');
  }

  const reader = response.body?.getReader();
  if (!reader) {
    return { status: response.status, text: '', finalUrl: parsed.toString() };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        chunks.push(value.subarray(0, value.byteLength - (total - maxBytes)));
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
  }

  const decoder = new TextDecoder('utf-8', { fatal: false });
  const text = decoder.decode(Buffer.concat(chunks));
  return { status: response.status, text, finalUrl: parsed.toString() };
}

function escapeRegExp(val: string): string {
  return val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface ExtractedMetadata {
  title?: string;
  description?: string;
  faviconUrl?: string;
  ogImage?: string;
  internalLinks: Array<{ path: string; label: string }>;
}

export function extractSiteMetadata(html: string, baseUrl: string): ExtractedMetadata {
  const titleMatch = html.match(/<title[^>]*>([^<]{1,160})<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : undefined;

  const descMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']{1,300})["'][^>]*>/i) ||
    html.match(/<meta[^>]*content=["']([^"']{1,300})["'][^>]*name=["']description["'][^>]*>/i);
  const description = descMatch ? descMatch[1].replace(/\s+/g, ' ').trim() : undefined;

  const ogMatch =
    html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']{1,400})["'][^>]*>/i) ||
    html.match(/<meta[^>]*content=["']([^"']{1,400})["'][^>]*property=["']og:image["'][^>]*>/i);

  let ogImage: string | undefined;
  if (ogMatch) {
    try {
      const resolved = new URL(ogMatch[1], baseUrl);
      if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
        ogImage = resolved.toString();
      }
    } catch {
      // ignore invalid url
    }
  }

  const iconMatch =
    html.match(/<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']{1,300})["'][^>]*>/i) ||
    html.match(/<link[^>]*href=["']([^"']{1,300})["'][^>]*rel=["'](?:shortcut )?icon["'][^>]*>/i);
  let faviconUrl: string | undefined;
  if (iconMatch) {
    try {
      const resolved = new URL(iconMatch[1], baseUrl);
      if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
        faviconUrl = resolved.toString();
      }
    } catch {
      // ignore
    }
  }

  const parsedBase = new URL(baseUrl);
  const internalLinks: Array<{ path: string; label: string }> = [];
  const seenPaths = new Set<string>(['/']);
  const linkRegex = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(html)) !== null && internalLinks.length < 30) {
    try {
      const resolved = new URL(match[1], parsedBase);
      if (resolved.hostname === parsedBase.hostname && (resolved.protocol === 'http:' || resolved.protocol === 'https:')) {
        const path = resolved.pathname || '/';
        if (!seenPaths.has(path) && !/\.(png|jpg|jpeg|svg|css|js|pdf|ico|webp)$/i.test(path)) {
          seenPaths.add(path);
          const label = match[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
          internalLinks.push({ path, label: label || path });
        }
      }
    } catch {
      // ignore malformed href
    }
  }

  return { title, description, faviconUrl, ogImage, internalLinks };
}

export async function performVerificationCheck(
  siteUrl: string,
  hostname: string,
  verificationCode: string
): Promise<{
  verified: boolean;
  method?: 'meta' | 'file' | 'dns';
  metadata?: ExtractedMetadata;
  reason?: string;
}> {
  const escapedCode = escapeRegExp(verificationCode);
  let extracted: ExtractedMetadata | undefined;

  // 1. Check HTML meta tag on target URL
  try {
    const res = await safeFetchText(siteUrl);
    if (res.status >= 200 && res.status < 400) {
      extracted = extractSiteMetadata(res.text, res.finalUrl);
      const metaPatternA = new RegExp(
        `<meta[^>]*name=["']varkyro-verify["'][^>]*content=["']${escapedCode}["'][^>]*>`,
        'i'
      );
      const metaPatternB = new RegExp(
        `<meta[^>]*content=["']${escapedCode}["'][^>]*name=["']varkyro-verify["'][^>]*>`,
        'i'
      );
      if (metaPatternA.test(res.text) || metaPatternB.test(res.text)) {
        return { verified: true, method: 'meta', metadata: extracted };
      }
    }
  } catch {
    // Continue to file & DNS checks
  }

  // 2. Check /varkyro-verify.txt
  try {
    const origin = new URL(siteUrl).origin;
    const fileRes = await safeFetchText(`${origin}/varkyro-verify.txt`, 16 * 1024);
    if (fileRes.status >= 200 && fileRes.status < 300 && fileRes.text.includes(verificationCode)) {
      return { verified: true, method: 'file', metadata: extracted };
    }
  } catch {
    // Continue to DNS check
  }

  // 3. Check DNS TXT record
  try {
    const txtRecords = await dns.resolveTxt(hostname);
    for (const chunks of txtRecords) {
      const joined = chunks.join('');
      if (joined.includes(verificationCode)) {
        return { verified: true, method: 'dns', metadata: extracted };
      }
    }
  } catch {
    // DNS lookup may fail if TXT record doesn't exist yet
  }

  return {
    verified: false,
    metadata: extracted,
    reason: 'Verification tag, file, or DNS TXT record not detected yet.',
  };
}

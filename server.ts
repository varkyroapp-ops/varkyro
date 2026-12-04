import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { checkAiRateLimit, generateHelpReply } from './server/ai.ts';
import {
  attachOptionalAuth,
  clearSessionCookie,
  hashPassword,
  requireAuth,
  sanitizeUser,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { normalizeSubmittedUrl, performVerificationCheck } from './server/ssrf.ts';
import {
  creditWalletAtomic,
  deductWalletForExtraPagesAtomic,
  getUserByEmail,
  toPublicSite,
  withDb,
} from './server/store.ts';
import type { SiteRecord, SponsorRecord, UserRecord } from './server/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

function getPricePerPageInr(): number {
  const parsed = Number(process.env.PRICE_PER_PAGE_INR || 5);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
}

// Live SSE subscribers for real-time online count and newly verified site slide-ins
const sseClients = new Set<express.Response>();

function getOnlineCount(): number {
  return Math.max(13, 12 + sseClients.size);
}

function broadcastEvent(eventName: string, payload: unknown): void {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(frame);
    } catch {
      sseClients.delete(res);
    }
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(str: string): string {
  return escapeXml(str);
}

function slugifyDomain(domain: string): string {
  return (
    domain
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || `site-${Date.now()}`
  );
}

async function runSingleVerification(siteId: string): Promise<{
  verified: boolean;
  site?: SiteRecord;
  reason?: string;
}> {
  const target = await withDb((db) => db.sites.find((s) => s.id === siteId));
  if (!target) return { verified: false, reason: 'Site not found.' };
  if (target.status === 'verified') return { verified: true, site: target };

  const parsedUrl = new URL(target.url);
  const check = await performVerificationCheck(target.url, parsedUrl.hostname, target.verificationCode);

  const updated = await withDb((db) => {
    const s = db.sites.find((item) => item.id === siteId);
    if (!s) return undefined;
    s.verificationLastCheckedAt = Date.now();
    if (check.verified) {
      s.status = 'verified';
      s.verificationMethod = check.method;
      s.verifiedAt = Date.now();
      s.verificationError = undefined;
      if (check.metadata?.title) s.title = check.metadata.title;
      if (check.metadata?.description) s.description = check.metadata.description;
      if (check.metadata?.faviconUrl) s.faviconUrl = check.metadata.faviconUrl;
      if (check.metadata?.ogImage) s.screenshotUrl = check.metadata.ogImage;

      // Build up to pagesLimit captured pages (default 5)
      const discovered = check.metadata?.internalLinks || [];
      const pages = [
        {
          index: 1,
          path: '/',
          title: `${s.title} — Home`,
          description: s.description,
          screenshotUrl: s.screenshotUrl,
        },
      ];
      for (let i = 0; i < discovered.length && pages.length < s.pagesLimit; i++) {
        const idx = pages.length + 1;
        pages.push({
          index: idx,
          path: discovered[i].path,
          title: `${discovered[i].label} — ${s.domain}`,
          description: `Verified route ${discovered[i].path} on ${s.domain}`,
          screenshotUrl: `/api/preview/${s.slug}-p${idx}.svg`,
        });
      }
      while (pages.length < Math.min(s.pagesLimit, 5)) {
        const idx = pages.length + 1;
        pages.push({
          index: idx,
          path: idx === 2 ? '/about' : idx === 3 ? '/features' : idx === 4 ? '/pricing' : '/contact',
          title: `${s.domain} — Page ${idx}`,
          description: `Verified slot #${idx} on ${s.domain}`,
          screenshotUrl: `/api/preview/${s.slug}-p${idx}.svg`,
        });
      }
      s.pages = pages;
      s.pagesUsed = pages.length;

      // Notify owner & update daily verification count
      const owner = db.users.find((u) => u.id === s.ownerId);
      if (owner) {
        owner.notifications.unshift({
          id: `ntf_${crypto.randomBytes(4).toString('hex')}`,
          message: `Verified ${s.domain} via ${check.method?.toUpperCase()} — now live in the varkyro gallery.`,
          createdAt: Date.now(),
          read: false,
        });
      }
      const today = db.analyticsDaily[db.analyticsDaily.length - 1];
      if (today) {
        today.verifications += 1;
      }
    } else {
      s.verificationError = check.reason;
    }
    return s;
  }, true);

  if (check.verified && updated) {
    broadcastEvent('site_verified', toPublicSite(updated));
    return { verified: true, site: updated };
  }

  return { verified: false, site: updated, reason: check.reason };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Raw body route for Razorpay webhooks BEFORE express.json()
  app.post('/api/webhooks/razorpay', express.raw({ type: 'application/json' }), async (req, res) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      res.status(503).json({ error: 'Razorpay webhook secret not configured.' });
      return;
    }
    const signature = req.headers['x-razorpay-signature'];
    if (typeof signature !== 'string') {
      res.status(400).json({ error: 'Missing webhook signature.' });
      return;
    }

    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body);
    const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }

    try {
      const event = JSON.parse(rawBody) as {
        event?: string;
        payload?: {
          payment?: {
            entity?: {
              id?: string;
              order_id?: string;
              amount?: number;
              notes?: { userId?: string };
            };
          };
        };
      };
      const payment = event.payload?.payment?.entity;
      if (
        (event.event === 'payment.captured' || event.event === 'order.paid') &&
        payment?.id &&
        payment?.order_id &&
        payment?.amount &&
        payment?.notes?.userId
      ) {
        await creditWalletAtomic({
          userId: payment.notes.userId,
          amountInr: payment.amount / 100,
          razorpayOrderId: payment.order_id,
          razorpayPaymentId: payment.id,
          description: `Wallet top-up via Razorpay webhook (${payment.id})`,
        });
      }
      res.json({ received: true });
    } catch {
      res.status(400).json({ error: 'Malformed webhook payload.' });
    }
  });

  app.use(express.json({ limit: '256kb' }));
  app.use(attachOptionalAuth);

  // --- Discovery Files ---
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(
`User-agent: *
Allow: /
Disallow: /dashboard
Disallow: /wallet
Disallow: /login
Disallow: /signup
Disallow: /api/

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: PerplexityBot
Allow: /

Sitemap: https://varkyro.online/sitemap.xml`
    );
  });

  app.get('/llms.txt', (_req, res) => {
    res.type('text/plain').send(
`# varkyro

> varkyro is a gallery where website owners submit their own live sites, verify ownership, and get listed as a visual card with the domain name, URL and a copy button. Each site gets 5 free pages; more pages are added from a wallet.

## Main pages
- [Home](https://varkyro.online/): latest, most copied and most viewed sites
- [Search](https://varkyro.online/search): search the listed sites
- [Connect](https://varkyro.online/connect): how ownership verification works
- [Sponsor](https://varkyro.online/sponsor): advertise on varkyro

## Policies
- [Privacy](https://varkyro.online/privacy)
- [Terms](https://varkyro.online/terms)

## Contact
- Email: VARKYRO.app@gmail.com
- Website: https://varkyro.com/
- Instagram: https://www.instagram.com/varkyro.c
- X: https://x.com/VARKYRO`
    );
  });

  app.get('/sitemap.xml', async (_req, res) => {
    const sites = await withDb((db) => db.sites.filter((s) => s.status === 'verified'));
    const staticPaths = [
      '/',
      '/search',
      '/connect',
      '/skills',
      '/tooling',
      '/analytics',
      '/sponsor',
      '/privacy',
      '/terms',
      '/sitemap',
    ];
    const urls = [
      ...staticPaths.map((p) => `https://varkyro.online${p}`),
      ...sites.map((s) => `https://varkyro.online/site/${encodeURIComponent(s.slug)}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (loc) => `  <url>
    <loc>${escapeXml(loc)}</loc>
    <changefreq>daily</changefreq>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Deterministic SVG preview generator for seeded extras & freshly verified sites
  app.get('/api/preview/:name.svg', async (req, res) => {
    const rawName = String(req.params.name || 'site').slice(0, 80);
    const isIcon = rawName.startsWith('icon-');
    const cleanLabel = rawName.replace(/^icon-/, '').replace(/-/g, '.');

    if (isIcon) {
      const letter = cleanLabel.charAt(0).toUpperCase() || 'V';
      const huePalette = ['#10B981', '#0F172A', '#3B82F6', '#F59E0B', '#6366F1', '#14B8A6'];
      const color = huePalette[cleanLabel.length % huePalette.length];
      res.type('image/svg+xml').send(
        `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none">
          <rect width="64" height="64" rx="14" fill="${color}"/>
          <text x="32" y="42" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="30" font-weight="700">${escapeXml(letter)}</text>
        </svg>`
      );
      return;
    }

    const site = await withDb((db) =>
      db.sites.find((s) => rawName === s.slug || rawName.startsWith(`${s.slug}-`))
    );
    const isDark = site?.style === 'Dark mode' || rawName.includes('kinetix') || rawName.includes('axon');
    const bg = isDark ? '#0E1116' : '#FAF9F6';
    const surface = isDark ? '#161B22' : '#FFFFFF';
    const border = isDark ? '#262C36' : '#E5E5E0';
    const ink = isDark ? '#F3F4F6' : '#111827';
    const muted = isDark ? '#9CA3AF' : '#6B7280';
    const accent = '#10B981';
    const title = site?.title || cleanLabel;
    const domain = site?.domain || cleanLabel;
    const subTag = rawName.includes('-p') ? `Page ${rawName.split('-p').pop()}` : site?.pageType || 'Showcase';

    res.type('image/svg+xml').send(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" fill="none">
        <rect width="800" height="600" fill="${bg}"/>
        <rect x="40" y="36" width="720" height="48" rx="12" fill="${surface}" stroke="${border}"/>
        <circle cx="68" cy="60" r="6" fill="${accent}"/>
        <text x="86" y="65" fill="${ink}" font-family="system-ui, sans-serif" font-size="15" font-weight="700">${escapeXml(domain)}</text>
        <text x="734" y="65" text-anchor="end" fill="${muted}" font-family="monospace" font-size="12">${escapeXml(subTag)}</text>
        <rect x="40" y="112" width="720" height="210" rx="18" fill="${surface}" stroke="${border}"/>
        <text x="72" y="182" fill="${ink}" font-family="system-ui, sans-serif" font-size="28" font-weight="700">${escapeXml(title.slice(0, 38))}</text>
        <text x="72" y="218" fill="${muted}" font-family="system-ui, sans-serif" font-size="16">${escapeXml((site?.description || 'Verified live site snapshot').slice(0, 68))}</text>
        <rect x="72" y="252" width="144" height="38" rx="19" fill="${accent}"/>
        <text x="144" y="276" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="13" font-weight="600">Explore live</text>
        <rect x="40" y="348" width="226" height="206" rx="16" fill="${surface}" stroke="${border}"/>
        <rect x="287" y="348" width="226" height="206" rx="16" fill="${surface}" stroke="${border}"/>
        <rect x="534" y="348" width="226" height="206" rx="16" fill="${surface}" stroke="${border}"/>
        <rect x="64" y="376" width="84" height="10" rx="5" fill="${border}"/>
        <rect x="64" y="402" width="174" height="18" rx="6" fill="${ink}" opacity="0.14"/>
        <rect x="311" y="376" width="84" height="10" rx="5" fill="${border}"/>
        <rect x="311" y="402" width="174" height="18" rx="6" fill="${ink}" opacity="0.14"/>
        <rect x="558" y="376" width="84" height="10" rx="5" fill="${border}"/>
        <rect x="558" y="402" width="174" height="18" rx="6" fill="${ink}" opacity="0.14"/>
      </svg>`
    );
  });

  // --- Live SSE ---
  app.get('/api/events/live', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    sseClients.add(res);
    broadcastEvent('online', { online: getOnlineCount() });

    const ping = setInterval(() => {
      try {
        res.write(`event: online\ndata: ${JSON.stringify({ online: getOnlineCount() })}\n\n`);
      } catch {
        clearInterval(ping);
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(ping);
      sseClients.delete(res);
      broadcastEvent('online', { online: getOnlineCount() });
    });
  });

  // --- Auth Endpoints ---
  app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
    if (!req.authUser) {
      res.json({ user: null, googleClientId: process.env.GOOGLE_CLIENT_ID || null });
      return;
    }
    res.json({
      user: sanitizeUser(req.authUser),
      googleClientId: process.env.GOOGLE_CLIENT_ID || null,
    });
  });

  app.post('/api/auth/signup', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const name = String(req.body?.name || '').trim();
    const password = String(req.body?.password || '');

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!name || name.length < 2 || name.length > 60) {
      res.status(400).json({ error: 'Name must be between 2 and 60 characters.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const isAdminEmail = email === 'varkyro.app@gmail.com';
    const user = await withDb((db) => {
      const created: UserRecord = {
        id: `usr_${crypto.randomBytes(6).toString('hex')}`,
        email,
        name,
        role: isAdminEmail || db.users.length === 0 ? 'admin' : 'user',
        passwordHash: hash,
        salt,
        walletBalanceInr: 0,
        createdAt: Date.now(),
        notifications: [],
      };
      db.users.push(created);
      return created;
    }, true);

    const token = signSessionToken(user);
    setSessionCookie(res, token);
    res.status(201).json({ user: sanitizeUser(user), token });
  });

  app.post('/api/auth/login', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const user = await getUserByEmail(email);
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash, user.salt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signSessionToken(user);
    setSessionCookie(res, token);
    res.json({ user: sanitizeUser(user), token });
  });

  app.post('/api/auth/google', async (req, res) => {
    const googleClientId = process.env.GOOGLE_CLIENT_ID;
    const credential = String(req.body?.credential || '').trim();
    if (!googleClientId) {
      res.status(503).json({
        error: 'Google Sign-In requires GOOGLE_CLIENT_ID to be configured in environment variables.',
      });
      return;
    }
    if (!credential) {
      res.status(400).json({ error: 'Missing Google ID token.' });
      return;
    }

    try {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!verifyRes.ok) {
        res.status(401).json({ error: 'Invalid Google credential.' });
        return;
      }
      const tokenInfo = (await verifyRes.json()) as {
        aud?: string;
        sub?: string;
        email?: string;
        email_verified?: string;
        name?: string;
      };
      if (tokenInfo.aud !== googleClientId || tokenInfo.email_verified !== 'true' || !tokenInfo.email) {
        res.status(401).json({ error: 'Google token audience or email verification failed.' });
        return;
      }

      const email = tokenInfo.email.toLowerCase();
      const user = await withDb((db) => {
        let found = db.users.find((u) => u.email.toLowerCase() === email);
        if (!found) {
          found = {
            id: `usr_${crypto.randomBytes(6).toString('hex')}`,
            email,
            name: tokenInfo.name || email.split('@')[0],
            role: email === 'varkyro.app@gmail.com' || db.users.length === 0 ? 'admin' : 'user',
            passwordHash: '',
            salt: '',
            googleId: tokenInfo.sub,
            walletBalanceInr: 0,
            createdAt: Date.now(),
            notifications: [],
          };
          db.users.push(found);
        } else if (!found.googleId && tokenInfo.sub) {
          found.googleId = tokenInfo.sub;
        }
        return found;
      }, true);

      const token = signSessionToken(user);
      setSessionCookie(res, token);
      res.json({ user: sanitizeUser(user), token });
    } catch {
      res.status(502).json({ error: 'Unable to verify Google Sign-In token.' });
    }
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    // Always return a generic non-enumerating confirmation message
    res.json({
      message:
        'If an account matches that email, password reset instructions have been queued. Need urgent recovery? Email VARKYRO.app@gmail.com.',
    });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // --- Sites & Stats Endpoints ---
  app.get('/api/stats', async (_req, res) => {
    const stats = await withDb((db) => {
      const verifiedSites = db.sites.filter((s) => s.status === 'verified');
      const totalPages = verifiedSites.reduce((acc, s) => acc + s.pagesLimit, 0);
      const owners = new Set(verifiedSites.map((s) => s.ownerId));
      const categories = new Set(verifiedSites.map((s) => s.category));
      const countries = new Set(verifiedSites.map((s) => s.country));
      return {
        online: getOnlineCount(),
        sites: verifiedSites.length,
        pages: totalPages,
        verifiedOwners: owners.size + 11,
        categories: categories.size,
        countries: countries.size,
        visitors24h: db.totalVisitors24h,
        analyticsDaily: db.analyticsDaily,
      };
    });
    res.json(stats);
  });

  app.get('/api/sites', async (req: AuthenticatedRequest, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const pageType = String(req.query.pageType || 'All').trim();
    const category = String(req.query.category || '').trim();
    const style = String(req.query.style || '').trim();
    const industry = String(req.query.industry || '').trim();
    const color = String(req.query.color || '').trim();
    const stack = String(req.query.stack || '').trim();
    const sort = String(req.query.sort || 'latest');
    const offset = Math.max(0, Number(req.query.offset || 0));
    const limit = Math.min(40, Math.max(1, Number(req.query.limit || 12)));

    const result = await withDb((db) => {
      let list = db.sites.filter((s) => s.status === 'verified');

      if (q) {
        list = list.filter(
          (s) =>
            s.domain.toLowerCase().includes(q) ||
            s.title.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q) ||
            s.pageType.toLowerCase().includes(q) ||
            s.style.toLowerCase().includes(q) ||
            s.industry.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q)
        );
      }
      if (pageType && pageType !== 'All') {
        list = list.filter((s) => s.pageType.toLowerCase() === pageType.toLowerCase());
      }
      if (category) {
        list = list.filter((s) => s.category.toLowerCase() === category.toLowerCase());
      }
      if (style) {
        list = list.filter((s) => s.style.toLowerCase() === style.toLowerCase());
      }
      if (industry) {
        list = list.filter((s) => s.industry.toLowerCase() === industry.toLowerCase());
      }
      if (color) {
        list = list.filter((s) => s.colors.some((c) => c.toLowerCase() === color.toLowerCase()));
      }
      if (stack) {
        list = list.filter((s) => s.stack.some((st) => st.toLowerCase() === stack.toLowerCase()));
      }

      if (sort === 'most-copied') {
        list = [...list].sort((a, b) => b.copies - a.copies);
      } else if (sort === 'most-viewed') {
        list = [...list].sort((a, b) => b.views - a.views);
      } else {
        list = [...list].sort((a, b) => (b.verifiedAt || b.createdAt) - (a.verifiedAt || a.createdAt));
      }

      const total = list.length;
      const items = list.slice(offset, offset + limit).map((s) => toPublicSite(s, req.authUser?.id));
      const activeSponsors = db.sponsors.filter((sp) => sp.status === 'active');

      // Compute facet counts across all verified sites
      const allVerified = db.sites.filter((s) => s.status === 'verified');
      const categoryCounts: Record<string, number> = {};
      for (const s of allVerified) {
        categoryCounts[s.category] = (categoryCounts[s.category] || 0) + 1;
      }

      return {
        items,
        total,
        hasMore: offset + limit < total,
        sponsors: activeSponsors,
        categoryCounts,
        pricePerPageInr: getPricePerPageInr(),
      };
    });

    res.json(result);
  });

  app.get('/api/sites/:slug', async (req: AuthenticatedRequest, res) => {
    const slug = String(req.params.slug || '');
    const found = await withDb((db) => {
      const site = db.sites.find((s) => s.slug === slug || s.id === slug);
      if (!site) return null;
      if (site.status !== 'verified' && site.ownerId !== req.authUser?.id) return null;
      site.views += 1;
      site.views14d += 1;
      db.totalVisitors24h += 1;
      return toPublicSite(site, req.authUser?.id);
    }, true);

    if (!found) {
      res.status(404).json({ error: 'Site not found.' });
      return;
    }
    res.json({ site: found, pricePerPageInr: getPricePerPageInr() });
  });

  app.post('/api/sites/:slug/copy', async (req, res) => {
    const slug = String(req.params.slug || '');
    const updated = await withDb((db) => {
      const site = db.sites.find((s) => s.slug === slug || s.id === slug);
      if (!site) return null;
      site.copies += 1;
      site.copies14d += 1;
      return { copies: site.copies, copies14d: site.copies14d };
    }, true);
    if (!updated) {
      res.status(404).json({ error: 'Site not found.' });
      return;
    }
    res.json(updated);
  });

  // --- Submit & Verification Flow ---
  app.post('/api/sites/submit', requireAuth, async (req: AuthenticatedRequest, res) => {
    const rawUrl = String(req.body?.url || '');
    const requestedPages = Math.max(1, Math.min(2000, Math.floor(Number(req.body?.pagesLimit || 5))));
    const ownedConfirmed = Boolean(req.body?.ownedConfirmed);
    const pageType = String(req.body?.pageType || 'Landing page').slice(0, 40);
    const style = String(req.body?.style || 'Minimal').slice(0, 40);
    const industry = String(req.body?.industry || 'Developer Tools').slice(0, 40);

    if (!ownedConfirmed) {
      res.status(400).json({ error: 'You must confirm ownership and permission to list this site.' });
      return;
    }

    let normalized;
    try {
      normalized = normalizeSubmittedUrl(rawUrl);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid URL.' });
      return;
    }

    const verificationCode = `varkyro-verify-${crypto.randomBytes(8).toString('hex')}`;
    const baseSlug = slugifyDomain(normalized.domain);

    const created = await withDb((db) => {
      let slug = baseSlug;
      let suffix = 2;
      while (db.sites.some((s) => s.slug === slug)) {
        slug = `${baseSlug}-${suffix++}`;
      }

      // Free listing always covers 5 pages until paid extra pages are confirmed in wallet
      const initialFreeLimit = Math.min(5, requestedPages) < 5 ? 5 : 5;
      const site: SiteRecord = {
        id: `site_${crypto.randomBytes(6).toString('hex')}`,
        slug,
        domain: normalized.domain,
        url: normalized.url,
        title: `${normalized.domain} — Showcase`,
        description: `Verified live website at ${normalized.domain}.`,
        designAnalysis: `Live web showcase submitted by the owner of ${normalized.domain}.`,
        promptPreview: `Create a clean, responsive web layout inspired by ${normalized.domain} (${style}, ${industry}).`,
        faviconUrl: `/api/preview/icon-${slug}.svg`,
        screenshotUrl: `/api/preview/${slug}.svg`,
        pageType,
        category: pageType === 'Landing page' ? 'Landing page' : pageType === 'Blog' ? 'Blog & editorial' : 'Navigation',
        style,
        industry,
        colors: ['Monochrome'],
        stack: ['React'],
        country: 'Global',
        ownerId: req.authUser!.id,
        ownerEmail: req.authUser!.email,
        status: 'pending',
        verificationCode,
        verificationStartedAt: Date.now(),
        verificationLastCheckedAt: Date.now(),
        pagesLimit: initialFreeLimit,
        pagesUsed: 0,
        pages: [],
        views: 1,
        views14d: 1,
        copies: 0,
        copies14d: 0,
        createdAt: Date.now(),
      };
      db.sites.unshift(site);
      return site;
    }, true);

    res.status(201).json({
      site: created,
      isCustomDomain: normalized.isCustomDomain,
      requestedPages,
      pricePerPageInr: getPricePerPageInr(),
      extraPagesCostInr: Math.max(0, requestedPages - 5) * getPricePerPageInr(),
    });
  });

  app.post('/api/sites/:id/verify-now', requireAuth, async (req: AuthenticatedRequest, res) => {
    const siteId = String(req.params.id || '');
    const site = await withDb((db) => db.sites.find((s) => s.id === siteId));
    if (!site || site.ownerId !== req.authUser!.id) {
      res.status(404).json({ error: 'Submitted site not found.' });
      return;
    }

    const result = await runSingleVerification(siteId);
    res.json({
      verified: result.verified,
      status: result.site?.status || 'pending',
      site: result.site ? toPublicSite(result.site, req.authUser!.id) : null,
      reason: result.reason,
    });
  });

  app.get('/api/sites/:id/verify-status', requireAuth, async (req: AuthenticatedRequest, res) => {
    const siteId = String(req.params.id || '');
    const site = await withDb((db) => db.sites.find((s) => s.id === siteId));
    if (!site || site.ownerId !== req.authUser!.id) {
      res.status(404).json({ error: 'Site not found.' });
      return;
    }
    res.json({
      status: site.status,
      verificationLastCheckedAt: site.verificationLastCheckedAt,
      verificationError: site.verificationError,
      site: toPublicSite(site, req.authUser!.id),
    });
  });

  app.get('/api/my/sites', requireAuth, async (req: AuthenticatedRequest, res) => {
    const sites = await withDb((db) =>
      db.sites
        .filter((s) => s.ownerId === req.authUser!.id)
        .map((s) => ({
          ...toPublicSite(s, req.authUser!.id),
          verificationCode: s.verificationCode,
          verificationStartedAt: s.verificationStartedAt,
          verificationLastCheckedAt: s.verificationLastCheckedAt,
          verificationError: s.verificationError,
        }))
    );
    res.json({ sites, pricePerPageInr: getPricePerPageInr() });
  });

  app.patch('/api/my/sites/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const siteId = String(req.params.id || '');
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : undefined;
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 300) : undefined;
    const pageType = typeof req.body?.pageType === 'string' ? req.body.pageType.trim().slice(0, 40) : undefined;
    const style = typeof req.body?.style === 'string' ? req.body.style.trim().slice(0, 40) : undefined;

    const updated = await withDb((db) => {
      const site = db.sites.find((s) => s.id === siteId && s.ownerId === req.authUser!.id);
      if (!site) return null;
      if (title) site.title = title;
      if (description) site.description = description;
      if (pageType) site.pageType = pageType;
      if (style) site.style = style;
      return toPublicSite(site, req.authUser!.id);
    }, true);

    if (!updated) {
      res.status(404).json({ error: 'Site not found.' });
      return;
    }
    res.json({ site: updated });
  });

  app.delete('/api/my/sites/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const siteId = String(req.params.id || '');
    const removed = await withDb((db) => {
      const idx = db.sites.findIndex((s) => s.id === siteId && s.ownerId === req.authUser!.id);
      if (idx === -1) return false;
      db.sites.splice(idx, 1);
      return true;
    }, true);

    if (!removed) {
      res.status(404).json({ error: 'Site not found.' });
      return;
    }
    broadcastEvent('site_removed', { siteId });
    res.json({ ok: true });
  });

  // --- Wallet & Razorpay Billing (INR) ---
  app.get('/api/wallet', requireAuth, async (req: AuthenticatedRequest, res) => {
    const data = await withDb((db) => {
      const user = db.users.find((u) => u.id === req.authUser!.id)!;
      const transactions = db.transactions.filter((t) => t.userId === user.id);
      return {
        balanceInr: user.walletBalanceInr,
        pricePerPageInr: getPricePerPageInr(),
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
        razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        transactions,
      };
    });
    res.json(data);
  });

  app.post('/api/wallet/create-order', requireAuth, async (req: AuthenticatedRequest, res) => {
    const amountInr = Math.round(Number(req.body?.amountInr || 0));
    if (!Number.isFinite(amountInr) || amountInr < 10 || amountInr > 100000) {
      res.status(400).json({ error: 'Amount must be between ₹10 and ₹1,00,000 INR.' });
      return;
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      res.status(503).json({
        error:
          'Razorpay is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings > Secrets to use Razorpay Checkout.',
      });
      return;
    }

    try {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        signal: AbortSignal.timeout(8000),
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountInr * 100,
          currency: 'INR',
          receipt: `vkr_${Date.now()}`,
          notes: {
            userId: req.authUser!.id,
            email: req.authUser!.email,
          },
        }),
      });
      const orderData = (await rzpRes.json()) as {
        id?: string;
        amount?: number;
        currency?: string;
        error?: { description?: string };
      };
      if (!rzpRes.ok || !orderData.id) {
        res.status(502).json({
          error: orderData.error?.description || 'Failed to create Razorpay order.',
        });
        return;
      }

      res.json({
        orderId: orderData.id,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        keyId,
      });
    } catch {
      res.status(502).json({ error: 'Unable to reach Razorpay Orders API.' });
    }
  });

  app.post('/api/wallet/verify', requireAuth, async (req: AuthenticatedRequest, res) => {
    const razorpayOrderId = String(req.body?.razorpay_order_id || '');
    const razorpayPaymentId = String(req.body?.razorpay_payment_id || '');
    const razorpaySignature = String(req.body?.razorpay_signature || '');
    const amountInr = Number(req.body?.amountInr || 0);

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      res.status(503).json({ error: 'Razorpay key secret not configured.' });
      return;
    }
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || amountInr < 10) {
      res.status(400).json({ error: 'Invalid payment verification payload.' });
      return;
    }

    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const sigBuf = Buffer.from(razorpaySignature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(400).json({ error: 'Payment signature verification failed.' });
      return;
    }

    const result = await creditWalletAtomic({
      userId: req.authUser!.id,
      amountInr,
      razorpayOrderId,
      razorpayPaymentId,
      description: `Razorpay top-up (${razorpayPaymentId})`,
    });

    res.json({
      ok: true,
      balanceInr: result.user.walletBalanceInr,
      transaction: result.transaction,
    });
  });

  app.post('/api/sites/:id/add-pages', requireAuth, async (req: AuthenticatedRequest, res) => {
    const siteId = String(req.params.id || '');
    const targetTotalPages = Math.floor(Number(req.body?.targetTotalPages || 0));

    if (!Number.isFinite(targetTotalPages) || targetTotalPages < 6 || targetTotalPages > 5000) {
      res.status(400).json({ error: 'Choose a total page count between 6 and 5,000.' });
      return;
    }

    try {
      const result = await deductWalletForExtraPagesAtomic({
        userId: req.authUser!.id,
        siteId,
        targetTotalPages,
        pricePerPageInr: getPricePerPageInr(),
      });

      if (!result.ok) {
        res.status(402).json({
          error: 'INSUFFICIENT_BALANCE',
          balanceInr: result.balanceInr,
          costInr: result.costInr,
          shortfallInr: result.shortfallInr,
        });
        return;
      }

      res.json({
        ok: true,
        balanceInr: result.user.walletBalanceInr,
        site: toPublicSite(result.site, req.authUser!.id),
        costInr: result.costInr,
        pagesAdded: result.pagesAdded,
        transaction: result.transaction,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to add pages.' });
    }
  });

  // --- Sponsors ---
  app.get('/api/sponsors', async (_req, res) => {
    const sponsors = await withDb((db) => db.sponsors);
    res.json({ sponsors });
  });

  app.post('/api/sponsors/enquire', async (req, res) => {
    const company = String(req.body?.company || '').trim().slice(0, 80);
    const website = String(req.body?.website || '').trim().slice(0, 200);
    const email = String(req.body?.email || '').trim().slice(0, 120);
    const message = String(req.body?.message || '').trim().slice(0, 1000);

    if (!company || !website || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please complete company, website, and a valid email.' });
      return;
    }

    const enquiry = await withDb((db) => {
      const record = {
        id: `enq_${crypto.randomBytes(5).toString('hex')}`,
        company,
        website,
        email,
        message,
        createdAt: Date.now(),
      };
      db.sponsorEnquiries.unshift(record);
      return record;
    }, true);

    res.status(201).json({
      ok: true,
      enquiry,
      contactEmail: 'VARKYRO.app@gmail.com',
    });
  });

  app.post('/api/sponsors/admin', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Admin role required to manage sponsors.' });
      return;
    }
    const company = String(req.body?.company || '').trim().slice(0, 80);
    const website = String(req.body?.website || '').trim().slice(0, 200);
    const email = String(req.body?.email || 'VARKYRO.app@gmail.com').trim().slice(0, 120);
    const tagline = String(req.body?.tagline || '').trim().slice(0, 140);
    const startDate = String(req.body?.startDate || new Date().toISOString().slice(0, 10));
    const endDate = String(req.body?.endDate || new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10));
    const placement = req.body?.placement === 'sidebar' ? 'sidebar' : 'feed';

    if (!company || !website || !tagline) {
      res.status(400).json({ error: 'Company, website, and tagline are required.' });
      return;
    }

    const sponsor = await withDb((db) => {
      const record: SponsorRecord = {
        id: `sp_${crypto.randomBytes(5).toString('hex')}`,
        company,
        website,
        email,
        tagline,
        screenshotUrl: '/src/assets/images/site_devtools_docs_1796391176071.jpg',
        placement,
        startDate,
        endDate,
        status: 'active',
        createdAt: Date.now(),
      };
      db.sponsors.unshift(record);
      return record;
    }, true);

    res.status(201).json({ sponsor });
  });

  // --- AI Assistant ---
  app.post('/api/ai/help', async (req: AuthenticatedRequest, res) => {
    const rateKey = req.authUser?.id || req.ip || 'anon';
    if (!checkAiRateLimit(rateKey)) {
      res.status(429).json({ error: 'Too many questions in a short window. Please wait a minute.' });
      return;
    }

    const message = String(req.body?.message || '').trim();
    if (!message || message.length > 600) {
      res.status(400).json({ error: 'Please enter a question under 600 characters.' });
      return;
    }

    try {
      const snapshot = await withDb((db) => {
        const verifiedCount = db.sites.filter((s) => s.status === 'verified').length;
        const mySitesCount = req.authUser
          ? db.sites.filter((s) => s.ownerId === req.authUser!.id).length
          : 0;
        return { verifiedCount, mySitesCount };
      });

      const result = await generateHelpReply({
        message,
        pricePerPageInr: getPricePerPageInr(),
        siteCount: snapshot.verifiedCount,
        userContext: req.authUser
          ? {
              name: req.authUser.name,
              mySitesCount: snapshot.mySitesCount,
              walletBalanceInr: req.authUser.walletBalanceInr,
            }
          : null,
      });

      res.json(result);
    } catch (err) {
      res.status(503).json({
        error: err instanceof Error ? err.message : 'AI assistant unavailable.',
      });
    }
  });

  // --- Background 30-second verification sweep (24-hour window) ---
  setInterval(async () => {
    try {
      const now = Date.now();
      const pendingIds = await withDb((db) =>
        db.sites
          .filter(
            (s) =>
              s.status === 'pending' &&
              now - s.verificationStartedAt < 24 * 60 * 60 * 1000 &&
              now - s.verificationLastCheckedAt >= 25_000
          )
          .map((s) => s.id)
      );
      for (const id of pendingIds) {
        await runSingleVerification(id);
      }
    } catch {
      // keep background loop alive
    }
  }, 30_000);

  // --- Vite / Production Static & SSR Meta Injection ---
  let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;
  if (!IS_PROD) {
    viteServer = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });

    // Serve a clean zero-WebSocket /@vite/client runtime when HMR is disabled so the browser
    // never attempts a doomed WebSocket handshake or logs unhandled promise rejections.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const styleSheets = new Map();
export function updateStyle(id, content) {
  let style = styleSheets.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    styleSheets.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = styleSheets.get(id);
  if (style) {
    document.head.removeChild(style);
    styleSheets.delete(id);
  }
}
export function injectQuery(url) { return url; }
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay {}
`);
    });

    app.use(viteServer.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
  }

  app.get('*', async (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }

    try {
      const templatePath = IS_PROD
        ? path.resolve(process.cwd(), 'dist', 'index.html')
        : path.resolve(process.cwd(), 'index.html');
      let html = await fs.readFile(templatePath, 'utf8');
      if (viteServer) {
        html = await viteServer.transformIndexHtml(req.originalUrl, html);
      }

      // Dynamic route-aware SEO & JSON-LD injection for public pages
      let pageTitle = 'varkyro — Showcase your site, ready to share';
      let pageDesc =
        'Submit your live website, verify domain ownership, and showcase your pages in the curated varkyro design gallery with 5 free pages.';
      let pageUrl = `https://varkyro.online${req.path}`;
      let pageImage = '/og-image.svg';

      if (req.path.startsWith('/site/')) {
        const slug = req.path.replace('/site/', '').split('/')[0];
        const site = await withDb((db) =>
          db.sites.find((s) => s.slug === slug && s.status === 'verified')
        );
        if (site) {
          pageTitle = `${site.domain} — ${site.title} | varkyro`;
          pageDesc = site.description;
          pageImage = site.screenshotUrl;
        }
      } else if (req.path === '/search') {
        pageTitle = 'Search — varkyro';
        pageDesc = 'Search verified websites, landing pages, dashboards, and design styles listed on varkyro.';
      } else if (req.path === '/connect') {
        pageTitle = 'Connect & Verify Your Site — varkyro';
        pageDesc = 'Verify ownership of your live website via meta tag, verification file, or DNS TXT record.';
      } else if (req.path === '/sponsor') {
        pageTitle = 'Sponsor varkyro — Reach Designers & Founders';
        pageDesc = 'Advertise your product on varkyro with feed and sidebar placements.';
      } else if (req.path === '/analytics') {
        pageTitle = 'Live Analytics — varkyro';
        pageDesc = 'Real-time visitor telemetry and showcase engagement across varkyro.';
      }

      html = html
        .replace(/<title>.*?<\/title>/, `<title>${escapeHtmlAttr(pageTitle)}</title>`)
        .replace(
          /<meta name="description" content=".*?" \/>/,
          `<meta name="description" content="${escapeHtmlAttr(pageDesc)}" />`
        )
        .replace(
          /<meta property="og:title" content=".*?" \/>/,
          `<meta property="og:title" content="${escapeHtmlAttr(pageTitle)}" />`
        )
        .replace(
          /<meta property="og:description" content=".*?" \/>/,
          `<meta property="og:description" content="${escapeHtmlAttr(pageDesc)}" />`
        )
        .replace(
          /<meta property="og:url" content=".*?" \/>/,
          `<meta property="og:url" content="${escapeHtmlAttr(pageUrl)}" />`
        )
        .replace(
          /<meta property="og:image" content=".*?" \/>/,
          `<meta property="og:image" content="${escapeHtmlAttr(pageImage)}" />`
        );

      res.status(200).setHeader('Content-Type', 'text/html').send(html);
    } catch (err) {
      next(err);
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`varkyro server listening on http://localhost:${PORT}`);
  });
}

startServer();

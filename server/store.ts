import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  AnalyticsDailyPoint,
  DatabaseState,
  PublicSiteSummary,
  SitePageItem,
  SiteRecord,
  SponsorEnquiry,
  SponsorRecord,
  TransactionRecord,
  UserRecord,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'varkyro-db.json');

let writeQueue: Promise<void> = Promise.resolve();
let memoryCache: DatabaseState | null = null;

function buildSeedPages(domain: string, title: string, screenshotUrl: string): SitePageItem[] {
  return [
    {
      index: 1,
      path: '/',
      title: `${title} — Home`,
      description: `Primary showcase landing layout for ${domain}.`,
      screenshotUrl,
    },
    {
      index: 2,
      path: '/pricing',
      title: `${title} — Pricing`,
      description: `Clean pricing tier comparison matrix and FAQ.`,
      screenshotUrl: `/api/preview/${domain.replace(/[^a-z0-9]/gi, '-')}-pricing.svg`,
    },
    {
      index: 3,
      path: '/docs',
      title: `${title} — Documentation`,
      description: `Structured developer guides and quick-start references.`,
      screenshotUrl: `/api/preview/${domain.replace(/[^a-z0-9]/gi, '-')}-docs.svg`,
    },
    {
      index: 4,
      path: '/changelog',
      title: `${title} — Changelog`,
      description: `Chronological release notes and product updates.`,
      screenshotUrl: `/api/preview/${domain.replace(/[^a-z0-9]/gi, '-')}-changelog.svg`,
    },
    {
      index: 5,
      path: '/about',
      title: `${title} — Company`,
      description: `Team overview, principles, and contact surface.`,
      screenshotUrl: `/api/preview/${domain.replace(/[^a-z0-9]/gi, '-')}-about.svg`,
    },
  ];
}

function buildInitialAnalytics(): AnalyticsDailyPoint[] {
  const days: AnalyticsDailyPoint[] = [];
  const now = Date.now();
  const baseVisitors = [1180, 1340, 1290, 1510, 1680, 1490, 1820, 1940, 2110, 2040, 2290, 2410, 2380, 2640];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    const v = baseVisitors[13 - i];
    days.push({
      date: d.toISOString().slice(0, 10),
      visitors: v,
      pageviews: Math.round(v * 3.1),
      verifications: 4 + ((13 - i) % 5),
    });
  }
  return days;
}

function createInitialDb(): DatabaseState {
  const now = Date.now();
  const seededSites: SiteRecord[] = [
    {
      id: 'site_treasure',
      slug: 'treasure-finance',
      domain: 'treasure.finance',
      url: 'https://treasure.finance',
      title: 'Treasure — Modern Treasury Management',
      description: 'Real-time corporate liquidity dashboard and treasury operations landing experience.',
      designAnalysis:
        'A crisp Swiss grid pairs stark dark typography with a live liquidity curve card. Hairline 1px borders isolate metric blocks without heavy drop shadows, letting the emerald delta indicator anchor the eye.',
      promptPreview:
        'Design a minimalist fintech treasury landing page on an off-white canvas (#FAFAFA) with bold geometric headline typography, a right-aligned liquidity sparkline card, and 4 hairline feature cards underneath.',
      faviconUrl: '/api/preview/icon-treasure.svg',
      screenshotUrl: '/src/assets/images/site_fintech_landing_1796391174197.jpg',
      pageType: 'Landing page',
      category: 'Landing page',
      style: 'Minimal',
      industry: 'Fintech',
      colors: ['Alabaster', 'Emerald'],
      stack: ['Next.js', 'Tailwind'],
      country: 'United States',
      ownerId: 'seed_owner_1',
      ownerEmail: 'VARKYRO.app@gmail.com',
      status: 'verified',
      verificationCode: 'vkr_seed_treasure',
      verificationMethod: 'meta',
      verificationStartedAt: now - 86400000 * 12,
      verificationLastCheckedAt: now - 86400000 * 12,
      pagesLimit: 5,
      pagesUsed: 5,
      pages: buildSeedPages('treasure.finance', 'Treasure', '/src/assets/images/site_fintech_landing_1796391174197.jpg'),
      views: 412,
      views14d: 318,
      copies: 46,
      copies14d: 120,
      createdAt: now - 86400000 * 12,
      verifiedAt: now - 86400000 * 12,
      isSeed: true,
    },
    {
      id: 'site_cloudpulse',
      slug: 'cloudpulse-dev',
      domain: 'cloudpulse.dev',
      url: 'https://cloudpulse.dev',
      title: 'CloudPulse — Cluster Observability',
      description: 'High-density dark telemetry workspace for global API latency and cluster throughput.',
      designAnalysis:
        'Built on a deep obsidian #0B0D12 surface with tabular monospace numerals. Amber and emerald sparklines communicate cluster health at a glance while keeping sidebar chrome restrained.',
      promptPreview:
        'Create a dark-mode developer observability dashboard using #0B0D12 background, 1px #1F242D card borders, tabular monospace KPI tiles, and multi-series latency area charts.',
      faviconUrl: '/api/preview/icon-cloudpulse.svg',
      screenshotUrl: '/src/assets/images/site_ai_workspace_1796391178419.jpg',
      pageType: 'Dashboard',
      category: 'Navigation',
      style: 'Dark mode',
      industry: 'Developer Tools',
      colors: ['Obsidian', 'Emerald'],
      stack: ['React', 'Tailwind'],
      country: 'Germany',
      ownerId: 'seed_owner_1',
      ownerEmail: 'VARKYRO.app@gmail.com',
      status: 'verified',
      verificationCode: 'vkr_seed_cloudpulse',
      verificationMethod: 'dns',
      verificationStartedAt: now - 86400000 * 10,
      verificationLastCheckedAt: now - 86400000 * 10,
      pagesLimit: 5,
      pagesUsed: 5,
      pages: buildSeedPages('cloudpulse.dev', 'CloudPulse', '/src/assets/images/site_ai_workspace_1796391178419.jpg'),
      views: 538,
      views14d: 410,
      copies: 61,
      copies14d: 148,
      createdAt: now - 86400000 * 10,
      verifiedAt: now - 86400000 * 10,
      isSeed: true,
    },
    {
      id: 'site_architectura',
      slug: 'architectura-studio',
      domain: 'architectura.studio',
      url: 'https://architectura.studio',
      title: 'Architectura — Spatial Practice',
      description: 'Warm limestone architectural portfolio highlighting residential pavilions and monographs.',
      designAnalysis:
        'Uses generous architectural margins and 1px hairline column dividers on warm stone surfaces. Photography takes full visual priority with quiet numbered project captions.',
      promptPreview:
        'Build an architectural portfolio on a warm stone #F3F1EC background with crisp serif display headings, two-column asymmetric photography, and hairline grid rules.',
      faviconUrl: '/api/preview/icon-architectura.svg',
      screenshotUrl: '/src/assets/images/site_architect_studio_1796391176077.jpg',
      pageType: 'Portfolio',
      category: 'Landing page',
      style: 'Editorial',
      industry: 'Architecture',
      colors: ['Stone', 'Monochrome'],
      stack: ['Astro', 'Tailwind'],
      country: 'Switzerland',
      ownerId: 'seed_owner_1',
      ownerEmail: 'VARKYRO.app@gmail.com',
      status: 'verified',
      verificationCode: 'vkr_seed_architectura',
      verificationMethod: 'file',
      verificationStartedAt: now - 86400000 * 9,
      verificationLastCheckedAt: now - 86400000 * 9,
      pagesLimit: 5,
      pagesUsed: 5,
      pages: buildSeedPages('architectura.studio', 'Architectura', '/src/assets/images/site_architect_studio_1796391176077.jpg'),
      views: 289,
      views14d: 204,
      copies: 34,
      copies14d: 88,
      createdAt: now - 86400000 * 9,
      verifiedAt: now - 86400000 * 9,
      isSeed: true,
    },
    {
      id: 'site_audionic',
      slug: 'audionic-audio',
      domain: 'audionic.audio',
      url: 'https://audionic.audio',
      title: 'Audionic — Reference Monitors',
      description: 'Industrial hardware storefront showcasing studio monitors with precision technical specs.',
      designAnalysis:
        'Strict 4-column product grid on alabaster paper white. Uniform product photography and high-contrast ink buttons create immediate hardware authority without visual noise.',
      promptPreview:
        'Design an industrial audio e-commerce grid on crisp off-white with 4 equal product cards, technical spec lines, price in bold sans, and high-contrast solid black CTA buttons.',
      faviconUrl: '/api/preview/icon-audionic.svg',
      screenshotUrl: '/src/assets/images/site_commerce_audio_1796391175134.jpg',
      pageType: 'E-commerce',
      category: 'Search',
      style: 'Swiss',
      industry: 'Hardware',
      colors: ['Alabaster', 'Monochrome'],
      stack: ['Next.js', 'Tailwind'],
      country: 'Denmark',
      ownerId: 'seed_owner_1',
      ownerEmail: 'VARKYRO.app@gmail.com',
      status: 'verified',
      verificationCode: 'vkr_seed_audionic',
      verificationMethod: 'meta',
      verificationStartedAt: now - 86400000 * 8,
      verificationLastCheckedAt: now - 86400000 * 8,
      pagesLimit: 5,
      pagesUsed: 5,
      pages: buildSeedPages('audionic.audio', 'Audionic', '/src/assets/images/site_commerce_audio_1796391175134.jpg'),
      views: 345,
      views14d: 267,
      copies: 29,
      copies14d: 74,
      createdAt: now - 86400000 * 8,
      verifiedAt: now - 86400000 * 8,
      isSeed: true,
    },
    {
      id: 'site_dialogue',
      slug: 'thedialogue-press',
      domain: 'thedialogue.press',
      url: 'https://thedialogue.press',
      title: 'The Dialogue — Design & Culture',
      description: 'Independent digital design publication with broadsheet typography and issue archives.',
      designAnalysis:
        'Modern newspaper hierarchy using bold condensed masthead rules and structured three-column article teasers. Monochrome geometric collage offsets the strict textual rhythm.',
      promptPreview:
        'Create an editorial magazine homepage with a bold top masthead rule, uppercase issue headline, geometric monochrome art slot, and 3 bordered article cards.',
      faviconUrl: '/api/preview/icon-dialogue.svg',
      screenshotUrl: '/src/assets/images/site_editorial_journal_1796391176047.jpg',
      pageType: 'Blog',
      category: 'Blog & editorial',
      style: 'Editorial',
      industry: 'Publishing',
      colors: ['Alabaster', 'Monochrome'],
      stack: ['Astro', 'Tailwind'],
      country: 'United Kingdom',
      ownerId: 'seed_owner_1',
      ownerEmail: 'VARKYRO.app@gmail.com',
      status: 'verified',
      verificationCode: 'vkr_seed_dialogue',
      verificationMethod: 'file',
      verificationStartedAt: now - 86400000 * 7,
      verificationLastCheckedAt: now - 86400000 * 7,
      pagesLimit: 5,
      pagesUsed: 5,
      pages: buildSeedPages('thedialogue.press', 'The Dialogue', '/src/assets/images/site_editorial_journal_1796391176047.jpg'),
      views: 274,
      views14d: 196,
      copies: 22,
      copies14d: 61,
      createdAt: now - 86400000 * 7,
      verifiedAt: now - 86400000 * 7,
      isSeed: true,
    },
    {
      id: 'site_axon',
      slug: 'axon-cloud',
      domain: 'axon.cloud',
      url: 'https://axon.cloud',
      title: 'Axon — Unified API Infrastructure',
      description: 'Developer platform landing page featuring live SDK code preview and edge metrics.',
      designAnalysis:
        'Pairs an authoritative dark slate canvas with a subtle teal primary CTA and an interactive-style SDK snippet window. Three-column capability strip sits cleanly below the fold.',
      promptPreview:
        'Build a dark developer API platform hero with left-aligned value proposition, teal CTA pill, right-side code terminal preview, and 3-column infrastructure grid.',
      faviconUrl: '/api/preview/icon-axon.svg',
      screenshotUrl: '/src/assets/images/site_devtools_docs_1796391176071.jpg',
      pageType: 'Landing page',
      category: 'OG images',
      style: 'Dark mode',
      industry: 'Developer Tools',
      colors: ['Obsidian', 'Emerald'],
      stack: ['Vite', 'React'],
      country: 'India',
      ownerId: 'seed_owner_1',
      ownerEmail: 'VARKYRO.app@gmail.com',
      status: 'verified',
      verificationCode: 'vkr_seed_axon',
      verificationMethod: 'meta',
      verificationStartedAt: now - 86400000 * 5,
      verificationLastCheckedAt: now - 86400000 * 5,
      pagesLimit: 5,
      pagesUsed: 5,
      pages: buildSeedPages('axon.cloud', 'Axon', '/src/assets/images/site_devtools_docs_1796391176071.jpg'),
      views: 119,
      views14d: 119,
      copies: 6,
      copies14d: 120,
      createdAt: now - 86400000 * 5,
      verifiedAt: now - 86400000 * 5,
      isSeed: true,
    },
    {
      id: 'site_meridian',
      slug: 'meridian-ledger',
      domain: 'meridian.ledger.app',
      url: 'https://meridian.ledger.app',
      title: 'Meridian — Automated Bookkeeping',
      description: 'Minimalist accounting ledger interface with clean empty states and reconciliation rules.',
      designAnalysis:
        'Uses razor-sharp typographic contrast and generous cell padding in financial tables. Empty states guide first-time setup with a single focused import button.',
      promptPreview:
        'Design a clean financial ledger web app with tabular figures, muted status text, and structured empty states with 1px dashed containers.',
      faviconUrl: '/api/preview/icon-meridian.svg',
      screenshotUrl: '/api/preview/meridian-ledger.svg',
      pageType: 'Dashboard',
      category: 'Empty states',
      style: 'Minimal',
      industry: 'Fintech',
      colors: ['Alabaster', 'Monochrome'],
      stack: ['Next.js', 'Tailwind'],
      country: 'Canada',
      ownerId: 'seed_owner_1',
      ownerEmail: 'VARKYRO.app@gmail.com',
      status: 'verified',
      verificationCode: 'vkr_seed_meridian',
      verificationMethod: 'meta',
      verificationStartedAt: now - 86400000 * 4,
      verificationLastCheckedAt: now - 86400000 * 4,
      pagesLimit: 5,
      pagesUsed: 5,
      pages: buildSeedPages('meridian.ledger.app', 'Meridian', '/api/preview/meridian-ledger.svg'),
      views: 194,
      views14d: 145,
      copies: 19,
      copies14d: 47,
      createdAt: now - 86400000 * 4,
      verifiedAt: now - 86400000 * 4,
      isSeed: true,
    },
    {
      id: 'site_kinetix',
      slug: 'kinetix-ai',
      domain: 'kinetix-studio.vercel.app',
      url: 'https://kinetix-studio.vercel.app',
      title: 'Kinetix — Inference Pipeline',
      description: 'Low-latency model routing control plane hosted on Vercel with dark command palette.',
      designAnalysis:
        'Command-first navigation with Cmd+K search bar and dense monospace routing tables. Subtle emerald indicator dots denote active regional endpoints.',
      promptPreview:
        'Create an AI model router control panel in dark mode with command-bar search, tabular latency metrics, and clean status rows.',
      faviconUrl: '/api/preview/icon-kinetix.svg',
      screenshotUrl: '/api/preview/kinetix-ai.svg',
      pageType: 'Dashboard',
      category: 'Search',
      style: 'Dark mode',
      industry: 'AI',
      colors: ['Obsidian', 'Emerald'],
      stack: ['Vite', 'React'],
      country: 'Singapore',
      ownerId: 'seed_owner_1',
      ownerEmail: 'VARKYRO.app@gmail.com',
      status: 'verified',
      verificationCode: 'vkr_seed_kinetix',
      verificationMethod: 'file',
      verificationStartedAt: now - 86400000 * 3,
      verificationLastCheckedAt: now - 86400000 * 3,
      pagesLimit: 5,
      pagesUsed: 5,
      pages: buildSeedPages('kinetix-studio.vercel.app', 'Kinetix', '/api/preview/kinetix-ai.svg'),
      views: 256,
      views14d: 211,
      copies: 38,
      copies14d: 95,
      createdAt: now - 86400000 * 3,
      verifiedAt: now - 86400000 * 3,
      isSeed: true,
    },
    {
      id: 'site_forma',
      slug: 'forma-objects',
      domain: 'formaobjects.netlify.app',
      url: 'https://formaobjects.netlify.app',
      title: 'Forma — Ceramic & Desk Objects',
      description: 'Tactile industrial stationery and ceramic deskware storefront with editorial lookbook.',
      designAnalysis:
        'Blends Swiss grid discipline with warm stone product cards and unboxed metadata labels. Minimalist cart drawer stays unobtrusive.',
      promptPreview:
        'Design a minimalist ceramic desk objects storefront on warm stone canvas with clean product photography frames and unboxed specifications.',
      faviconUrl: '/api/preview/icon-forma.svg',
      screenshotUrl: '/api/preview/forma-objects.svg',
      pageType: 'E-commerce',
      category: 'Landing page',
      style: 'Minimal',
      industry: 'Hardware',
      colors: ['Stone', 'Alabaster'],
      stack: ['Astro', 'Tailwind'],
      country: 'Japan',
      ownerId: 'seed_owner_1',
      ownerEmail: 'VARKYRO.app@gmail.com',
      status: 'verified',
      verificationCode: 'vkr_seed_forma',
      verificationMethod: 'meta',
      verificationStartedAt: now - 86400000 * 2,
      verificationLastCheckedAt: now - 86400000 * 2,
      pagesLimit: 5,
      pagesUsed: 5,
      pages: buildSeedPages('formaobjects.netlify.app', 'Forma', '/api/preview/forma-objects.svg'),
      views: 178,
      views14d: 162,
      copies: 15,
      copies14d: 41,
      createdAt: now - 86400000 * 2,
      verifiedAt: now - 86400000 * 2,
      isSeed: true,
    },
    {
      id: 'site_norr',
      slug: 'norr-type',
      domain: 'norrtype.pages.dev',
      url: 'https://norrtype.pages.dev',
      title: 'Norr — Independent Type Foundry',
      description: 'Interactive variable font specimen tester and licensing catalog built on Cloudflare Pages.',
      designAnalysis:
        'Puts glyph geometry front and center with live optical-size sliders and stark black-on-white specimen sheets.',
      promptPreview:
        'Build an independent type foundry website with interactive font size sliders, crisp monochrome specimen tables, and instant license selector.',
      faviconUrl: '/api/preview/icon-norr.svg',
      screenshotUrl: '/api/preview/norr-type.svg',
      pageType: 'Portfolio',
      category: 'Navigation',
      style: 'Swiss',
      industry: 'Publishing',
      colors: ['Monochrome', 'Alabaster'],
      stack: ['React', 'Tailwind'],
      country: 'Sweden',
      ownerId: 'seed_owner_1',
      ownerEmail: 'VARKYRO.app@gmail.com',
      status: 'verified',
      verificationCode: 'vkr_seed_norr',
      verificationMethod: 'file',
      verificationStartedAt: now - 86400000 * 1.5,
      verificationLastCheckedAt: now - 86400000 * 1.5,
      pagesLimit: 5,
      pagesUsed: 5,
      pages: buildSeedPages('norrtype.pages.dev', 'Norr Type', '/api/preview/norr-type.svg'),
      views: 215,
      views14d: 184,
      copies: 27,
      copies14d: 64,
      createdAt: now - 86400000 * 1.5,
      verifiedAt: now - 86400000 * 1.5,
      isSeed: true,
    },
  ];

  const seededSponsors: SponsorRecord[] = [
    {
      id: 'sp_rayforge',
      company: 'Rayforge Cloud',
      website: 'https://varkyro.com/',
      email: 'VARKYRO.app@gmail.com',
      tagline: 'Deploy edge previews & automated UI checks in 12s.',
      screenshotUrl: '/src/assets/images/site_devtools_docs_1796391176071.jpg',
      placement: 'sidebar',
      startDate: '2026-11-01',
      endDate: '2027-02-28',
      status: 'active',
      createdAt: now - 86400000 * 15,
    },
    {
      id: 'sp_vectorkit',
      company: 'VectorKit UI',
      website: 'https://varkyro.com/',
      email: 'VARKYRO.app@gmail.com',
      tagline: 'Production Tailwind & React primitives for design teams.',
      screenshotUrl: '/src/assets/images/site_fintech_landing_1796391174197.jpg',
      placement: 'feed',
      startDate: '2026-11-15',
      endDate: '2027-03-15',
      status: 'active',
      createdAt: now - 86400000 * 10,
    },
  ];

  return {
    users: [],
    sites: seededSites,
    transactions: [],
    sponsors: seededSponsors,
    sponsorEnquiries: [],
    analyticsDaily: buildInitialAnalytics(),
    totalVisitors24h: 2640,
  };
}

async function ensureLoaded(): Promise<DatabaseState> {
  if (memoryCache) return memoryCache;
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    memoryCache = JSON.parse(raw) as DatabaseState;
  } catch {
    memoryCache = createInitialDb();
    await persistDb(memoryCache);
  }
  return memoryCache;
}

async function persistDb(state: DatabaseState): Promise<void> {
  const serialized = JSON.stringify(state, null, 2);
  const tmpPath = `${DB_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(tmpPath, serialized, 'utf8');
  await fs.rename(tmpPath, DB_PATH);
}

export async function withDb<T>(fn: (db: DatabaseState) => T | Promise<T>, mutate = false): Promise<T> {
  let result!: T;
  const task = writeQueue.then(async () => {
    const db = await ensureLoaded();
    result = await fn(db);
    if (mutate) {
      await persistDb(db);
    }
  });
  writeQueue = task.catch(() => {});
  await task;
  return result;
}

export async function getUserById(id: string): Promise<UserRecord | undefined> {
  return withDb((db) => db.users.find((u) => u.id === id));
}

export async function getUserByEmail(email: string): Promise<UserRecord | undefined> {
  const lower = email.toLowerCase().trim();
  return withDb((db) => db.users.find((u) => u.email.toLowerCase() === lower));
}

export function toPublicSite(site: SiteRecord, viewerUserId?: string): PublicSiteSummary {
  const isOwner = Boolean(viewerUserId && site.ownerId === viewerUserId);
  const freePagesCount = 5;
  // Server-side page limit enforcement:
  // Visitors see at most the 5 free pages. Paid pages beyond 5 are returned only when paid AND owned/unlocked.
  const allowedCount = isOwner
    ? site.pagesLimit
    : Math.min(freePagesCount, site.pages.length);

  return {
    id: site.id,
    slug: site.slug,
    domain: site.domain,
    url: site.url,
    title: site.title,
    description: site.description,
    designAnalysis: site.designAnalysis,
    promptPreview: site.promptPreview,
    faviconUrl: site.faviconUrl,
    screenshotUrl: site.screenshotUrl,
    pageType: site.pageType,
    category: site.category,
    style: site.style,
    industry: site.industry,
    colors: site.colors,
    stack: site.stack,
    country: site.country,
    status: site.status,
    pagesLimit: site.pagesLimit,
    pagesUsed: site.pagesUsed,
    freePagesCount,
    hasPaidPages: site.pagesLimit > freePagesCount,
    pages: site.pages.slice(0, allowedCount),
    views: site.views,
    views14d: site.views14d,
    copies: site.copies,
    copies14d: site.copies14d,
    createdAt: site.createdAt,
    verifiedAt: site.verifiedAt,
    isOwner,
  };
}

export async function creditWalletAtomic(params: {
  userId: string;
  amountInr: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  description: string;
}): Promise<{ user: UserRecord; transaction: TransactionRecord; alreadyProcessed: boolean }> {
  return withDb((db) => {
    const existing = db.transactions.find(
      (t) => t.razorpayPaymentId && t.razorpayPaymentId === params.razorpayPaymentId && t.status === 'completed'
    );
    const user = db.users.find((u) => u.id === params.userId);
    if (!user) throw new Error('User not found.');

    if (existing) {
      return { user, transaction: existing, alreadyProcessed: true };
    }

    user.walletBalanceInr = Math.round((user.walletBalanceInr + params.amountInr) * 100) / 100;
    const tx: TransactionRecord = {
      id: `tx_${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      type: 'topup',
      amountInr: params.amountInr,
      description: params.description,
      razorpayOrderId: params.razorpayOrderId,
      razorpayPaymentId: params.razorpayPaymentId,
      status: 'completed',
      createdAt: Date.now(),
    };
    db.transactions.unshift(tx);
    return { user, transaction: tx, alreadyProcessed: false };
  }, true);
}

export async function deductWalletForExtraPagesAtomic(params: {
  userId: string;
  siteId: string;
  targetTotalPages: number;
  pricePerPageInr: number;
}): Promise<
  | { ok: true; user: UserRecord; site: SiteRecord; costInr: number; pagesAdded: number; transaction: TransactionRecord }
  | { ok: false; reason: 'INSUFFICIENT_BALANCE'; balanceInr: number; costInr: number; shortfallInr: number }
> {
  return withDb((db) => {
    const user = db.users.find((u) => u.id === params.userId);
    if (!user) throw new Error('User not found.');
    const site = db.sites.find((s) => s.id === params.siteId && s.ownerId === params.userId);
    if (!site) throw new Error('Site not found or access denied.');

    const currentLimit = Math.max(5, site.pagesLimit);
    if (params.targetTotalPages <= currentLimit) {
      throw new Error(`Your site already supports ${currentLimit} pages.`);
    }

    const pagesAdded = params.targetTotalPages - currentLimit;
    const costInr = pagesAdded * params.pricePerPageInr;

    if (user.walletBalanceInr < costInr) {
      return {
        ok: false as const,
        reason: 'INSUFFICIENT_BALANCE' as const,
        balanceInr: user.walletBalanceInr,
        costInr,
        shortfallInr: Math.ceil((costInr - user.walletBalanceInr) * 100) / 100,
      };
    }

    user.walletBalanceInr = Math.round((user.walletBalanceInr - costInr) * 100) / 100;
    site.pagesLimit = params.targetTotalPages;

    // Populate additional discovered/indexed page entries up to pagesLimit (capped cleanly for preview list)
    const maxPreviewRows = Math.min(params.targetTotalPages, 450);
    while (site.pages.length < maxPreviewRows) {
      const idx = site.pages.length + 1;
      site.pages.push({
        index: idx,
        path: `/page-${idx}`,
        title: `${site.title} — Page ${idx}`,
        description: `Indexed showcase page #${idx} on ${site.domain}`,
        screenshotUrl: `/api/preview/${site.slug}-p${idx}.svg`,
      });
    }
    site.pagesUsed = Math.min(site.pagesLimit, site.pages.length);

    const tx: TransactionRecord = {
      id: `tx_${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      type: 'deduction',
      amountInr: costInr,
      description: `Added ${pagesAdded} extra pages for ${site.domain} (limit ${site.pagesLimit})`,
      siteId: site.id,
      siteDomain: site.domain,
      pagesAdded,
      status: 'completed',
      createdAt: Date.now(),
    };
    db.transactions.unshift(tx);

    return {
      ok: true as const,
      user,
      site,
      costInr,
      pagesAdded,
      transaction: tx,
    };
  }, true);
}

export function addPendingOrTopupSponsor(_sp: SponsorRecord, _enq: SponsorEnquiry) {
  // type guard helper
}

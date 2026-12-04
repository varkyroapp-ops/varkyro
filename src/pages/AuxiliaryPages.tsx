import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, ExternalLink, Sparkles, Terminal, Wrench } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';

/* --- Connect Page --- */
export function ConnectPage() {
  const { openSubmitModal, showToast } = useApp();
  const [copied, setCopied] = useState(false);
  const sampleTag = '<meta name="varkyro-verify" content="YOUR_SITE_CODE" />';

  const copyTag = async () => {
    try {
      await navigator.clipboard.writeText(sampleTag);
      setCopied(true);
      showToast('Copied verification meta tag');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast('Copy failed');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950 dark:text-white">
          Connect & verify your site
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          Prove domain ownership in three steps so only verified site owners can list and manage their pages on varkyro.
        </p>
      </div>

      {/* Dark terminal-style card */}
      <div className="rounded-[24px] bg-[#0F1115] text-white p-6 border border-neutral-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span>index.html — &lt;head&gt;</span>
          </div>
          <button
            type="button"
            onClick={copyTag}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy tag'}</span>
          </button>
        </div>
        <pre className="font-mono text-xs sm:text-sm text-emerald-300 overflow-x-auto">
          {sampleTag}
        </pre>
      </div>

      {/* 3 Numbered Steps */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            num: '01',
            title: 'Submit your domain',
            desc: 'Enter your custom domain or Vercel, Netlify, Render, Cloudflare Pages, GitHub Pages, or Hugging Face Spaces link.',
          },
          {
            num: '02',
            title: 'Place your proof',
            desc: 'Add the <meta> tag, upload /varkyro-verify.txt, or add a DNS TXT record with your unique code.',
          },
          {
            num: '03',
            title: 'Auto-verify & publish',
            desc: 'Our server checks every 30s for 5 minutes (and up to 24h in background). Verified sites go live with 5 free pages.',
          },
        ].map((step) => (
          <div
            key={step.num}
            className="rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-5 space-y-2"
          >
            <div className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {step.num}
            </div>
            <h2 className="text-sm font-bold text-neutral-950 dark:text-white">{step.title}</h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">{step.desc}</p>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => openSubmitModal()}
        className="px-5 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
      >
        Verify a domain
      </button>
    </div>
  );
}

/* --- Skills (Prompt Packs) Page --- */
export function SkillsPage() {
  const { showToast } = useApp();
  const packs = [
    {
      title: 'Swiss SaaS Grid System',
      category: 'Landing page',
      prompt:
        'Build a Swiss grid SaaS homepage on #FFFFFF canvas, 1px #E5E5E5 card borders, Plus Jakarta Sans display headlines, and tabular monospace KPI metrics.',
    },
    {
      title: 'Obsidian Telemetry Console',
      category: 'Dashboard',
      prompt:
        'Design a high-contrast dark telemetry dashboard on #0B0D12 with 240px left rail, emerald status indicators, and multi-series latency area charts.',
    },
    {
      title: 'Editorial Broadsheet Archive',
      category: 'Blog & editorial',
      prompt:
        'Create a newspaper-inspired publication layout with clean 3-column article grid, crisp serif headings, and generous architectural whitespace.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950 dark:text-white">
          Skills & Prompt Packs
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          Reusable design system prompts distilled from verified sites in the varkyro gallery.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {packs.map((pack) => (
          <div
            key={pack.title}
            className="rounded-[22px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{pack.category}</span>
              </div>
              <h2 className="text-base font-bold text-neutral-950 dark:text-white">{pack.title}</h2>
              <p className="font-mono text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {pack.prompt}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(pack.prompt);
                showToast(`Copied "${pack.title}" prompt`);
              }}
              className="inline-flex items-center justify-center gap-1.5 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy prompt</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --- Tooling / Products Page --- */
export function ToolingPage() {
  const { navigate } = useApp();
  const tools = [
    {
      name: 'Ownership Verifier',
      desc: 'Automated SSRF-safe HTML meta tag, /varkyro-verify.txt, and DNS TXT verification engine.',
      action: 'Open Connect',
      route: '/connect',
    },
    {
      name: 'Live Discovery Feed',
      desc: 'Automatic /robots.txt, /llms.txt, and dynamic /sitemap.xml generation for verified domains.',
      action: 'View Sitemap',
      route: '/sitemap',
    },
    {
      name: 'INR Page Wallet',
      desc: 'Scale from 5 free pages up to 400+ pages per site with instant Razorpay top-ups.',
      action: 'Open Wallet',
      route: '/wallet',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950 dark:text-white">
          Tooling & Products
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          Built-in verification, discovery, and wallet infrastructure powering varkyro.online.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {tools.map((tool) => (
          <div
            key={tool.name}
            className="rounded-[22px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <Wrench className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-neutral-950 dark:text-white">{tool.name}</h2>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">{tool.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate(tool.route)}
              className="h-9 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
            >
              {tool.action}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --- Analytics Page --- */
export function AnalyticsPage() {
  const { stats } = useApp();
  const series = stats?.analyticsDaily || [];
  const maxVisitors = Math.max(1, ...series.map((d) => d.visitors));

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950 dark:text-white">
          Live Analytics
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          14-day visitor traffic and site verification activity across varkyro.online.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-4">
          <div className="text-xs text-neutral-500">Live online</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {stats?.online ?? 13}
          </div>
        </div>
        <div className="rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-4">
          <div className="text-xs text-neutral-500">Last 24h visitors</div>
          <div className="mt-1 font-mono text-2xl font-bold text-neutral-950 dark:text-white tabular-nums">
            {(stats?.visitors24h ?? 2640).toLocaleString()}
          </div>
        </div>
        <div className="rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-4">
          <div className="text-xs text-neutral-500">Verified sites</div>
          <div className="mt-1 font-mono text-2xl font-bold text-neutral-950 dark:text-white tabular-nums">
            {stats?.sites ?? 10}
          </div>
        </div>
        <div className="rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-4">
          <div className="text-xs text-neutral-500">Indexed pages</div>
          <div className="mt-1 font-mono text-2xl font-bold text-neutral-950 dark:text-white tabular-nums">
            {stats?.pages ?? 50}
          </div>
        </div>
      </div>

      <div className="rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">
            Daily visitors (14 days)
          </h2>
          <span className="text-xs font-mono text-neutral-500">varkyro.online</span>
        </div>

        <div className="h-56 flex items-end gap-2 pt-4">
          {series.map((pt) => {
            const pct = Math.max(8, Math.round((pt.visitors / maxVisitors) * 100));
            return (
              <div key={pt.date} className="flex-1 flex flex-col items-center gap-2 group">
                <span className="font-mono text-[10px] text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity">
                  {pt.visitors}
                </span>
                <div className="w-full flex items-end justify-center h-40">
                  <div
                    className="w-full max-w-[34px] rounded-t-lg bg-neutral-950 dark:bg-emerald-500/85 group-hover:bg-emerald-600 transition-colors"
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-neutral-400">
                  {pt.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* --- Sponsor Page --- */
export function SponsorPage() {
  const { sponsors, user, showToast } = useApp();
  const [company, setCompany] = useState('');
  const [website, setWebsite] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Admin add sponsor fields
  const [adminTagline, setAdminTagline] = useState('');
  const [adminStart, setAdminStart] = useState('2026-12-01');
  const [adminEnd, setAdminEnd] = useState('2027-03-01');
  const [adminPlacement, setAdminPlacement] = useState<'feed' | 'sidebar'>('feed');

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/sponsors/enquire', {
        method: 'POST',
        body: JSON.stringify({ company, website, email, message }),
      });
      setSubmitted(true);
      setCompany('');
      setWebsite('');
      setEmail('');
      setMessage('');
      showToast('Sponsor enquiry submitted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send enquiry');
    }
  };

  const handleAdminAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/sponsors/admin', {
        method: 'POST',
        body: JSON.stringify({
          company,
          website,
          email: email || 'VARKYRO.app@gmail.com',
          tagline: adminTagline,
          startDate: adminStart,
          endDate: adminEnd,
          placement: adminPlacement,
        }),
      });
      showToast('Active sponsor added');
      window.location.reload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add sponsor');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950 dark:text-white">
          Sponsor varkyro
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          Reach founders, product designers, and front-end teams with clearly labelled SPONSORED placements in the feed and sidebar.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleEnquiry}
          className="rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-neutral-950 dark:text-white">
            Book a placement
          </h2>

          {submitted && (
            <div className="flex items-start gap-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-3 text-xs text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Enquiry logged for VARKYRO.app@gmail.com. We will reply shortly.</span>
            </div>
          )}

          <input
            type="text"
            required
            placeholder="Company name"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm"
          />
          <input
            type="url"
            required
            placeholder="https://yourcompany.com"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Contact email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm"
          />
          <textarea
            rows={3}
            required
            placeholder="Tell us about your product and preferred dates…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm"
          />
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-neutral-500">Direct: VARKYRO.app@gmail.com</span>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
            >
              Send enquiry
            </button>
          </div>
        </form>

        {/* Active Sponsors List */}
        <div className="rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-6 space-y-4">
          <h2 className="text-base font-bold text-neutral-950 dark:text-white">
            Active sponsors
          </h2>
          <div className="space-y-3">
            {sponsors.map((sp) => (
              <div
                key={sp.id}
                className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={sp.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-neutral-950 dark:text-white hover:underline"
                  >
                    <span>{sp.company}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
                  </a>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                    SPONSORED · {sp.placement.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">{sp.tagline}</p>
                <p className="font-mono text-[11px] text-neutral-400">
                  {sp.startDate} → {sp.endDate}
                </p>
              </div>
            ))}
          </div>

          {user?.role === 'admin' && (
            <form onSubmit={handleAdminAdd} className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
              <div className="text-xs font-semibold text-neutral-900 dark:text-white">
                Admin: Add active sponsor
              </div>
              <input
                type="text"
                placeholder="One-line tagline"
                value={adminTagline}
                onChange={(e) => setAdminTagline(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="date"
                  value={adminStart}
                  onChange={(e) => setAdminStart(e.target.value)}
                  className="h-9 px-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs"
                />
                <input
                  type="date"
                  value={adminEnd}
                  onChange={(e) => setAdminEnd(e.target.value)}
                  className="h-9 px-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs"
                />
                <select
                  value={adminPlacement}
                  onChange={(e) => setAdminPlacement(e.target.value as 'feed' | 'sidebar')}
                  className="h-9 px-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs"
                >
                  <option value="feed">Feed</option>
                  <option value="sidebar">Sidebar</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold"
              >
                Publish sponsor
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* --- Legal & Sitemap & 404 Pages --- */
export function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="font-display text-3xl font-bold text-neutral-950 dark:text-white">Privacy Policy</h1>
      <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
        varkyro (varkyro.online) collects only the email address and site metadata needed to verify domain ownership, manage your wallet ledger, and display your approved screenshots. We never execute code from submitted websites and never sell user data. For privacy requests, contact VARKYRO.app@gmail.com.
      </p>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="font-display text-3xl font-bold text-neutral-950 dark:text-white">Terms of Service</h1>
      <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
        By submitting a website to varkyro, you confirm that you own or have permission to showcase the domain and its screenshots. Each site includes 5 free pages; additional pages are billed in INR via your prepaid Razorpay wallet. Owners may edit or remove their listings at any time from the Dashboard.
      </p>
    </div>
  );
}

export function SitemapPage() {
  const { navigate } = useApp();
  const routes = [
    { label: 'Home Gallery', path: '/' },
    { label: 'Search', path: '/search' },
    { label: 'Connect & Verification Docs', path: '/connect' },
    { label: 'Skills & Prompt Packs', path: '/skills' },
    { label: 'Tooling & Products', path: '/tooling' },
    { label: 'Live Analytics', path: '/analytics' },
    { label: 'Sponsor varkyro', path: '/sponsor' },
    { label: 'Privacy Policy', path: '/privacy' },
    { label: 'Terms of Service', path: '/terms' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-neutral-950 dark:text-white">Sitemap</h1>
        <p className="mt-1 text-xs text-neutral-500">
          Machine-readable XML available at{' '}
          <a href="/sitemap.xml" className="underline font-mono">
            /sitemap.xml
          </a>
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {routes.map((r) => (
          <a
            key={r.path}
            href={r.path}
            onClick={(e) => {
              e.preventDefault();
              navigate(r.path);
            }}
            className="rounded-2xl border border-neutral-200 dark:border-neutral-800 px-4 py-3 text-sm font-medium hover:bg-neutral-50 dark:hover:bg-neutral-900 flex items-center justify-between"
          >
            <span>{r.label}</span>
            <span className="font-mono text-xs text-neutral-400">{r.path}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { navigate } = useApp();
  return (
    <div className="max-w-lg mx-auto py-20 text-center space-y-4">
      <div className="font-mono text-4xl font-bold text-neutral-300 dark:text-neutral-700">404</div>
      <h1 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">
        Page not found
      </h1>
      <p className="text-sm text-neutral-500">
        The page you requested does not exist on varkyro.online.
      </p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="px-5 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
      >
        Back to gallery
      </button>
    </div>
  );
}

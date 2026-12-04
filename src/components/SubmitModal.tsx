import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Globe,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { SiteItem } from '../types';

const COUNTDOWN_TOTAL_SEC = 300; // 5:00 countdown

export function SubmitModal() {
  const {
    isSubmitOpen,
    submitPrefillDomain,
    closeSubmitModal,
    user,
    navigate,
    showToast,
    refreshStats,
  } = useApp();

  const [urlInput, setUrlInput] = useState('');
  const [pagesLimit, setPagesLimit] = useState<number>(5);
  const [pageType, setPageType] = useState('Landing page');
  const [style, setStyle] = useState('Minimal');
  const [industry, setIndustry] = useState('Developer Tools');
  const [ownedConfirmed, setOwnedConfirmed] = useState(false);

  const [step, setStep] = useState<'form' | 'verify' | 'verified' | 'pending'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [checkingNow, setCheckingNow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [submittedSite, setSubmittedSite] = useState<SiteItem | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [isCustomDomain, setIsCustomDomain] = useState(true);
  const [pricePerPageInr, setPricePerPageInr] = useState(5);
  const [requestedPages, setRequestedPages] = useState(5);

  const [countdownActive, setCountdownActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_TOTAL_SEC);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (isSubmitOpen) {
      setUrlInput(submitPrefillDomain || '');
      setStep('form');
      setError(null);
      setCountdownActive(false);
      setSecondsLeft(COUNTDOWN_TOTAL_SEC);
    }
  }, [isSubmitOpen, submitPrefillDomain]);

  // 5:00 countdown timer + automatic 30s server check
  useEffect(() => {
    if (!countdownActive || step !== 'verify' || !submittedSite) return;

    const tick = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setCountdownActive(false);
          setStep('pending');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const checkInterval = setInterval(async () => {
      try {
        const res = await apiFetch<{
          verified: boolean;
          status: string;
          site: SiteItem | null;
          reason?: string;
        }>(`/api/sites/${submittedSite.id}/verify-now`, { method: 'POST' });

        if (res.verified && res.site) {
          setCountdownActive(false);
          setSubmittedSite(res.site);
          setStep('verified');
          refreshStats();
          if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
          }
        }
      } catch {
        // continue polling
      }
    }, 30_000);

    return () => {
      clearInterval(tick);
      clearInterval(checkInterval);
    };
  }, [countdownActive, step, submittedSite, refreshStats]);

  if (!isSubmitOpen) return null;

  const extraPages = Math.max(0, (Number(pagesLimit) || 5) - 5);
  const estimatedCostInr = extraPages * pricePerPageInr;

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast('Copied to clipboard');
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      showToast('Unable to copy automatically');
    }
  };

  const handleSubmitSite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      closeSubmitModal();
      navigate('/login');
      return;
    }

    if (!ownedConfirmed) {
      setError('Please confirm that you own this site and allow varkyro to showcase it.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        site: SiteItem & { verificationCode: string };
        isCustomDomain: boolean;
        requestedPages: number;
        pricePerPageInr: number;
      }>('/api/sites/submit', {
        method: 'POST',
        body: JSON.stringify({
          url: urlInput,
          pagesLimit,
          ownedConfirmed,
          pageType,
          style,
          industry,
        }),
      });
      setSubmittedSite(res.site);
      setVerificationCode(res.site.verificationCode);
      setIsCustomDomain(res.isCustomDomain);
      setRequestedPages(res.requestedPages);
      setPricePerPageInr(res.pricePerPageInr);
      setStep('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit site.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTriggerVerify = async () => {
    if (!submittedSite) return;
    setError(null);
    if (!countdownActive) {
      setCountdownActive(true);
      setSecondsLeft(COUNTDOWN_TOTAL_SEC);
    }
    setCheckingNow(true);
    try {
      const res = await apiFetch<{
        verified: boolean;
        status: string;
        site: SiteItem | null;
        reason?: string;
      }>(`/api/sites/${submittedSite.id}/verify-now`, { method: 'POST' });

      if (res.verified && res.site) {
        setCountdownActive(false);
        setSubmittedSite(res.site);
        setStep('verified');
        refreshStats();
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        }
      } else {
        setError(res.reason || 'Verification record not found yet. Keep this open — checking every 30s.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification check failed.');
    } finally {
      setCheckingNow(false);
    }
  };

  const metaSnippet = `<meta name="varkyro-verify" content="${verificationCode}" />`;
  const fileSnippet = verificationCode;
  const dnsSnippet = `TXT @ "${verificationCode}"`;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(1, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progressPct = ((COUNTDOWN_TOTAL_SEC - secondsLeft) / COUNTDOWN_TOTAL_SEC) * 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Submit a site to varkyro"
    >
      <div className="w-full max-w-xl rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white">
              {step === 'form' && 'Submit your site'}
              {step === 'verify' && 'Verify site ownership'}
              {step === 'verified' && 'Site verified & listed'}
              {step === 'pending' && 'Verification pending'}
            </h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {step === 'form' && '5 free pages included. Extra pages use your INR wallet balance.'}
              {step === 'verify' && `Add any one verification record below to ${submittedSite?.domain}.`}
              {step === 'verified' && 'Your site is now live in the varkyro gallery.'}
              {step === 'pending' && 'DNS or deploy propagation can take longer than 5 minutes.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeSubmitModal}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {step === 'form' && (
          <form onSubmit={handleSubmitSite} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Domain or public link
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="yoursite.com or https://app.vercel.app"
                  className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-neutral-400"
                />
              </div>
              <p className="mt-1 text-[11px] text-neutral-500">
                Supports custom domains, *.vercel.app, *.netlify.app, *.pages.dev, *.onrender.com, GitHub Pages, and Hugging Face Spaces.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Number of pages to list
                </label>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={pagesLimit}
                  onChange={(e) => setPagesLimit(Math.max(1, Number(e.target.value) || 5))}
                  className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 font-mono text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-neutral-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Page type
                </label>
                <select
                  value={pageType}
                  onChange={(e) => setPageType(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm text-neutral-950 dark:text-white"
                >
                  <option>Landing page</option>
                  <option>Dashboard</option>
                  <option>E-commerce</option>
                  <option>Blog</option>
                  <option>Portfolio</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Style
                </label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm text-neutral-950 dark:text-white"
                >
                  <option>Minimal</option>
                  <option>Dark mode</option>
                  <option>Editorial</option>
                  <option>Swiss</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Industry
                </label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm text-neutral-950 dark:text-white"
                >
                  <option>Developer Tools</option>
                  <option>Fintech</option>
                  <option>Architecture</option>
                  <option>Hardware</option>
                  <option>Publishing</option>
                  <option>AI</option>
                </select>
              </div>
            </div>

            {extraPages > 0 && (
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/70 p-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between font-medium text-neutral-900 dark:text-white">
                  <span>
                    Extra pages ({pagesLimit} - 5 free = {extraPages} pages)
                  </span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    ₹{estimatedCostInr.toLocaleString()} INR
                  </span>
                </div>
                <p className="text-neutral-500">
                  Your first 5 pages publish free upon verification. After verifying, confirm extra pages from your Wallet.
                </p>
              </div>
            )}

            <label className="flex items-start gap-2.5 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={ownedConfirmed}
                onChange={(e) => setOwnedConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>I own this site and allow varkyro to show it in the gallery.</span>
            </label>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={closeSubmitModal}
                className="px-4 py-2 rounded-full border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
              >
                {!user ? 'Log in to continue' : submitting ? 'Creating…' : 'Continue to verification'}
              </button>
            </div>
          </form>
        )}

        {step === 'verify' && (
          <div className="mt-5 space-y-4">
            {/* Three verification methods */}
            <div className="space-y-3">
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3.5 bg-neutral-50 dark:bg-neutral-900/60">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-neutral-900 dark:text-white">
                    1. HTML Meta Tag (inside &lt;head&gt;)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText('meta', metaSnippet)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    {copiedKey === 'meta' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'meta' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <code className="block font-mono text-[11px] text-neutral-700 dark:text-neutral-300 break-all">
                  {metaSnippet}
                </code>
              </div>

              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3.5 bg-neutral-50 dark:bg-neutral-900/60">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-neutral-900 dark:text-white">
                    2. Text file at /varkyro-verify.txt
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText('file', fileSnippet)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    {copiedKey === 'file' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'file' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <code className="block font-mono text-[11px] text-neutral-700 dark:text-neutral-300 break-all">
                  {fileSnippet}
                </code>
              </div>

              {isCustomDomain && (
                <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3.5 bg-neutral-50 dark:bg-neutral-900/60">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-semibold text-neutral-900 dark:text-white">
                      3. DNS TXT Record (custom domains)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText('dns', fileSnippet)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      {copiedKey === 'dns' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'dns' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <code className="block font-mono text-[11px] text-neutral-700 dark:text-neutral-300 break-all">
                    {dnsSnippet}
                  </code>
                </div>
              )}
            </div>

            {countdownActive && (
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-neutral-800 dark:text-neutral-200">
                    <Clock className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Checking every 30s on server…</span>
                  </span>
                  <span className="font-mono font-semibold text-neutral-950 dark:text-white tabular-nums">
                    {mins}:{secs}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${Math.max(4, progressPct)}%` }}
                  />
                </div>
              </div>
            )}

            <div className="pt-1 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  closeSubmitModal();
                  navigate('/dashboard');
                }}
                className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              >
                Verify later in Dashboard
              </button>
              <button
                type="button"
                onClick={handleTriggerVerify}
                disabled={checkingNow}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{checkingNow ? 'Checking…' : countdownActive ? 'Check now' : 'Verify'}</span>
              </button>
            </div>
          </div>
        )}

        {step === 'verified' && submittedSite && (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
                <p className="font-semibold text-sm">{submittedSite.domain} is verified!</p>
                <p>
                  Your site is live in the gallery with 5 free pages. Screenshots and metadata are queued automatically.
                </p>
              </div>
            </div>

            {requestedPages > 5 && (
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs space-y-2">
                <div className="font-semibold text-neutral-900 dark:text-white">
                  Unlock {requestedPages} total pages
                </div>
                <p className="text-neutral-600 dark:text-neutral-400">
                  Cost: ({requestedPages} - 5) × ₹{pricePerPageInr} ={' '}
                  <span className="font-mono font-semibold text-neutral-950 dark:text-white">
                    ₹{((requestedPages - 5) * pricePerPageInr).toLocaleString()} INR
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    closeSubmitModal();
                    navigate(`/wallet?siteId=${submittedSite.id}&targetPages=${requestedPages}`);
                  }}
                  className="px-4 py-2 rounded-full bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors"
                >
                  Open Wallet to unlock
                </button>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  closeSubmitModal();
                  navigate(`/site/${submittedSite.slug}`);
                }}
                className="px-5 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
              >
                View site page
              </button>
            </div>
          </div>
        )}

        {step === 'pending' && submittedSite && (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
              <div className="font-semibold text-sm">Status: Pending</div>
              <p>
                We haven't detected the verification tag yet. Since DNS and CDN deploys can take longer than 5 minutes, varkyro will keep checking automatically in the background for 24 hours and email {user?.email} once verified.
              </p>
            </div>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  closeSubmitModal();
                  navigate('/dashboard');
                }}
                className="text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:underline"
              >
                Go to Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('verify');
                  handleTriggerVerify();
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Check again</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

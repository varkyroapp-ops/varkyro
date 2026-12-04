import React, { useCallback, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { SiteItem } from '../types';

export function DashboardPage() {
  const { user, authLoading, navigate, openSubmitModal, showToast, refreshStats } = useApp();
  const [sites, setSites] = useState<SiteItem[]>([]);
  const [pricePerPageInr, setPricePerPageInr] = useState(5);
  const [loading, setLoading] = useState(true);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [addPagesModalSite, setAddPagesModalSite] = useState<SiteItem | null>(null);
  const [targetPages, setTargetPages] = useState(400);

  const loadMySites = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ sites: SiteItem[]; pricePerPageInr: number }>('/api/my/sites');
      setSites(res.sites);
      setPricePerPageInr(res.pricePerPageInr);
    } catch {
      setSites([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }
    if (user) {
      loadMySites();
    }
  }, [user, authLoading, navigate, loadMySites]);

  if (!user) return null;

  const handleCheckAgain = async (siteId: string) => {
    setCheckingId(siteId);
    try {
      const res = await apiFetch<{ verified: boolean; site: SiteItem | null; reason?: string }>(
        `/api/sites/${siteId}/verify-now`,
        { method: 'POST' }
      );
      if (res.verified && res.site) {
        showToast(`${res.site.domain} verified!`);
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          confetti({ particleCount: 80, spread: 65, origin: { y: 0.6 } });
        }
        refreshStats();
      } else {
        showToast(res.reason || 'Still pending verification.');
      }
      loadMySites();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Check failed');
    } finally {
      setCheckingId(null);
    }
  };

  const handleDelete = async (site: SiteItem) => {
    try {
      await apiFetch(`/api/my/sites/${site.id}`, { method: 'DELETE' });
      showToast(`Removed ${site.domain}`);
      loadMySites();
      refreshStats();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Remove failed');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-neutral-950 dark:text-white">
            Dashboard
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Manage your submitted sites, verification status, and page limits.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/wallet')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <Wallet className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-mono">₹{user.walletBalanceInr.toLocaleString()}</span>
          </button>
          <button
            type="button"
            onClick={() => openSubmitModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
          >
            <span>Add site</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 rounded-[20px] bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
          ))}
        </div>
      ) : sites.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-neutral-300 dark:border-neutral-700 p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">
            You haven't listed a site yet
          </p>
          <p className="text-xs text-neutral-500">
            Verify your domain or preview URL to get listed with 5 free pages.
          </p>
          <button
            type="button"
            onClick={() => openSubmitModal()}
            className="px-5 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
          >
            Add site
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {sites.map((site) => (
            <div
              key={site.id}
              className="rounded-[22px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate(`/site/${site.slug}`)}
                    className="text-base font-bold text-neutral-950 dark:text-white hover:underline truncate"
                  >
                    {site.domain}
                  </button>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      site.status === 'verified'
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {site.status === 'verified' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    <span>{site.status === 'verified' ? 'Verified' : 'Pending'}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                  <span>
                    Pages: {site.pagesUsed} / {site.pagesLimit}
                  </span>
                  <span>Views: {site.views}</span>
                  <span>Copies: {site.copies}</span>
                </div>

                {site.status === 'pending' && site.verificationCode && (
                  <p className="text-[11px] font-mono text-neutral-500 break-all">
                    Code: {site.verificationCode}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {site.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleCheckAgain(site.id)}
                    disabled={checkingId === site.id}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingId === site.id ? 'animate-spin' : ''}`} />
                    <span>Check again</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAddPagesModalSite(site);
                    setTargetPages(Math.max(site.pagesLimit + 10, 400));
                  }}
                  className="px-3.5 py-2 rounded-full border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Add pages
                </button>
                <a
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit ${site.domain}`}
                  className="w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(site)}
                  aria-label={`Remove ${site.domain}`}
                  className="w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Pages Quick Estimator Modal */}
      {addPagesModalSite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
              Add pages for {addPagesModalSite.domain}
            </h2>
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5">
                New total page limit (currently {addPagesModalSite.pagesLimit})
              </label>
              <input
                type="number"
                min={addPagesModalSite.pagesLimit + 1}
                max={2000}
                value={targetPages}
                onChange={(e) =>
                  setTargetPages(Math.max(addPagesModalSite.pagesLimit + 1, Number(e.target.value) || 6))
                }
                className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 font-mono text-sm"
              />
            </div>
            <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-900 p-3.5 text-xs space-y-1">
              <div className="flex justify-between">
                <span>Additional pages</span>
                <span className="font-mono">{targetPages - addPagesModalSite.pagesLimit}</span>
              </div>
              <div className="flex justify-between font-semibold text-neutral-950 dark:text-white">
                <span>Deduction amount</span>
                <span className="font-mono">
                  ₹{((targetPages - addPagesModalSite.pagesLimit) * pricePerPageInr).toLocaleString()} INR
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddPagesModalSite(null)}
                className="px-4 py-2 rounded-full border border-neutral-200 dark:border-neutral-800 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const sid = addPagesModalSite.id;
                  setAddPagesModalSite(null);
                  navigate(`/wallet?siteId=${sid}&targetPages=${targetPages}`);
                }}
                className="px-5 py-2 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
              >
                Continue to confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

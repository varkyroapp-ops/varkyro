import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  Lock,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { SiteItem } from '../types';

export function DetailPage({ slug }: { slug: string }) {
  const { navigate, showToast, user } = useApp();
  const [site, setSite] = useState<SiteItem | null>(null);
  const [pricePerPageInr, setPricePerPageInr] = useState(5);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [promptOpen, setPromptOpen] = useState(false);
  const [copyMenuOpen, setCopyMenuOpen] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [activePageIndex, setActivePageIndex] = useState(0);

  // Extra page price estimator
  const [estimatePages, setEstimatePages] = useState(400);

  // Owner edit state
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    apiFetch<{ site: SiteItem; pricePerPageInr: number }>(`/api/sites/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!active) return;
        setSite(res.site);
        setPricePerPageInr(res.pricePerPageInr);
        setEditTitle(res.site.title);
        setEditDesc(res.site.description);
        setActivePageIndex(0);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-4 w-48 rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="aspect-[16/10] rounded-[24px] bg-neutral-200 dark:bg-neutral-800" />
      </div>
    );
  }

  if (notFound || !site) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">
          Site not found
        </h1>
        <p className="text-sm text-neutral-500">
          This listing may have been removed or has not been verified yet.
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

  const currentPage = site.pages[activePageIndex];
  const displayScreenshot = currentPage?.screenshotUrl || site.screenshotUrl;
  const displayPath = currentPage?.path || '/';

  const handleCopyAction = async (mode: 'prompt' | 'url' | 'spec') => {
    setCopyMenuOpen(false);
    const payload =
      mode === 'url'
        ? site.url
        : mode === 'spec'
          ? `${site.domain} (${site.pageType} · ${site.style} · ${site.industry})\n${site.designAnalysis}`
          : site.promptPreview;

    try {
      await navigator.clipboard.writeText(payload);
      setCopiedPrompt(true);
      showToast(mode === 'url' ? `Copied ${site.url}` : 'Copied prompt to clipboard');
      setTimeout(() => setCopiedPrompt(false), 1800);
      const updated = await apiFetch<{ copies: number; copies14d: number }>(
        `/api/sites/${site.slug}/copy`,
        { method: 'POST' }
      );
      setSite((prev) => (prev ? { ...prev, copies: updated.copies, copies14d: updated.copies14d } : prev));
    } catch {
      showToast('Copy failed');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ site: SiteItem }>(`/api/my/sites/${site.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title: editTitle, description: editDesc }),
      });
      setSite(res.site);
      setEditing(false);
      showToast('Listing updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleRemoveSite = async () => {
    try {
      await apiFetch(`/api/my/sites/${site.id}`, { method: 'DELETE' });
      showToast('Site removed from varkyro');
      navigate('/');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove site');
    }
  };

  const extraPagesCount = Math.max(0, estimatePages - 5);
  const estimateCostInr = extraPagesCount * pricePerPageInr;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="hover:text-neutral-950 dark:hover:text-white"
        >
          Home
        </a>
        <ChevronRight className="w-3.5 h-3.5" />
        <span>{site.category}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-neutral-900 dark:text-white font-medium">{site.domain}</span>
      </nav>

      {/* Browser Frame */}
      <div className="rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] overflow-hidden">
        <div className="h-12 px-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4 bg-neutral-50/80 dark:bg-neutral-900/60">
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
            </div>
            <div className="hidden sm:flex items-center gap-1 text-neutral-400">
              <button
                type="button"
                onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                disabled={activePageIndex === 0}
                aria-label="Previous captured page"
                className="p-1 rounded hover:bg-neutral-200/60 dark:hover:bg-neutral-800 disabled:opacity-30"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActivePageIndex((i) => Math.min(Math.max(0, site.pages.length - 1), i + 1))}
                disabled={activePageIndex >= site.pages.length - 1}
                aria-label="Next captured page"
                className="p-1 rounded hover:bg-neutral-200/60 dark:hover:bg-neutral-800 disabled:opacity-30"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 max-w-md mx-auto h-7 px-3 rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0B0C0F] flex items-center justify-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 truncate">
            <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-mono truncate">
              {site.domain}
              {displayPath === '/' ? '' : displayPath}
            </span>
          </div>

          <div className="w-16 hidden sm:block" />
        </div>

        <div className="aspect-[16/10] bg-neutral-100 dark:bg-neutral-950 overflow-hidden">
          <img
            src={displayScreenshot}
            alt={`${site.domain} preview`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Header metadata + actions */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
        <div className="space-y-4 max-w-2xl">
          <div className="flex items-center gap-3">
            <img
              src={site.faviconUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-xl border border-neutral-200 dark:border-neutral-800 object-cover"
            />
            <span className="text-sm font-medium text-neutral-600 dark:text-neutral-300">
              {site.domain}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white">
            {site.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Eye className="w-3.5 h-3.5" />
              <span>{site.views} views</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Copy className="w-3.5 h-3.5" />
              <span>
                {site.copies} copied · {site.copies14d} in 14 days
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[site.pageType, site.style, site.industry].map((chip) => (
              <span
                key={chip}
                className="px-3 py-1 rounded-full border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>

        {/* Action pills */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="relative inline-flex">
            <button
              type="button"
              onClick={() => handleCopyAction('prompt')}
              className="inline-flex items-center gap-2 h-10 pl-4 pr-3 rounded-l-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90"
            >
              {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>Copy as prompt</span>
            </button>
            <button
              type="button"
              onClick={() => setCopyMenuOpen((v) => !v)}
              aria-label="More copy options"
              className="inline-flex items-center justify-center h-10 px-2.5 rounded-r-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 border-l border-white/20 dark:border-black/15 hover:opacity-90"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {copyMenuOpen && (
              <div className="absolute right-0 top-11 w-44 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-1.5 shadow-lg z-20 text-xs">
                <button
                  type="button"
                  onClick={() => handleCopyAction('prompt')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Copy as prompt
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyAction('url')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Copy domain URL
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyAction('spec')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Copy design spec
                </button>
              </div>
            )}
          </div>

          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <span>Visit domain</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Design analysis & Prompt preview accordion */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-[22px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-5 space-y-2">
          <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">
            Design analysis
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {site.designAnalysis}
          </p>
        </div>

        <div className="rounded-[22px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-5">
          <button
            type="button"
            onClick={() => setPromptOpen((v) => !v)}
            className="w-full flex items-center justify-between text-left"
          >
            <span className="text-sm font-semibold text-neutral-950 dark:text-white">
              Prompt preview
            </span>
            <ChevronDown
              className={`w-4 h-4 text-neutral-500 transition-transform ${promptOpen ? 'rotate-180' : ''}`}
            />
          </button>
          {promptOpen && (
            <div className="mt-3 pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
              <p className="font-mono text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {site.promptPreview}
              </p>
              <button
                type="button"
                onClick={() => handleCopyAction('prompt')}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Copy prompt text
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Pages returned by server (capped at 5 free pages unless paid & unlocked) */}
      <section className="rounded-[22px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">
              Captured site pages ({site.pages.length} shown · limit {site.pagesLimit})
            </h2>
            <p className="text-xs text-neutral-500">
              Every listing includes 5 free pages. Click a page to inspect it in the browser frame above.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {site.pages.slice(0, 15).map((pg, idx) => (
            <button
              key={pg.index}
              type="button"
              onClick={() => setActivePageIndex(idx)}
              className={`text-left rounded-2xl border p-2.5 transition-colors ${
                activePageIndex === idx
                  ? 'border-neutral-950 dark:border-white bg-neutral-50 dark:bg-neutral-900'
                  : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
              }`}
            >
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 mb-2">
                <img src={pg.screenshotUrl} alt={pg.title} className="w-full h-full object-cover" />
              </div>
              <div className="font-mono text-[11px] text-neutral-900 dark:text-white truncate">
                {pg.path}
              </div>
            </button>
          ))}
        </div>

        {/* Extra pages pricing calculator */}
        <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-neutral-900 dark:text-white">
              Need more than 5 pages? Calculate exact cost
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
              <span>Pages:</span>
              <input
                type="number"
                min={6}
                max={2000}
                value={estimatePages}
                onChange={(e) => setEstimatePages(Math.max(6, Number(e.target.value) || 6))}
                aria-label="Estimated total pages"
                className="w-24 h-8 px-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 font-mono text-xs"
              />
              <span className="font-mono">
                ({estimatePages} - 5) × ₹{pricePerPageInr} ={' '}
                <strong className="text-neutral-950 dark:text-white">
                  ₹{estimateCostInr.toLocaleString()} INR
                </strong>
              </span>
            </div>
          </div>

          {!user ? (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="px-4 py-2 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Log in to continue
            </button>
          ) : site.isOwner ? (
            <button
              type="button"
              onClick={() => navigate(`/wallet?siteId=${site.id}&targetPages=${estimatePages}`)}
              className="px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-emerald-700"
            >
              Add {extraPagesCount} pages (₹{estimateCostInr.toLocaleString()})
            </button>
          ) : null}
        </div>
      </section>

      {/* Owner management controls */}
      {site.isOwner && (
        <section className="rounded-[22px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">
              Owner controls
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-800 text-xs font-medium"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{editing ? 'Cancel' : 'Edit listing'}</span>
              </button>
              {!confirmRemove ? (
                <button
                  type="button"
                  onClick={() => setConfirmRemove(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-red-200 dark:border-red-900 text-xs font-medium text-red-600 dark:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove my site</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRemoveSite}
                  className="px-3.5 py-1.5 rounded-full bg-red-600 text-white text-xs font-semibold"
                >
                  Confirm removal
                </button>
              )}
            </div>
          </div>

          {editing && (
            <form onSubmit={handleSaveEdit} className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm"
              />
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
              >
                Save changes
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

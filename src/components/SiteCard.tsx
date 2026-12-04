import React, { useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { SiteItem, SponsorItem } from '../types';

export function SiteCard({ site, isNew }: { site: SiteItem; isNew?: boolean }) {
  const { navigate, showToast } = useApp();
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleCopyUrl = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(site.url);
      setCopied(true);
      showToast(`Copied ${site.url}`);
      setTimeout(() => setCopied(false), 1800);
      await apiFetch(`/api/sites/${site.slug}/copy`, { method: 'POST' });
    } catch {
      showToast('Copy failed — use browser address bar');
    }
  };

  return (
    <article
      onClick={() => navigate(`/site/${site.slug}`)}
      className={`group cursor-pointer rounded-[22px] border border-neutral-200 dark:border-neutral-800/90 bg-white dark:bg-[#121419] p-3 hover:-translate-y-0.5 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all duration-200 ${
        isNew ? 'animate-card-enter ring-2 ring-emerald-500/40' : ''
      }`}
    >
      <div className="aspect-[4/3] rounded-[16px] overflow-hidden bg-neutral-100 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 relative">
        {!imgFailed ? (
          <img
            src={site.screenshotUrl}
            alt={`${site.domain} screenshot`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-neutral-100 dark:bg-neutral-900">
            <span className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              {site.domain}
            </span>
            <span className="text-xs text-neutral-500 mt-1">{site.pageType}</span>
          </div>
        )}
      </div>

      <div className="mt-3 px-1 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={site.faviconUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-[9px] border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 object-cover shrink-0"
          />
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold text-neutral-950 dark:text-white truncate leading-snug">
              {site.domain}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
              {site.pageType} · {site.category}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyUrl}
          aria-label={`Copy URL for ${site.domain}`}
          title="Copy site URL"
          className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-500"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
    </article>
  );
}

export function SponsoredFeedCard({ sponsor }: { sponsor: SponsorItem }) {
  return (
    <a
      href={sponsor.website}
      target="_blank"
      rel="noopener noreferrer"
      className="group block rounded-[22px] border border-neutral-200 dark:border-neutral-800/90 bg-white dark:bg-[#121419] p-3 hover:-translate-y-0.5 hover:border-emerald-500/40 transition-all duration-200"
    >
      <div className="aspect-[4/3] rounded-[16px] overflow-hidden bg-neutral-100 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 relative">
        <img
          src={sponsor.screenshotUrl}
          alt={sponsor.company}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
        />
      </div>

      <div className="mt-3 px-1 flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold text-neutral-950 dark:text-white truncate">
              {sponsor.company}
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold tracking-wide shrink-0">
              SPONSORED
            </span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
            {sponsor.tagline}
          </p>
        </div>

        <span className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-500 dark:text-neutral-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors shrink-0">
          <ArrowUpRight className="w-4 h-4" />
        </span>
      </div>
    </a>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpDown, Clock, Copy, Eye, X } from 'lucide-react';
import { HeroMarquee } from '../components/HeroMarquee';
import { SiteCard, SponsoredFeedCard } from '../components/SiteCard';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { SiteItem, SponsorItem } from '../types';

const PAGE_TYPE_CHIPS = ['All', 'Landing page', 'Dashboard', 'E-commerce', 'Blog', 'Portfolio'];

export function HomePage({ onCategoryCounts }: { onCategoryCounts: (counts: Record<string, number>) => void }) {
  const { stats, filters, setFilters, resetFilters, liveVerifiedSite, sponsors, openSubmitModal } = useApp();

  const [sites, setSites] = useState<SiteItem[]>([]);
  const [newlyAddedIds, setNewlyAddedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);

  const sentinelRef = useRef<HTMLDivElement>(null);

  const fetchFeed = useCallback(
    async (nextOffset: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const params = new URLSearchParams();
        if (filters.pageType && filters.pageType !== 'All') params.set('pageType', filters.pageType);
        if (filters.category) params.set('category', filters.category);
        if (filters.style) params.set('style', filters.style);
        if (filters.industry) params.set('industry', filters.industry);
        if (filters.color) params.set('color', filters.color);
        if (filters.stack) params.set('stack', filters.stack);
        params.set('sort', filters.sort);
        params.set('offset', String(nextOffset));
        params.set('limit', '8');

        const res = await apiFetch<{
          items: SiteItem[];
          hasMore: boolean;
          categoryCounts: Record<string, number>;
        }>(`/api/sites?${params.toString()}`);

        onCategoryCounts(res.categoryCounts || {});
        setHasMore(res.hasMore);
        setOffset(nextOffset + res.items.length);
        setSites((prev) => (append ? [...prev, ...res.items] : res.items));
      } catch {
        if (!append) setSites([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filters, onCategoryCounts]
  );

  useEffect(() => {
    fetchFeed(0, false);
  }, [fetchFeed]);

  // Slide newly verified live site into top of feed
  useEffect(() => {
    if (!liveVerifiedSite) return;
    setSites((prev) => {
      if (prev.some((s) => s.id === liveVerifiedSite.id)) return prev;
      return [liveVerifiedSite, ...prev];
    });
    setNewlyAddedIds((prev) => new Set(prev).add(liveVerifiedSite.id));
  }, [liveVerifiedSite]);

  // Infinite scroll observer
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loadingMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchFeed(offset, true);
        }
      },
      { rootMargin: '220px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, offset, fetchFeed]);

  const activeFeedSponsor: SponsorItem | undefined =
    sponsors.find((s) => s.placement === 'feed' && s.status === 'active') ||
    sponsors.find((s) => s.status === 'active');

  const hasSidebarFilter = Boolean(
    filters.category || filters.style || filters.industry || filters.color || filters.stack
  );

  // Interleave a Sponsored card every 4th item in the feed
  const feedElements: Array<{ kind: 'site'; site: SiteItem } | { kind: 'sponsor'; sponsor: SponsorItem; key: string }> = [];
  sites.forEach((site, index) => {
    feedElements.push({ kind: 'site', site });
    if ((index + 1) % 3 === 0 && activeFeedSponsor) {
      feedElements.push({
        kind: 'sponsor',
        sponsor: activeFeedSponsor,
        key: `sp-${index}-${activeFeedSponsor.id}`,
      });
    }
  });

  return (
    <div className="space-y-8">
      <HeroMarquee />

      {/* 3x2 Stats Grid with dotted dividers & monospace numbers */}
      <section aria-label="Live platform metrics" className="rounded-[22px] border border-neutral-200 dark:border-neutral-800/90 bg-white dark:bg-[#121419] overflow-hidden">
        <div className="grid grid-cols-2 md:grid-cols-3">
          <div className="p-4 sm:p-5 border-b border-r border-dotted border-neutral-300 dark:border-neutral-800">
            <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" aria-hidden="true" />
              <span>online</span>
            </div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold text-neutral-950 dark:text-white tabular-nums">
              {stats?.online ?? 13}
            </div>
          </div>

          <div className="p-4 sm:p-5 border-b md:border-r border-dotted border-neutral-300 dark:border-neutral-800">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">sites</div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold text-neutral-950 dark:text-white tabular-nums">
              {stats?.sites ?? 10}
            </div>
          </div>

          <div className="p-4 sm:p-5 border-b border-r md:border-r-0 border-dotted border-neutral-300 dark:border-neutral-800">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">pages</div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold text-neutral-950 dark:text-white tabular-nums">
              {stats?.pages ?? 50}
            </div>
          </div>

          <div className="p-4 sm:p-5 border-b md:border-b-0 md:border-r border-dotted border-neutral-300 dark:border-neutral-800">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">verified owners</div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold text-neutral-950 dark:text-white tabular-nums">
              {stats?.verifiedOwners ?? 12}
            </div>
          </div>

          <div className="p-4 sm:p-5 border-r border-dotted border-neutral-300 dark:border-neutral-800">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">categories</div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold text-neutral-950 dark:text-white tabular-nums">
              {stats?.categories ?? 6}
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">countries</div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold text-neutral-950 dark:text-white tabular-nums">
              {stats?.countries ?? 8}
            </div>
          </div>
        </div>
      </section>

      {/* Filter Chips & Sort Tabs */}
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {PAGE_TYPE_CHIPS.map((chip) => {
            const active = filters.pageType === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, pageType: chip }))}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
                    : 'border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                {chip}
              </button>
            );
          })}

          {hasSidebarFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-medium"
            >
              <span>
                {[filters.category, filters.style, filters.industry, filters.color, filters.stack]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sort Tabs */}
        <div className="inline-flex items-center gap-1 p-1 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 self-start md:self-auto shrink-0">
          <span className="pl-2 pr-1 text-neutral-400" aria-hidden="true">
            <ArrowUpDown className="w-3.5 h-3.5" />
          </span>
          {(
            [
              { id: 'latest', label: 'Latest', icon: Clock },
              { id: 'most-copied', label: 'Most copied', icon: Copy },
              { id: 'most-viewed', label: 'Most viewed', icon: Eye },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = filters.sort === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, sort: tab.id }))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Card Feed */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-[22px] border border-neutral-200 dark:border-neutral-800 p-3 animate-pulse"
            >
              <div className="aspect-[4/3] rounded-[16px] bg-neutral-200 dark:bg-neutral-800" />
              <div className="mt-3 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-2/3 rounded bg-neutral-200 dark:bg-neutral-800" />
                  <div className="h-3 w-1/2 rounded bg-neutral-200 dark:bg-neutral-800" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : sites.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-neutral-300 dark:border-neutral-700 p-12 text-center space-y-3">
          <p className="text-base font-semibold text-neutral-900 dark:text-white">
            No matching sites found
          </p>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Try clearing your active filters or submit a new live website to varkyro.
          </p>
          <div className="pt-2 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-full border border-neutral-200 dark:border-neutral-800 text-xs font-medium"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={() => openSubmitModal()}
              className="px-4 py-2 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold"
            >
              Add your site
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
            {feedElements.map((entry) =>
              entry.kind === 'site' ? (
                <SiteCard
                  key={entry.site.id}
                  site={entry.site}
                  isNew={newlyAddedIds.has(entry.site.id)}
                />
              ) : (
                <SponsoredFeedCard key={entry.key} sponsor={entry.sponsor} />
              )
            )}
          </div>

          {/* Infinite scroll sentinel & Loading more skeletons */}
          <div ref={sentinelRef} className="pt-4">
            {loadingMore && (
              <div className="space-y-4">
                <p className="text-center text-xs font-medium text-neutral-500">Loading more…</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="rounded-[22px] border border-neutral-200 dark:border-neutral-800 p-3 animate-pulse"
                    >
                      <div className="aspect-[4/3] rounded-[16px] bg-neutral-200 dark:bg-neutral-800" />
                      <div className="mt-3 h-4 w-1/2 rounded bg-neutral-200 dark:bg-neutral-800" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

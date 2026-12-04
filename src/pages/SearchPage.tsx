import React, { useEffect, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { SiteCard } from '../components/SiteCard';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { SiteItem } from '../types';

export function SearchPage({ initialQuery = '' }: { initialQuery?: string }) {
  const { navigate, openSubmitModal } = useApp();
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SiteItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{ items: SiteItem[] }>(
          `/api/sites?q=${encodeURIComponent(trimmed)}&limit=24`
        );
        setResults(res.items);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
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
        <span className="text-neutral-900 dark:text-white font-medium">Search</span>
      </nav>

      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950 dark:text-white">
          Search
        </h1>
        <div className="mt-5 relative">
          <Search className="w-5 h-5 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="dark dashboard, minimal pricing…"
            aria-label="Search listed sites on varkyro"
            className="w-full h-14 pl-12 pr-5 rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] text-base text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
          />
        </div>
      </div>

      {!query.trim() ? (
        <div className="rounded-[24px] border border-dashed border-neutral-300 dark:border-neutral-700 py-16 px-6 text-center space-y-2">
          <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
            Search verified sites listed on varkyro
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Filter by domain, page type, visual style, or industry.
          </p>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="aspect-[4/3] rounded-[22px] bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
          ))}
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-4">
          <p className="text-xs font-mono text-neutral-500">
            {results.length} {results.length === 1 ? 'result' : 'results'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {results.map((site) => (
              <SiteCard key={site.id} site={site} />
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-[24px] border border-dashed border-neutral-300 dark:border-neutral-700 py-16 px-6 text-center space-y-3">
          <p className="font-mono text-sm font-semibold text-neutral-900 dark:text-white">
            0 results
          </p>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            This site is not on varkyro yet
          </p>
          <button
            type="button"
            onClick={() => openSubmitModal(query.trim())}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90"
          >
            <span>Add your site</span>
          </button>
        </div>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  ChevronDown,
  ChevronRight,
  FileText,
  HeartHandshake,
  Layers,
  LayoutGrid,
  Package,
  Palette,
  Plug,
  Shapes,
  Sparkles,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VarkyroLogo } from './VarkyroLogo';

interface SidebarProps {
  categoryCounts?: Record<string, number>;
}

export function Sidebar({ categoryCounts = {} }: SidebarProps) {
  const {
    currentPath,
    navigate,
    filters,
    setFilters,
    resetFilters,
    stats,
    sponsors,
    mobileDrawerOpen,
    setMobileDrawerOpen,
  } = useApp();

  const [pagesOpen, setPagesOpen] = useState(true);
  const [componentsOpen, setComponentsOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [stylesOpen, setStylesOpen] = useState(false);
  const [industriesOpen, setIndustriesOpen] = useState(false);
  const [colorsOpen, setColorsOpen] = useState(false);
  const [stacksOpen, setStacksOpen] = useState(false);

  const sidebarSponsor =
    sponsors.find((s) => s.placement === 'sidebar' && s.status === 'active') ||
    sponsors.find((s) => s.status === 'active');

  const pageCategories = [
    { label: 'Landing page', count: categoryCounts['Landing page'] ?? 3 },
    { label: 'Navigation', count: categoryCounts['Navigation'] ?? 2 },
    { label: 'Search', count: categoryCounts['Search'] ?? 2 },
    { label: 'Empty states', count: categoryCounts['Empty states'] ?? 1 },
    { label: 'Blog & editorial', count: categoryCounts['Blog & editorial'] ?? 1 },
    { label: 'OG images', count: categoryCounts['OG images'] ?? 1 },
  ];

  const styleItems = ['Minimal', 'Dark mode', 'Editorial', 'Swiss'];
  const industryItems = ['Fintech', 'Developer Tools', 'Architecture', 'Hardware', 'Publishing', 'AI'];
  const colorItems = ['Alabaster', 'Obsidian', 'Emerald', 'Stone', 'Monochrome'];
  const stackItems = ['Next.js', 'React', 'Astro', 'Vite', 'Tailwind'];

  const isHomeAll =
    currentPath === '/' &&
    filters.pageType === 'All' &&
    !filters.category &&
    !filters.style &&
    !filters.industry &&
    !filters.color &&
    !filters.stack;

  const activeItemClass =
    'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-950 dark:text-white font-medium';
  const baseItemClass =
    'w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-sm text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100/70 dark:hover:bg-neutral-800/50 hover:text-neutral-950 dark:hover:text-white transition-colors text-left';

  const selectCategory = (key: 'category' | 'style' | 'industry' | 'color' | 'stack', value: string) => {
    setFilters((prev) => ({
      ...prev,
      pageType: 'All',
      category: '',
      style: '',
      industry: '',
      color: '',
      stack: '',
      [key]: prev[key] === value ? '' : value,
    }));
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between px-3 py-4 overflow-y-auto scrollbar-thin">
      <div className="space-y-6">
        {/* Browse */}
        <div>
          <div className="px-2.5 mb-1.5 text-xs font-medium text-neutral-400 dark:text-neutral-500">
            Browse
          </div>
          <nav className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                resetFilters();
                navigate('/');
              }}
              className={`${baseItemClass} ${isHomeAll ? activeItemClass : ''}`}
            >
              <span className="inline-flex items-center gap-2.5">
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span>All designs</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setComponentsOpen((v) => !v)}
              className={baseItemClass}
            >
              <span className="inline-flex items-center gap-2.5">
                <Layers className="w-4 h-4 shrink-0" />
                <span>Components</span>
              </span>
              {componentsOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              )}
            </button>
            {componentsOpen && (
              <div className="pl-7 space-y-0.5 py-0.5">
                {['Navigation', 'Search', 'Empty states'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => selectCategory('category', item)}
                    className={`${baseItemClass} text-xs py-1.5 ${
                      filters.category === item ? activeItemClass : ''
                    }`}
                  >
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setProductsOpen((v) => !v)}
              className={baseItemClass}
            >
              <span className="inline-flex items-center gap-2.5">
                <Package className="w-4 h-4 shrink-0" />
                <span>Products</span>
              </span>
              {productsOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              )}
            </button>
            {productsOpen && (
              <div className="pl-7 space-y-0.5 py-0.5">
                <button
                  type="button"
                  onClick={() => navigate('/skills')}
                  className={`${baseItemClass} text-xs py-1.5`}
                >
                  <span>Prompt packs</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/tooling')}
                  className={`${baseItemClass} text-xs py-1.5`}
                >
                  <span>Verification kit</span>
                </button>
              </div>
            )}
          </nav>
        </div>

        {/* Categories */}
        <div>
          <div className="px-2.5 mb-1.5 text-xs font-medium text-neutral-400 dark:text-neutral-500">
            Categories
          </div>
          <nav className="space-y-0.5">
            <button
              type="button"
              onClick={() => setPagesOpen((v) => !v)}
              className={baseItemClass}
            >
              <span className="inline-flex items-center gap-2.5">
                <FileText className="w-4 h-4 shrink-0" />
                <span>Pages</span>
              </span>
              {pagesOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              )}
            </button>
            {pagesOpen && (
              <div className="pl-7 space-y-0.5 py-0.5">
                {pageCategories.map((cat) => (
                  <button
                    key={cat.label}
                    type="button"
                    onClick={() => selectCategory('category', cat.label)}
                    className={`${baseItemClass} text-[13px] py-1.5 ${
                      currentPath === '/' && filters.category === cat.label ? activeItemClass : ''
                    }`}
                  >
                    <span className="truncate">{cat.label}</span>
                    <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                      {cat.count}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <button type="button" onClick={() => setStylesOpen((v) => !v)} className={baseItemClass}>
              <span className="inline-flex items-center gap-2.5">
                <Shapes className="w-4 h-4 shrink-0" />
                <span>Styles</span>
              </span>
              {stylesOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              )}
            </button>
            {stylesOpen && (
              <div className="pl-7 space-y-0.5 py-0.5">
                {styleItems.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => selectCategory('style', st)}
                    className={`${baseItemClass} text-[13px] py-1.5 ${
                      currentPath === '/' && filters.style === st ? activeItemClass : ''
                    }`}
                  >
                    <span>{st}</span>
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setIndustriesOpen((v) => !v)}
              className={baseItemClass}
            >
              <span className="inline-flex items-center gap-2.5">
                <Briefcase className="w-4 h-4 shrink-0" />
                <span>Industries</span>
              </span>
              {industriesOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              )}
            </button>
            {industriesOpen && (
              <div className="pl-7 space-y-0.5 py-0.5">
                {industryItems.map((ind) => (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => selectCategory('industry', ind)}
                    className={`${baseItemClass} text-[13px] py-1.5 ${
                      currentPath === '/' && filters.industry === ind ? activeItemClass : ''
                    }`}
                  >
                    <span>{ind}</span>
                  </button>
                ))}
              </div>
            )}

            <button type="button" onClick={() => setColorsOpen((v) => !v)} className={baseItemClass}>
              <span className="inline-flex items-center gap-2.5">
                <Palette className="w-4 h-4 shrink-0" />
                <span>Colours</span>
              </span>
              {colorsOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              )}
            </button>
            {colorsOpen && (
              <div className="pl-7 space-y-0.5 py-0.5">
                {colorItems.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => selectCategory('color', col)}
                    className={`${baseItemClass} text-[13px] py-1.5 ${
                      currentPath === '/' && filters.color === col ? activeItemClass : ''
                    }`}
                  >
                    <span>{col}</span>
                  </button>
                ))}
              </div>
            )}

            <button type="button" onClick={() => setStacksOpen((v) => !v)} className={baseItemClass}>
              <span className="inline-flex items-center gap-2.5">
                <Terminal className="w-4 h-4 shrink-0" />
                <span>Stacks</span>
              </span>
              {stacksOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              )}
            </button>
            {stacksOpen && (
              <div className="pl-7 space-y-0.5 py-0.5">
                {stackItems.map((sk) => (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => selectCategory('stack', sk)}
                    className={`${baseItemClass} text-[13px] py-1.5 ${
                      currentPath === '/' && filters.stack === sk ? activeItemClass : ''
                    }`}
                  >
                    <span>{sk}</span>
                  </button>
                ))}
              </div>
            )}
          </nav>
        </div>

        {/* Resources */}
        <div>
          <div className="px-2.5 mb-1.5 text-xs font-medium text-neutral-400 dark:text-neutral-500">
            Resources
          </div>
          <nav className="space-y-0.5">
            <button
              type="button"
              onClick={() => navigate('/skills')}
              className={`${baseItemClass} ${currentPath === '/skills' ? activeItemClass : ''}`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Skills</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/tooling')}
              className={`${baseItemClass} ${currentPath === '/tooling' ? activeItemClass : ''}`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Wrench className="w-4 h-4 shrink-0" />
                <span>Tooling</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/connect')}
              className={`${baseItemClass} ${currentPath === '/connect' ? activeItemClass : ''}`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Plug className="w-4 h-4 shrink-0" />
                <span>Connect</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/sponsor')}
              className={`${baseItemClass} ${currentPath === '/sponsor' ? activeItemClass : ''}`}
            >
              <span className="inline-flex items-center gap-2.5">
                <HeartHandshake className="w-4 h-4 shrink-0" />
                <span>Sponsor</span>
              </span>
            </button>
          </nav>
        </div>
      </div>

      {/* Bottom Sponsored + Dark Analytics cards */}
      <div className="mt-6 space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800/80">
        {sidebarSponsor && (
          <a
            href={sidebarSponsor.website}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-2.5 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors group"
          >
            <div className="aspect-[16/10] rounded-[14px] overflow-hidden bg-neutral-100 dark:bg-neutral-900 mb-2">
              <img
                src={sidebarSponsor.screenshotUrl}
                alt={sidebarSponsor.company}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
              />
            </div>
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                {sidebarSponsor.company}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold tracking-wide shrink-0">
                SPONSORED
              </span>
            </div>
            <p className="mt-1 px-0.5 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1">
              {sidebarSponsor.tagline}
            </p>
          </a>
        )}

        {/* Dark Analytics Card */}
        <div className="rounded-[20px] bg-[#111318] text-white p-4 border border-neutral-800">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-neutral-200 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" aria-hidden="true" />
              <span className="font-mono tabular-nums">{stats?.online ?? 13} online</span>
            </span>
            <span className="text-neutral-400">Last 24h</span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums">
            {(stats?.visitors24h ?? 2640).toLocaleString()}
          </div>
          {/* Yellow sparkline */}
          <svg viewBox="0 0 180 34" className="w-full h-8 mt-2" fill="none" aria-hidden="true">
            <path
              d="M2 28L20 22L38 25L56 17L74 19L92 12L110 15L128 9L146 11L164 5L178 3"
              stroke="#FACC15"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <button
            type="button"
            onClick={() => navigate('/analytics')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-neutral-300 hover:text-white transition-colors"
          >
            <span>Analytics</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Navigation drawer — closed by default, opens when clicking the ☰ menu */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full bg-white dark:bg-[#0B0C0F] border-r border-neutral-200 dark:border-neutral-800 z-10 flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 shrink-0">
              <VarkyroLogo variant="lockup" size="sm" />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{sidebarContent}</div>
          </aside>
        </div>
      )}
    </>
  );
}

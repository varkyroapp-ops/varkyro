import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  HeartHandshake,
  LayoutDashboard,
  LineChart,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  Plug,
  Plus,
  Search,
  Sun,
  Wallet,
  Globe,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { SiteItem } from '../types';
import { VarkyroLogo } from './VarkyroLogo';

export function Header() {
  const {
    theme,
    toggleTheme,
    navigate,
    user,
    logout,
    openSubmitModal,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    setFilters,
  } = useApp();

  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<SiteItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLDivElement>(null);

  // Ctrl+K / Cmd+K / "/" keyboard shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setDropdownOpen(true);
      } else if (!isInput && e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setDropdownOpen(true);
      } else if (e.key === 'Escape') {
        setDropdownOpen(false);
        setAvatarMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Outside click closes dropdowns
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (avatarRef.current && !avatarRef.current.contains(e.target as Node)) {
        setAvatarMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Live search suggestions against listed sites on varkyro
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await apiFetch<{ items: SiteItem[] }>(
          `/api/sites?q=${encodeURIComponent(trimmed)}&limit=6`
        );
        setSuggestions(res.items);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 160);
    return () => clearTimeout(timer);
  }, [query]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore browser fullscreen denial
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDropdownOpen(false);
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const quickTags = [
    { label: 'Landing page', type: 'pageType' as const },
    { label: 'Dashboard', type: 'pageType' as const },
    { label: 'Dark mode', type: 'style' as const },
    { label: 'Minimal', type: 'style' as const },
  ];

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-neutral-200 dark:border-neutral-800/80 bg-white/95 dark:bg-[#0B0C0F]/95 backdrop-blur-md">
      <div className="h-full px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: three-line menu toggle + logo */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen((prev) => !prev)}
            aria-expanded={mobileDrawerOpen}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-emerald-500"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-emerald-500 rounded-lg"
          >
            <VarkyroLogo variant="lockup" size="md" />
          </a>
        </div>

        {/* Desktop wide search field with magnifier & Ctrl K badge */}
        <div className="hidden lg:block flex-1 max-w-xl relative" ref={dropdownRef}>
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="Search sites, styles, or domains…"
              aria-label="Search listed sites"
              className="w-full h-10 pl-10 pr-16 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/70 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600 transition-colors"
            />
            <kbd className="absolute right-3 px-1.5 py-0.5 text-[11px] font-mono text-neutral-500 dark:text-neutral-400 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md pointer-events-none">
              Ctrl K
            </kbd>
          </form>

          {dropdownOpen && (
            <div className="absolute left-0 right-0 mt-2 rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-3 shadow-lg z-50">
              {!query.trim() ? (
                <div>
                  <p className="px-2 py-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Quick filters
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5 px-1">
                    {quickTags.map((tag) => (
                      <button
                        key={tag.label}
                        type="button"
                        onClick={() => {
                          setFilters((prev) => ({
                            ...prev,
                            [tag.type]: tag.label,
                          }));
                          setDropdownOpen(false);
                          navigate('/');
                        }}
                        className="px-3 py-1.5 text-xs font-medium rounded-full border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 transition-colors"
                      >
                        {tag.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : searching ? (
                <div className="px-3 py-4 text-sm text-neutral-500">Searching varkyro…</div>
              ) : suggestions.length > 0 ? (
                <div className="space-y-1">
                  {suggestions.map((site) => (
                    <button
                      key={site.id}
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        navigate(`/site/${site.slug}`);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800/80 text-left transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={site.faviconUrl}
                          alt={site.domain}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 rounded-lg border border-neutral-200 dark:border-neutral-700 object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                            {site.domain}
                          </div>
                          <div className="text-xs text-neutral-500 truncate">
                            {site.pageType} · {site.style}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-neutral-400 shrink-0" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
                    }}
                    className="w-full mt-1 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline px-2 py-1 text-left"
                  >
                    View all search results for "{query.trim()}"
                  </button>
                </div>
              ) : (
                <div className="px-3 py-4 text-center space-y-2.5">
                  <div className="text-sm font-medium text-neutral-900 dark:text-white">
                    0 results — This site is not on varkyro yet
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const typed = query.trim();
                      setDropdownOpen(false);
                      openSubmitModal(typed);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition-opacity"
                  >
                    Add your site
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right controls: Mobile vs Desktop */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Desktop icon buttons */}
          <button
            type="button"
            onClick={() => navigate('/connect')}
            title="Connect & Verify"
            aria-label="Connect"
            className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-full text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
          >
            <Plug className="w-[18px] h-[18px]" />
          </button>

          {/* Analytics (visible mobile & desktop) */}
          <button
            type="button"
            onClick={() => navigate('/analytics')}
            title="Analytics"
            aria-label="Analytics"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
          >
            <LineChart className="w-[18px] h-[18px]" />
          </button>

          {/* Mobile Search icon */}
          <button
            type="button"
            onClick={() => navigate('/search')}
            aria-label="Search"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          {/* Theme Sun/Moon toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label="Toggle color theme"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
          >
            {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          {/* Desktop fullscreen toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle fullscreen"
            aria-label="Toggle fullscreen"
            className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-full text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
          >
            {isFullscreen ? <Minimize2 className="w-[18px] h-[18px]" /> : <Maximize2 className="w-[18px] h-[18px]" />}
          </button>

          {/* Desktop Sponsor text link */}
          <a
            href="/sponsor"
            onClick={(e) => {
              e.preventDefault();
              navigate('/sponsor');
            }}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
          >
            <HeartHandshake className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Sponsor</span>
          </a>

          {/* Auth / Avatar menu */}
          {user ? (
            <div className="relative" ref={avatarRef}>
              <button
                type="button"
                onClick={() => setAvatarMenuOpen((o) => !o)}
                aria-label="Account menu"
                className="inline-flex items-center gap-1.5 h-9 pl-1.5 pr-2.5 rounded-full border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0"
              >
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center uppercase">
                  {user.name.charAt(0)}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-neutral-500 hidden sm:inline" />
              </button>

              {avatarMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-2 shadow-lg z-50">
                  <div className="px-3 py-2 border-b border-neutral-100 dark:border-neutral-800">
                    <div className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                      {user.name}
                    </div>
                    <div className="text-xs text-neutral-500 truncate">{user.email}</div>
                  </div>
                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        navigate('/dashboard');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Dashboard</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        navigate('/dashboard?tab=sites');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors"
                    >
                      <Globe className="w-4 h-4" />
                      <span>My sites</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        navigate('/wallet');
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Wallet className="w-4 h-4" />
                        <span>Wallet</span>
                      </span>
                      <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
                        ₹{user.walletBalanceInr}
                      </span>
                    </button>
                  </div>
                  <div className="pt-1 border-t border-neutral-100 dark:border-neutral-800">
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex items-center h-9 px-3 sm:px-3.5 rounded-full border border-neutral-200 dark:border-neutral-800 text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
            >
              Log in
            </button>
          )}

          <button
            type="button"
            onClick={() => openSubmitModal()}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 sm:px-4 rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-medium text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Submit</span>
          </button>
        </div>
      </div>
    </header>
  );
}

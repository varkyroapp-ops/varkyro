import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, setAuthToken } from '../lib/api';
import type { AuthUser, SiteItem, SponsorItem, StatsData } from '../types';

export interface FilterState {
  pageType: string;
  category: string;
  style: string;
  industry: string;
  color: string;
  stack: string;
  sort: 'latest' | 'most-copied' | 'most-viewed';
}

interface AppContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currentPath: string;
  navigate: (path: string) => void;
  user: AuthUser | null;
  authLoading: boolean;
  googleClientId: string | null;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  stats: StatsData | null;
  refreshStats: () => Promise<void>;
  sponsors: SponsorItem[];
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;
  liveVerifiedSite: SiteItem | null;
  isSubmitOpen: boolean;
  submitPrefillDomain: string;
  openSubmitModal: (prefillDomain?: string) => void;
  closeSubmitModal: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const defaultFilters: FilterState = {
  pageType: 'All',
  category: '',
  style: '',
  industry: '',
  color: '',
  stack: '',
  sort: 'latest',
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = localStorage.getItem('varkyro-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/'
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [sponsors, setSponsors] = useState<SponsorItem[]>([]);
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [liveVerifiedSite, setLiveVerifiedSite] = useState<SiteItem | null>(null);
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [submitPrefillDomain, setSubmitPrefillDomain] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('varkyro-theme', theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const navigate = useCallback((path: string) => {
    if (typeof window !== 'undefined' && window.location.pathname + window.location.search !== path) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
    setMobileDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const handlePop = () => {
      setCurrentPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await apiFetch<{ user: AuthUser | null; googleClientId: string | null }>('/api/auth/me');
      setUser(res.user);
      setGoogleClientId(res.googleClientId);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const data = await apiFetch<StatsData>('/api/stats');
      setStats(data);
    } catch {
      // ignore transient error
    }
  }, []);

  const loadSponsors = useCallback(async () => {
    try {
      const data = await apiFetch<{ sponsors: SponsorItem[] }>('/api/sponsors');
      setSponsors(data.sponsors);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshAuth();
    refreshStats();
    loadSponsors();
  }, [refreshAuth, refreshStats, loadSponsors]);

  // Live SSE for online visitor counter & newly verified site slide-in
  useEffect(() => {
    const es = new EventSource('/api/events/live');
    es.addEventListener('online', (e) => {
      try {
        const parsed = JSON.parse((e as MessageEvent).data) as { online: number };
        setStats((prev) => (prev ? { ...prev, online: parsed.online } : prev));
      } catch {
        // ignore
      }
    });
    es.addEventListener('site_verified', (e) => {
      try {
        const site = JSON.parse((e as MessageEvent).data) as SiteItem;
        setLiveVerifiedSite(site);
        refreshStats();
      } catch {
        // ignore
      }
    });
    return () => {
      es.close();
    };
  }, [refreshStats]);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    showToast('Signed out');
    navigate('/');
  }, [navigate, showToast]);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
  }, []);

  const openSubmitModal = useCallback((prefillDomain = '') => {
    setSubmitPrefillDomain(prefillDomain);
    setIsSubmitOpen(true);
  }, []);

  const closeSubmitModal = useCallback(() => {
    setIsSubmitOpen(false);
    setSubmitPrefillDomain('');
  }, []);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        currentPath,
        navigate,
        user,
        authLoading,
        googleClientId,
        setUser,
        refreshAuth,
        logout,
        stats,
        refreshStats,
        sponsors,
        filters,
        setFilters,
        resetFilters,
        liveVerifiedSite,
        isSubmitOpen,
        submitPrefillDomain,
        openSubmitModal,
        closeSubmitModal,
        toastMessage,
        showToast,
        mobileDrawerOpen,
        setMobileDrawerOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

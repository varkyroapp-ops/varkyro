import React, { useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HelpPanel } from './components/HelpPanel';
import { Sidebar } from './components/Sidebar';
import { SubmitModal } from './components/SubmitModal';
import { AppProvider, useApp } from './context/AppContext';
import { AuthPage } from './pages/AuthPages';
import {
  AnalyticsPage,
  ConnectPage,
  NotFoundPage,
  PrivacyPage,
  SitemapPage,
  SkillsPage,
  SponsorPage,
  TermsPage,
  ToolingPage,
} from './pages/AuxiliaryPages';
import { DashboardPage } from './pages/DashboardPage';
import { DetailPage } from './pages/DetailPage';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { WalletPage } from './pages/WalletPage';

function AppShell() {
  const { currentPath, toastMessage } = useApp();
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});

  const [pathname, searchString] = currentPath.split('?');
  const searchParams = new URLSearchParams(searchString || '');

  const renderPage = () => {
    if (pathname === '/' || pathname === '') {
      return <HomePage onCategoryCounts={setCategoryCounts} />;
    }
    if (pathname.startsWith('/site/')) {
      const slug = pathname.replace('/site/', '').split('/')[0];
      return <DetailPage slug={slug} />;
    }
    if (pathname === '/search') {
      return <SearchPage initialQuery={searchParams.get('q') || ''} />;
    }
    if (pathname === '/login') return <AuthPage mode="login" />;
    if (pathname === '/signup') return <AuthPage mode="signup" />;
    if (pathname === '/forgot-password') return <AuthPage mode="forgot" />;
    if (pathname === '/dashboard') return <DashboardPage />;
    if (pathname === '/wallet') return <WalletPage />;
    if (pathname === '/connect') return <ConnectPage />;
    if (pathname === '/skills') return <SkillsPage />;
    if (pathname === '/tooling') return <ToolingPage />;
    if (pathname === '/analytics') return <AnalyticsPage />;
    if (pathname === '/sponsor') return <SponsorPage />;
    if (pathname === '/privacy') return <PrivacyPage />;
    if (pathname === '/terms') return <TermsPage />;
    if (pathname === '/sitemap') return <SitemapPage />;
    return <NotFoundPage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0B0C0F] text-neutral-950 dark:text-neutral-100">
      <Header />
      <div className="flex-1 flex">
        <Sidebar categoryCounts={categoryCounts} />
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <main className="px-4 sm:px-8 py-6 sm:py-8">{renderPage()}</main>
          <Footer />
        </div>
      </div>

      <SubmitModal />
      <HelpPanel />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

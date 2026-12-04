import React from 'react';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { navigate } = useApp();

  const links = [
    { label: 'Products', path: '/tooling' },
    { label: 'Sitemap', path: '/sitemap' },
    { label: 'Privacy', path: '/privacy' },
    { label: 'Terms', path: '/terms' },
  ];

  return (
    <footer className="mt-16 border-t border-neutral-200 dark:border-neutral-800/80 py-8 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            © 2026 varkyro. Screenshots belong to their respective owners and are shown with their permission.
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-neutral-700 dark:text-neutral-300">
            {links.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.path);
                }}
                className="hover:text-neutral-950 dark:hover:text-white hover:underline transition-colors"
              >
                {item.label}
              </a>
            ))}
            <span className="text-neutral-400">·</span>
            <a
              href="mailto:VARKYRO.app@gmail.com"
              className="font-mono text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors"
            >
              VARKYRO.app@gmail.com
            </a>
          </div>
        </div>

        {/* Inline SVG social links */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <a
            href="https://varkyro.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="varkyro Website"
            className="w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
          </a>
          <a
            href="https://www.instagram.com/varkyro.c"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="varkyro on Instagram"
            className="w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
          </a>
          <a
            href="https://x.com/VARKYRO"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="varkyro on X"
            className="w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
          <a
            href="https://www.linkedin.com/in/kunal-sagar-7a81a6454"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="varkyro on LinkedIn"
            className="w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
              <rect width="4" height="12" x="2" y="9" />
              <circle cx="4" cy="4" r="2" />
            </svg>
          </a>
          <a
            href="https://www.youtube.com/@VarkyroHub"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="varkyro on YouTube"
            className="w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-[#FF0000] dark:hover:text-[#FF0000] hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
          </a>
          <a
            href="mailto:VARKYRO.app@gmail.com"
            aria-label="Email varkyro"
            className="w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect width="20" height="16" x="2" y="4" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}

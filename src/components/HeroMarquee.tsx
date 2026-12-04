import React from 'react';

const MARQUEE_ROW_1 = [
  { src: '/src/assets/images/site_fintech_landing_1796391174197.jpg', alt: 'Treasure fintech landing preview' },
  { src: '/src/assets/images/site_ai_workspace_1796391178419.jpg', alt: 'CloudPulse dark dashboard preview' },
  { src: '/src/assets/images/site_architect_studio_1796391176077.jpg', alt: 'Architectura studio portfolio preview' },
  { src: '/src/assets/images/site_commerce_audio_1796391175134.jpg', alt: 'Audionic hardware storefront preview' },
];

const MARQUEE_ROW_2 = [
  { src: '/src/assets/images/site_devtools_docs_1796391176071.jpg', alt: 'Axon API platform preview' },
  { src: '/src/assets/images/site_editorial_journal_1796391176047.jpg', alt: 'The Dialogue editorial preview' },
  { src: '/src/assets/images/site_fintech_landing_1796391174197.jpg', alt: 'Fintech showcase preview' },
  { src: '/src/assets/images/site_ai_workspace_1796391178419.jpg', alt: 'Observability workspace preview' },
];

export function HeroMarquee() {
  return (
    <section className="relative overflow-hidden rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0E1015] px-6 sm:px-10 py-14 sm:py-20 marquee-container">
      {/* Bright, sharp, vibrant opposite-direction background preview marquee */}
      <div
        className="pointer-events-none select-none absolute inset-0 flex flex-col justify-center gap-4 py-4"
        style={{
          maskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
        }}
        aria-hidden="true"
      >
        {/* Row 1: Smooth left scroll */}
        <div className="flex w-max animate-marquee-left">
          {[0, 1].map((copyIdx) => (
            <div key={`r1-half-${copyIdx}`} className="flex gap-4 pr-4 shrink-0">
              {MARQUEE_ROW_1.map((item, idx) => (
                <div
                  key={`r1-${copyIdx}-${idx}`}
                  className="w-52 sm:w-64 aspect-[4/3] rounded-[18px] overflow-hidden border border-white/90 dark:border-neutral-700/90 bg-white dark:bg-neutral-900 shadow-md shrink-0"
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    className="w-full h-full object-cover brightness-[1.04] contrast-[1.04] saturate-[1.12]"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Row 2: Smooth right scroll */}
        <div className="flex w-max animate-marquee-right">
          {[0, 1].map((copyIdx) => (
            <div key={`r2-half-${copyIdx}`} className="flex gap-4 pr-4 shrink-0">
              {MARQUEE_ROW_2.map((item, idx) => (
                <div
                  key={`r2-${copyIdx}-${idx}`}
                  className="w-52 sm:w-64 aspect-[4/3] rounded-[18px] overflow-hidden border border-white/90 dark:border-neutral-700/90 bg-white dark:bg-neutral-900 shadow-md shrink-0"
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    className="w-full h-full object-cover brightness-[1.04] contrast-[1.04] saturate-[1.12]"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Measured left-side scrim so hero heading stays bold and crisp while right preview cards remain bright and sharp */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white via-white/92 via-44% to-transparent dark:from-[#0E1015] dark:via-[#0E1015]/92 dark:via-44% dark:to-transparent"
        aria-hidden="true"
      />

      {/* Foreground Hero Copy */}
      <div className="relative z-10 max-w-xl">
        <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-[-0.035em] leading-[1.05] text-balance drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)] dark:drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
          <span className="block text-neutral-950 dark:text-white">Showcase your site,</span>
          <span className="block text-neutral-500 dark:text-neutral-400">ready to share.</span>
        </h1>
        <p className="mt-4 text-sm sm:text-base text-neutral-700 dark:text-neutral-300 max-w-lg leading-relaxed">
          Submit your live website, verify domain ownership in minutes, and publish a shareable visual showcase. Five free pages included for every site.
        </p>
      </div>
    </section>
  );
}

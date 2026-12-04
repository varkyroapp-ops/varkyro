import React from 'react';

interface VarkyroLogoProps {
  variant?: 'lockup' | 'mark';
  size?: 'sm' | 'md' | 'lg';
  monochrome?: boolean;
}

export function VarkyroLogo({ variant = 'lockup', size = 'md', monochrome = false }: VarkyroLogoProps) {
  const boxSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-[17px]' : size === 'lg' ? 'text-[23px]' : 'text-[19px]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className={`${boxSize} shrink-0`}
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="10.5"
          className={
            monochrome
              ? 'fill-current'
              : 'fill-neutral-950 dark:fill-white stroke-neutral-200 dark:stroke-neutral-700'
          }
          strokeWidth="1"
        />
        {/* Primary geometric arm */}
        <path
          d="M10 11.5H15.4L21.7 28.4H16.9L10 11.5Z"
          className={monochrome ? 'fill-white dark:fill-neutral-950' : 'fill-white dark:fill-neutral-950'}
        />
        {/* Secondary interlocking emerald arm */}
        <path
          d="M30 11.5H24.6L19.9 24.1L22.3 29.8L30 11.5Z"
          fill={monochrome ? 'currentColor' : '#10B981'}
          fillOpacity={monochrome ? 0.65 : 1}
        />
        {/* Precision highlight seam */}
        <path
          d="M19.6 24.6L24.8 12"
          stroke={monochrome ? '#FFFFFF' : '#D1FAE5'}
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      </svg>
      {variant === 'lockup' && (
        <span
          className={`${textSize} font-display font-bold tracking-[-0.04em] text-neutral-950 dark:text-white leading-none`}
        >
          varkyro
        </span>
      )}
    </span>
  );
}

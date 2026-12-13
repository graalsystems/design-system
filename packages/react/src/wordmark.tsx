// SPDX-License-Identifier: Apache-2.0
import { cn } from './cn.js';

/**
 * What `Wordmark` reads of a resolved theme (`ResolvedTheme` of @graalsystems/theme is assignable to it):
 * the product's name and its two logo files, served same-origin.
 */
export interface WordmarkTheme {
  product_name: string;
  /** Drawn on the light mode; alone, it serves both modes. */
  logo?: string;
  /** Drawn on the dark mode; alone, it serves both modes. */
  logo_dark?: string;
}

/**
 * The product's wordmark: its name, in its own letters, beside its logo. Without a logo file in the
 * theme it draws a plain geometric glyph (a stage and its next step) in the primary colour.
 */
export function Wordmark({
  theme,
  className,
  compact = false,
  tile = false,
}: {
  theme: WordmarkTheme;
  className?: string;
  /** Hide the name visually (it stays for screen readers): a collapsed navigation. */
  compact?: boolean;
  /** The default glyph as a 26 px square filled with the primary colour (the navigation's header). */
  tile?: boolean;
}) {
  const light = theme.logo ?? theme.logo_dark;
  const dark = theme.logo_dark ?? theme.logo;
  return (
    <span
      data-slot="wordmark"
      className={cn('inline-flex min-w-0 items-center gap-2 text-foreground', className)}
    >
      {light && dark ? (
        <>
          {/* A served file: any image optimiser would only add a hop in front of a same-origin asset. */}
          <img
            data-testid="wordmark-logo-dark"
            src={dark}
            alt=""
            className="hidden h-5 w-auto max-w-32 shrink-0 dark:block"
          />
          <img
            data-testid="wordmark-logo-light"
            src={light}
            alt=""
            className="block h-5 w-auto max-w-32 shrink-0 dark:hidden"
          />
        </>
      ) : tile ? (
        <span
          data-testid="wordmark-tile"
          className="grid size-[26px] shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"
        >
          <svg aria-hidden viewBox="0 0 20 20" className="size-[18px]" fill="none">
            <circle cx="6.5" cy="10" r="2.5" fill="currentColor" />
            <path d="M10.5 10h5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
        </span>
      ) : (
        <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0" fill="none">
          <rect x="1.5" y="1.5" width="17" height="17" rx="4" stroke="currentColor" strokeOpacity="0.35" />
          <circle cx="7" cy="10" r="2.5" className="fill-primary" />
          <path d="M10.5 10h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}
      {/* An organisation chooses its own name (up to 40 characters): a long one is cut, the title says it whole. */}
      <span
        className={cn(
          'max-w-[14rem] min-w-0 truncate text-[15px] font-semibold tracking-tight',
          compact && 'sr-only',
        )}
        title={theme.product_name}
      >
        {theme.product_name}
      </span>
    </span>
  );
}

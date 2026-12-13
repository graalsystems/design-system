// SPDX-License-Identifier: Apache-2.0
import { useEffect } from 'react';
import { Container, Logo, Toaster, TooltipProvider, cn } from '@graalsystems/react';
import { ComponentsPage } from './pages/components.js';
import { ScalesPage } from './pages/scales.js';
import { ThemingPage } from './pages/theming.js';
import { TokensPage } from './pages/tokens.js';
import { PAGES, applyState, navigate, useUrlState, type PageId } from './state.js';
import { MODES, THEME_IDS } from './themes.js';

const PAGE_LABELS: Record<PageId, string> = {
  tokens: 'Tokens',
  scales: 'Scales',
  components: 'Components',
  theming: 'Theming',
};

function Segmented<T extends string>({
  label,
  values,
  current,
  onPick,
  testid,
}: {
  label: string;
  values: readonly T[];
  current: T;
  onPick: (value: T) => void;
  testid: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-1 text-xs">
      <span className="mr-1 text-muted-foreground">{label}</span>
      {values.map((value) => (
        <button
          key={value}
          type="button"
          data-testid={`${testid}-${value}`}
          aria-pressed={value === current}
          onClick={() => onPick(value)}
          className={cn(
            'h-7 rounded-md border px-2 text-xs transition-colors',
            value === current
              ? 'border-primary-line bg-primary-subtle text-primary-text'
              : 'border-border text-muted-foreground hover:bg-surface-2 hover:text-foreground',
          )}
        >
          {value}
        </button>
      ))}
    </div>
  );
}

export function App() {
  const state = useUrlState();
  useEffect(() => {
    applyState(state);
  }, [state]);

  const page = (() => {
    switch (state.page) {
      case 'tokens':
        return <TokensPage theme={state.theme} mode={state.mode} />;
      case 'scales':
        return <ScalesPage />;
      case 'components':
        return <ComponentsPage section={state.section} bare={state.bare} />;
      case 'theming':
        return <ThemingPage />;
    }
  })();

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background text-foreground" data-app-theme={state.theme}>
        {!state.bare && (
          <header className="sticky top-0 z-40 border-b border-border bg-surface-1">
            <Container size="wide" className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
              <Logo className="h-6" />
              <nav aria-label="Pages" className="flex gap-1">
                {PAGES.map((id) => (
                  <button
                    key={id}
                    type="button"
                    data-testid={`page-${id}`}
                    aria-current={id === state.page ? 'page' : undefined}
                    onClick={() => navigate({ page: id, section: null })}
                    className={cn(
                      'h-8 rounded-md px-3 text-sm transition-colors',
                      id === state.page
                        ? 'bg-surface-3 text-foreground'
                        : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground',
                    )}
                  >
                    {PAGE_LABELS[id]}
                  </button>
                ))}
              </nav>
              <div className="ml-auto flex flex-wrap items-center gap-4">
                <Segmented
                  label="Theme"
                  testid="theme"
                  values={THEME_IDS}
                  current={state.theme}
                  onPick={(theme) => navigate({ theme })}
                />
                <Segmented
                  label="Mode"
                  testid="mode"
                  values={MODES}
                  current={state.mode}
                  onPick={(mode) => navigate({ mode })}
                />
              </div>
            </Container>
          </header>
        )}
        <main
          className={cn(state.bare ? 'p-6' : 'mx-auto w-full max-w-[1400px] px-6 py-8')}
          data-ready="true"
        >
          {page}
        </main>
        <Toaster theme={state.mode} />
      </div>
    </TooltipProvider>
  );
}

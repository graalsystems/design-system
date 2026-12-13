// SPDX-License-Identifier: Apache-2.0
import { Code, Heading, Lead } from '@graalsystems/react';
import { SECTIONS } from '../sections/index.js';
import { navigate } from '../state.js';

const GROUPS = Array.from(new Set(SECTIONS.map((section) => section.group)));

export function ComponentsPage({ section, bare }: { section: string | null; bare: boolean }) {
  const shown = section ? SECTIONS.filter((candidate) => candidate.id === section) : SECTIONS;
  return (
    <div className="space-y-12" data-page="components">
      {!section && (
        <div className="space-y-2">
          <Heading as="h1" size="xl">
            Components
          </Heading>
          <Lead>
            One section per module of <Code>@graalsystems/react</Code> ({SECTIONS.length} modules), with its
            variants, tones, sizes and states.
          </Lead>
          {!bare && (
            <nav aria-label="Groups" className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-sm">
              {GROUPS.map((group) => (
                <a key={group} className="text-primary-text hover:underline" href={`#group-${group}`}>
                  {group}
                </a>
              ))}
            </nav>
          )}
        </div>
      )}
      {shown.length === 0 && <p className="text-sm text-danger-text">Unknown section: {section}</p>}
      {(section ? [null] : GROUPS).map((group) => {
        const items = group === null ? shown : shown.filter((candidate) => candidate.group === group);
        return (
          <div key={group ?? 'single'} className="space-y-10" id={group ? `group-${group}` : undefined}>
            {group && (
              <Heading as="h2" size="lg" className="border-b border-border pb-2">
                {group}
              </Heading>
            )}
            {items.map((item) => (
              <section key={item.id} data-section={item.id} id={item.id} className="scroll-mt-20 space-y-4">
                <div className="flex items-baseline gap-3">
                  <Heading as="h3" size="md">
                    {item.title}
                  </Heading>
                  <Code>@graalsystems/react/{item.id}</Code>
                  {!bare && !section && (
                    <a
                      className="text-xs text-muted-foreground hover:text-foreground hover:underline"
                      href={`?page=components&section=${item.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        navigate({ page: 'components', section: item.id });
                      }}
                    >
                      Isolate
                    </a>
                  )}
                </div>
                <div>{item.render()}</div>
              </section>
            ))}
          </div>
        );
      })}
    </div>
  );
}

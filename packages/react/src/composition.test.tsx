// SPDX-License-Identifier: Apache-2.0
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { SparklesIcon } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/render.js';
import { BreadcrumbBase, Breadcrumbs } from './breadcrumbs.js';
import { CardWithHeader } from './card.js';
import { Drawer } from './drawer.js';
import { NativeSelect } from './native-select.js';
import { TBody, TD, TH, THead, Table, TR } from './table.js';
import { TabsLink, TabsLinkList, tabClasses } from './tabs.js';

describe('CardWithHeader', () => {
  it('a string title is a level-2 heading, with eyebrow and action', () => {
    render(<CardWithHeader title="Spend" eyebrow="Month" action={<button type="button">Open</button>} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Spend' })).toBeTruthy();
    expect(screen.getByText('Month')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open' })).toBeTruthy();
  });

  it('is a Card: data-slot, surface radius, hairline', () => {
    const { container } = render(<CardWithHeader title="x">body</CardWithHeader>);
    const card = container.firstElementChild;
    expect(card?.getAttribute('data-slot')).toBe('card');
    expect(card?.className).toContain('rounded-xl');
    expect(card?.className).toContain('ring-border');
    expect(within(card as HTMLElement).getByText('body')).toBeTruthy();
  });

  it('without title, eyebrow or action there is no header', () => {
    const { container } = render(<CardWithHeader>body</CardWithHeader>);
    expect(container.querySelector('[data-slot="card-header"]')).toBeNull();
  });

  it('padding and interactive change the classes; verbatimTitle is marked', () => {
    const { container } = render(
      <CardWithHeader title="Acme" verbatimTitle padding="lg" interactive>
        x
      </CardWithHeader>,
    );
    expect(container.firstElementChild?.className).toContain('--spacing(8)');
    expect(container.firstElementChild?.className).toContain('hover:ring-input');
    expect(screen.getByRole('heading').getAttribute('data-verbatim')).toBe('true');
  });

  it('an icon draws a decorative tile before the title', () => {
    const { container } = render(<CardWithHeader title="x" icon={SparklesIcon} hue={3} />);
    const tile = container.querySelector('[data-slot="icon-tile"]');
    expect(tile?.getAttribute('aria-hidden')).toBe('true');
    expect(tile?.className).toContain('bg-cat-3-subtle');
  });
});

describe('Table aliases', () => {
  it('THead, TBody, TR, TH, TD render the shadcn table parts', () => {
    const { container } = render(
      <Table>
        <THead>
          <TR>
            <TH align="right">Cost</TH>
          </TR>
        </THead>
        <TBody>
          <TR interactive>
            <TD align="right">3</TD>
          </TR>
        </TBody>
      </Table>,
    );
    expect(container.querySelector('[data-slot="table-header"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="table-body"]')).not.toBeNull();
    expect(screen.getByRole('columnheader', { name: 'Cost' }).className).toContain('text-right');
    expect(screen.getByRole('cell', { name: '3' }).className).toContain('text-right');
    expect(container.querySelector('tbody tr')?.className).toContain('hover:bg-surface-2');
  });
});

describe('TabsLinkList', () => {
  it('marks the current link with aria-current and the primary underline', () => {
    render(
      <TabsLinkList aria-label="Sections">
        <TabsLink href="/a" active>
          A
        </TabsLink>
        <TabsLink href="/b">B</TabsLink>
      </TabsLinkList>,
    );
    const a = screen.getByRole('link', { name: 'A' });
    expect(a.getAttribute('aria-current')).toBe('page');
    expect(a.className).toContain('border-primary');
    expect(screen.getByRole('link', { name: 'B' }).hasAttribute('aria-current')).toBe(false);
    expect(screen.getByRole('navigation', { name: 'Sections' }).className).toContain('pb-px');
  });

  it('asChild dresses the router link', () => {
    render(
      <TabsLink asChild active>
        <a href="/c">C</a>
      </TabsLink>,
    );
    expect(screen.getByRole('link', { name: 'C' }).getAttribute('data-slot')).toBe('tabs-link');
    expect(tabClasses(false)).toContain('border-transparent');
  });
});

describe('NativeSelect', () => {
  it('is a native select in the look of Input, and forwards its ref and events', async () => {
    const onChange = vi.fn();
    const ref = { current: null as HTMLSelectElement | null };
    render(
      <NativeSelect ref={ref} aria-label="Engine" onChange={onChange}>
        <option value="a">A</option>
        <option value="b">B</option>
      </NativeSelect>,
    );
    const select = screen.getByRole('combobox', { name: 'Engine' });
    expect(ref.current).toBe(select);
    expect(select.className).toContain('border-input');
    await userEvent.selectOptions(select, 'b');
    expect(onChange).toHaveBeenCalled();
  });
});

describe('Drawer', () => {
  it('shows a titled dialog when open and nothing when closed', () => {
    const { rerender } = renderWithProviders(
      <Drawer open={false} onClose={() => {}} title="New agent">
        <p>content</p>
      </Drawer>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(
      <Drawer open onClose={() => {}} title="New agent">
        <p>content</p>
      </Drawer>,
    );
    expect(screen.getByRole('dialog', { name: 'New agent' })).toBeTruthy();
    expect(screen.getByText('content')).toBeTruthy();
  });

  it('calls onClose from the close button (labelled from the labels) and from Escape', async () => {
    const onClose = vi.fn();
    renderWithProviders(
      <Drawer open onClose={onClose} title="T">
        x
      </Drawer>,
      { labels: { close: 'Fermer' } },
    );
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Escape}');
    expect(onClose.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Breadcrumbs', () => {
  it('links the steps but the last, which is the current page', () => {
    renderWithProviders(
      <Breadcrumbs
        steps={[{ href: '/p', label: 'Project' }, { href: '/p/runs', label: 'Runs' }, { label: 'Run 7' }]}
      />,
    );
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Project' }).getAttribute('href')).toBe('/p');
    const current = screen.getByText('Run 7');
    expect(current.getAttribute('aria-current')).toBe('page');
  });

  it('the base steps of a layout come first', () => {
    renderWithProviders(
      <BreadcrumbBase.Provider value={[{ href: '/', label: 'Org' }]}>
        <Breadcrumbs steps={[{ label: 'Settings' }]} />
      </BreadcrumbBase.Provider>,
    );
    const items = screen
      .getAllByRole('listitem')
      .filter((li) => li.getAttribute('data-slot') === 'breadcrumb-item');
    expect(items.map((li) => li.textContent)).toEqual(['Org', 'Settings']);
  });

  it('renderLink dresses the router link; the landmark name is a label', () => {
    renderWithProviders(
      <Breadcrumbs
        steps={[{ href: '/x', label: 'X' }, { label: 'Y' }]}
        renderLink={({ href, children, className }) => (
          <a data-router href={href} className={className}>
            {children}
          </a>
        )}
      />,
      { labels: { breadcrumb: "Fil d'Ariane" } },
    );
    expect(screen.getByRole('navigation', { name: "Fil d'Ariane" })).toBeTruthy();
    const link = screen.getByRole('link', { name: 'X' });
    expect(link.hasAttribute('data-router')).toBe(true);
    expect(link.getAttribute('data-slot')).toBe('breadcrumb-link');
  });
});

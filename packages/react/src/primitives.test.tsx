// SPDX-License-Identifier: Apache-2.0
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { InboxIcon } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { Alert, ErrorNote } from './alert.js';
import { Code } from './code.js';
import { Container } from './container.js';
import { Disclosure } from './disclosure.js';
import { Empty } from './empty.js';
import { Eyebrow, legendClasses } from './eyebrow.js';
import { Field } from './field.js';
import { Heading } from './heading.js';
import { IconTile } from './icon-tile.js';
import { Input } from './input.js';
import { Lead } from './lead.js';
import { PageHeader } from './page-header.js';
import { Stat } from './stat.js';
import { StepNumber } from './step-number.js';

describe('Eyebrow', () => {
  it('is a small muted caption, with an optional dot', () => {
    const { container } = render(<Eyebrow tone="agent">Agents</Eyebrow>);
    const eyebrow = screen.getByText('Agents');
    expect(eyebrow.className).toContain(legendClasses);
    expect(container.querySelector('[data-slot="dot"]')?.className).toContain('bg-agent');
  });
});

describe('Heading', () => {
  it('is an h2 by default, in the title font, and the tag and size can change', () => {
    const { rerender } = render(<Heading>Title</Heading>);
    const heading = screen.getByRole('heading', { level: 2, name: 'Title' });
    expect(heading.className).toContain('font-title');
    expect(heading.className).toContain('text-xl');
    rerender(
      <Heading as="h1" size="xl">
        Title
      </Heading>,
    );
    expect(screen.getByRole('heading', { level: 1 }).className).toContain('text-2xl');
    expect(screen.getByRole('heading', { level: 1 }).className).toContain('--g-font-title-weight');
  });
});

describe('Lead', () => {
  it('is a discreet paragraph', () => {
    render(<Lead>Sentence.</Lead>);
    expect(screen.getByText('Sentence.').className).toContain('text-muted-foreground');
  });
});

describe('IconTile', () => {
  it('is decorative, neutral without a hue and tinted with one', () => {
    const { container, rerender } = render(<IconTile icon={InboxIcon} />);
    const tile = () => container.querySelector('[data-slot="icon-tile"]');
    expect(tile()?.getAttribute('aria-hidden')).toBe('true');
    expect(tile()?.className).toContain('bg-surface-2');
    rerender(<IconTile icon={InboxIcon} hue={5} size="lg" />);
    expect(tile()?.className).toContain('text-cat-5-text');
    expect(tile()?.className).toContain('rounded-full');
  });
});

describe('Stat', () => {
  it('shows the value in mono, its label and hint, and tints it by tone', () => {
    render(<Stat value="42" label="Runs" hint="this week" tone="danger" />);
    expect(screen.getByText('42').className).toContain('font-mono');
    expect(screen.getByText('42').className).toContain('text-danger-text');
    expect(screen.getByText('Runs')).toBeTruthy();
    expect(screen.getByText('this week')).toBeTruthy();
  });

  it('can carry an icon tile', () => {
    const { container } = render(<Stat value={1} label="x" icon={InboxIcon} hue={2} />);
    expect(container.querySelector('[data-slot="icon-tile"]')).not.toBeNull();
  });
});

describe('Field', () => {
  it('ties label, control and hint together', () => {
    render(
      <Field label="Name" hint="Shown to others">
        {(props) => <Input {...props} />}
      </Field>,
    );
    const input = screen.getByLabelText('Name');
    expect(input.getAttribute('aria-describedby')).toBe(screen.getByText('Shown to others').id);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('an error replaces the hint and marks the control invalid', () => {
    render(
      <Field label="Name" hint="Shown to others" error="Required">
        {(props) => <Input {...props} />}
      </Field>,
    );
    const input = screen.getByLabelText('Name');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.queryByText('Shown to others')).toBeNull();
    expect(screen.getByText('Required').className).toContain('text-danger-text');
  });
});

describe('Alert and ErrorNote', () => {
  it('danger is an alert, anything else a status; the title has a dot', () => {
    const { container, rerender } = render(
      <Alert tone="danger" title="Failed">
        Details
      </Alert>,
    );
    expect(screen.getByRole('alert').className).toContain('bg-danger-subtle');
    expect(container.querySelector('[data-slot="dot"]')).not.toBeNull();
    rerender(<Alert tone="info">Heads up</Alert>);
    expect(screen.getByRole('status').className).toContain('bg-info-subtle');
  });

  it('ErrorNote is a danger alert', () => {
    render(<ErrorNote>Could not read</ErrorNote>);
    expect(screen.getByRole('alert').textContent).toBe('Could not read');
  });
});

describe('Disclosure', () => {
  it('is a native details: closed by default, its summary says the value', () => {
    const { container } = render(
      <Disclosure title="Advanced" summary="3 options">
        <p>inside</p>
      </Disclosure>,
    );
    const details = container.querySelector('details');
    expect(details?.open).toBe(false);
    expect(screen.getByText('3 options')).toBeTruthy();
  });

  it('defaultOpen opens it; onToggle reports the new state', async () => {
    const onToggle = vi.fn();
    const { container } = render(
      <Disclosure title="Advanced" defaultOpen onToggle={onToggle}>
        inside
      </Disclosure>,
    );
    const details = container.querySelector('details') as HTMLDetailsElement;
    expect(details.open).toBe(true);
    await userEvent.click(screen.getByText('Advanced'));
    // jsdom fires `toggle` on the attribute change; the handler reads the element's open state.
    await vi.waitFor(() => expect(onToggle).toHaveBeenCalled());
    expect(typeof onToggle.mock.calls[0]?.[0]).toBe('boolean');
  });
});

describe('StepNumber', () => {
  it('is a round mono chip', () => {
    render(<StepNumber value={2} />);
    const chip = screen.getByText('2');
    expect(chip.className).toContain('rounded-full');
    expect(chip.className).toContain('font-mono');
  });
});

describe('Container', () => {
  it('centres and caps the width by size', () => {
    const { container, rerender } = render(<Container>x</Container>);
    expect(container.firstElementChild?.className).toContain('max-w-6xl');
    rerender(<Container size="wide">x</Container>);
    expect(container.firstElementChild?.className).toContain('max-w-[1400px]');
    expect(container.firstElementChild?.className).toContain('mx-auto');
  });
});

describe('Code', () => {
  it('is inline mono code on a sunken chip', () => {
    render(<Code>run_id</Code>);
    const code = screen.getByText('run_id');
    expect(code.tagName).toBe('CODE');
    expect(code.className).toContain('font-mono');
    expect(code.className).toContain('bg-surface-2');
  });
});

describe('Empty', () => {
  it('says what is absent and what to do', () => {
    const { container } = render(
      <Empty title="No runs" icon={InboxIcon} hue={1} action={<button type="button">Start</button>}>
        Start one from a ticket.
      </Empty>,
    );
    expect(screen.getByText('No runs')).toBeTruthy();
    expect(screen.getByText('Start one from a ticket.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start' })).toBeTruthy();
    expect(container.querySelector('[data-slot="icon-tile"]')).not.toBeNull();
  });
});

describe('PageHeader', () => {
  it('has the title, the description, the meta and the actions', () => {
    render(
      <PageHeader
        title="Runs"
        description="All runs"
        meta={<span>beta</span>}
        actions={<button type="button">New</button>}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Runs' })).toBeTruthy();
    expect(screen.getByText('All runs')).toBeTruthy();
    expect(screen.getByText('beta')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'New' })).toBeTruthy();
  });
});

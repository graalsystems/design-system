// SPDX-License-Identifier: Apache-2.0
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/render.js';
import { Avatar, AvatarFallback } from './avatar.js';
import { BreadcrumbEllipsis } from './breadcrumb.js';
import { Checkbox } from './checkbox.js';
import { CodeBlock } from './code-block.js';
import { Command, CommandInput, CommandItem, CommandList } from './command.js';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from './dialog.js';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './dropdown-menu.js';
import { InputGroup, InputGroupAddon, InputGroupInput } from './input-group.js';
import { Kbd } from './kbd.js';
import { Label } from './label.js';
import { Popover, PopoverContent, PopoverTrigger } from './popover.js';
import { ScrollArea } from './scroll-area.js';
import { Separator } from './separator.js';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from './sheet.js';
import {
  Sidebar,
  SidebarContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from './sidebar.js';
import { Skeleton } from './skeleton.js';
import { Toaster } from './sonner.js';
import { Switch } from './switch.js';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs.js';
import { Textarea } from './textarea.js';
import { Timeline, TimelineItem } from './timeline.js';
import { Toggle } from './toggle.js';
import { ToggleGroup, ToggleGroupItem } from './toggle-group.js';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip.js';
import { useIsMobile } from './use-mobile.js';

describe('static components', () => {
  it('Kbd, Skeleton, Separator, Label, Textarea carry their slot', () => {
    const { container } = render(
      <div>
        <Kbd>K</Kbd>
        <Skeleton />
        <Separator />
        <Label>Name</Label>
        <Textarea aria-label="Notes" />
      </div>,
    );
    for (const slot of ['kbd', 'skeleton', 'separator', 'label', 'textarea']) {
      expect(container.querySelector(`[data-slot="${slot}"]`)).not.toBeNull();
    }
  });

  it('Avatar falls back to its initials', () => {
    render(
      <Avatar>
        <AvatarFallback>AB</AvatarFallback>
      </Avatar>,
    );
    expect(screen.getByText('AB')).toBeTruthy();
  });

  it('Timeline lists its items with a time and a title', () => {
    render(
      <Timeline>
        <TimelineItem tone="success" time="10:00" title="Started" />
      </Timeline>,
    );
    expect(screen.getByRole('list')).toBeTruthy();
    expect(screen.getByText('10:00')).toBeTruthy();
    expect(screen.getByText('Started')).toBeTruthy();
  });
});

describe('interactive components', () => {
  it('Checkbox and Switch toggle', async () => {
    const onCheckedChange = vi.fn();
    render(
      <>
        <Checkbox aria-label="Agree" onCheckedChange={onCheckedChange} />
        <Switch aria-label="Enable" />
      </>,
    );
    await userEvent.click(screen.getByRole('checkbox', { name: 'Agree' }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    await userEvent.click(screen.getByRole('switch', { name: 'Enable' }));
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
  });

  it('Toggle and ToggleGroup press', async () => {
    render(
      <>
        <Toggle aria-label="Bold">B</Toggle>
        <ToggleGroup type="single">
          <ToggleGroupItem value="a">A</ToggleGroupItem>
          <ToggleGroupItem value="b">B2</ToggleGroupItem>
        </ToggleGroup>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Bold' }));
    expect(screen.getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(screen.getByRole('radio', { name: 'B2' }));
    expect(screen.getByRole('radio', { name: 'B2' }).getAttribute('aria-checked')).toBe('true');
  });

  it('Tabs switch panels', async () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">panel a</TabsContent>
        <TabsContent value="b">panel b</TabsContent>
      </Tabs>,
    );
    expect(screen.getByText('panel a')).toBeTruthy();
    await userEvent.click(screen.getByRole('tab', { name: 'B' }));
    expect(screen.getByText('panel b')).toBeTruthy();
  });

  it('Popover, DropdownMenu and Tooltip open', async () => {
    const onSelect = vi.fn();
    renderWithProviders(
      <>
        <Popover>
          <PopoverTrigger>Pop</PopoverTrigger>
          <PopoverContent>pop body</PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={onSelect}>Item</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Tooltip open>
          <TooltipTrigger>Tip</TooltipTrigger>
          <TooltipContent>tip body</TooltipContent>
        </Tooltip>
      </>,
    );
    await userEvent.click(screen.getByText('Pop'));
    expect(screen.getByText('pop body')).toBeTruthy();
    await userEvent.click(screen.getByText('Menu'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Item' }));
    expect(onSelect).toHaveBeenCalled();
    expect(screen.getAllByText('tip body').length).toBeGreaterThan(0);
  });

  it('Command filters its items', async () => {
    render(
      <Command>
        <CommandInput placeholder="Search" aria-label="Search" />
        <CommandList>
          <CommandItem>Alpha</CommandItem>
          <CommandItem>Beta</CommandItem>
        </CommandList>
      </Command>,
    );
    await userEvent.type(screen.getByRole('combobox'), 'alp');
    expect(screen.queryByText('Beta')).toBeNull();
    expect(screen.getByText('Alpha')).toBeTruthy();
  });

  it('InputGroup focuses its field when the addon is clicked', async () => {
    render(
      <InputGroup>
        <InputGroupAddon>@</InputGroupAddon>
        <InputGroupInput aria-label="Handle" />
      </InputGroup>,
    );
    await userEvent.click(screen.getByText('@'));
    expect(document.activeElement).toBe(screen.getByLabelText('Handle'));
  });

  it('ScrollArea renders its content', () => {
    render(<ScrollArea>scrolled</ScrollArea>);
    expect(screen.getByText('scrolled')).toBeTruthy();
  });
});

describe('text from the labels', () => {
  it('Dialog: the close button and the footer close button', () => {
    renderWithProviders(
      <Dialog open>
        <DialogContent>
          <DialogTitle>T</DialogTitle>
          <DialogDescription>D</DialogDescription>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>,
      { labels: { close: 'Fermer' } },
    );
    expect(screen.getAllByRole('button', { name: 'Fermer' })).toHaveLength(2);
  });

  it('Sheet: the close button', () => {
    renderWithProviders(
      <Sheet open>
        <SheetContent>
          <SheetTitle>T</SheetTitle>
          <SheetDescription>D</SheetDescription>
        </SheetContent>
      </Sheet>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('CodeBlock: copy button and copied state', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderWithProviders(<CodeBlock code="echo hi" label="Command" data-testid="code" />, {
      labels: { copy: 'Copier', copied: 'Copie' },
    });
    expect(screen.getByTestId('code').textContent).toBe('echo hi');
    await userEvent.click(screen.getByRole('button', { name: 'Copier' }));
    expect(writeText).toHaveBeenCalledWith('echo hi');
    expect(await screen.findByRole('button', { name: 'Copie' })).toBeTruthy();
  });

  it('BreadcrumbEllipsis has a hidden name', () => {
    renderWithProviders(<BreadcrumbEllipsis />, { labels: { moreActions: 'Plus' } });
    expect(screen.getByText('Plus').className).toContain('sr-only');
  });

  it('Sidebar trigger says collapse or expand from the labels, and the provider toggles', async () => {
    renderWithProviders(
      <SidebarProvider>
        <Sidebar>
          <SidebarContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive>Home</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>
        <SidebarTrigger />
      </SidebarProvider>,
      { labels: { collapse: 'Replier', expand: 'Deplier' } },
    );
    const trigger = screen.getByRole('button', { name: 'Replier' });
    await userEvent.click(trigger);
    expect(screen.getByRole('button', { name: 'Deplier' })).toBeTruthy();
  });
});

describe('Toaster and useIsMobile', () => {
  it('Toaster takes the mode as a prop (no theme hook)', () => {
    const { container } = render(<Toaster theme="dark" />);
    expect(
      container.querySelector('section, [data-sonner-toaster]') ??
        document.querySelector('[data-sonner-toaster]'),
    ).not.toBeNull();
  });

  it('useIsMobile follows the media query', () => {
    function Probe() {
      return <span>{String(useIsMobile())}</span>;
    }
    render(<Probe />);
    expect(screen.getByText('false')).toBeTruthy();
  });
});

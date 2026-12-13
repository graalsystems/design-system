// SPDX-License-Identifier: Apache-2.0
/* eslint-disable react-refresh/only-export-components -- a section file exports its demos as data. */
import { useState } from 'react';
import { CalendarIcon, CopyIcon, SettingsIcon, TrashIcon, UserIcon } from 'lucide-react';
import {
  Button,
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@graalsystems/react';
import { useUrlState } from '../state.js';
import { Row } from '../ui.js';
import type { Section } from './types.js';

function DialogSection() {
  const { open } = useUrlState();
  return (
    <Row>
      <Dialog {...(open ? { defaultOpen: true } : {})}>
        <DialogTrigger asChild>
          <Button variant="outline">Open dialog</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete the project?</DialogTitle>
            <DialogDescription>This cannot be undone. Its runs are kept for 30 days.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button variant="destructive">Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Row>
  );
}

function SheetSection() {
  const { open } = useUrlState();
  return (
    <Row>
      {(['right', 'left', 'top', 'bottom'] as const).map((side) => (
        <Sheet key={side} {...(open && side === 'right' ? { defaultOpen: true } : {})}>
          <SheetTrigger asChild>
            <Button variant="outline">Sheet {side}</Button>
          </SheetTrigger>
          <SheetContent side={side}>
            <SheetHeader>
              <SheetTitle>Edit the agent</SheetTitle>
              <SheetDescription>Make changes, then save.</SheetDescription>
            </SheetHeader>
            <SheetFooter>
              <Button>Save</Button>
              <SheetClose asChild>
                <Button variant="outline">Cancel</Button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ))}
    </Row>
  );
}

function DrawerSection() {
  const { open: openByUrl } = useUrlState();
  const [open, setOpen] = useState(openByUrl);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open drawer
      </Button>
      <Drawer open={open} onClose={() => setOpen(false)} title="New agent">
        <div className="space-y-3 px-4 text-sm text-muted-foreground">
          <p>A modal panel on the right edge, for what one opens from a list.</p>
          <Button onClick={() => setOpen(false)}>Done</Button>
        </div>
      </Drawer>
    </>
  );
}

function PopoverSection() {
  const { open } = useUrlState();
  return (
    <Row>
      <Popover {...(open ? { defaultOpen: true } : {})}>
        <PopoverTrigger asChild>
          <Button variant="outline">Open popover</Button>
        </PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>Dimensions</PopoverTitle>
            <PopoverDescription>Set the dimensions of the layer.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
    </Row>
  );
}

function DropdownSection() {
  const { open } = useUrlState();
  const [checked, setChecked] = useState(true);
  const [value, setValue] = useState('dark');
  return (
    <Row>
      <DropdownMenu {...(open ? { defaultOpen: true } : {})}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">Open menu</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="start">
          <DropdownMenuLabel>My account</DropdownMenuLabel>
          <DropdownMenuGroup>
            <DropdownMenuItem>
              <UserIcon />
              Profile
              <DropdownMenuShortcut>Ctrl P</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <SettingsIcon />
              Settings
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked={checked} onCheckedChange={setChecked}>
            Show the sidebar
          </DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value={value} onValueChange={setValue}>
            <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>More</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Export</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem variant="destructive">
            <TrashIcon />
            Delete
          </DropdownMenuItem>
          <DropdownMenuItem disabled>Disabled</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Row>
  );
}

function Palette() {
  return (
    <>
      <CommandInput placeholder="Type a command" />
      <CommandList>
        <CommandEmpty>No result.</CommandEmpty>
        <CommandGroup heading="Suggestions">
          <CommandItem>
            <CalendarIcon />
            Calendar
          </CommandItem>
          <CommandItem>
            <CopyIcon />
            Copy link
            <CommandShortcut>Ctrl C</CommandShortcut>
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Settings">
          <CommandItem>
            <SettingsIcon />
            Preferences
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </>
  );
}

function CommandSection() {
  const { open: openByUrl } = useUrlState();
  const [open, setOpen] = useState(openByUrl);
  return (
    <div className="space-y-4">
      <Command className="max-w-sm rounded-xl ring-1 ring-border">
        <Palette />
      </Command>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open the palette
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <Palette />
      </CommandDialog>
    </div>
  );
}

export const OVERLAYS: Section[] = [
  { id: 'dialog', title: 'Dialog', group: 'Overlays', render: () => <DialogSection /> },
  { id: 'sheet', title: 'Sheet', group: 'Overlays', render: () => <SheetSection /> },
  { id: 'drawer', title: 'Drawer', group: 'Overlays', render: () => <DrawerSection /> },
  { id: 'popover', title: 'Popover', group: 'Overlays', render: () => <PopoverSection /> },
  { id: 'dropdown-menu', title: 'DropdownMenu', group: 'Overlays', render: () => <DropdownSection /> },
  { id: 'command', title: 'Command', group: 'Overlays', render: () => <CommandSection /> },
];

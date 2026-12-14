// SPDX-License-Identifier: Apache-2.0
/* eslint-disable react-refresh/only-export-components -- a section file exports its demos as data. */
import { AtSignIcon, SearchIcon } from 'lucide-react';
import {
  Checkbox,
  Field,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
  Label,
  NativeSelect,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
} from '@graalsystems/react';
import { useUrlState } from '../state.js';
import { Block, Demo, Row } from '../ui.js';
import type { Section } from './types.js';

function InputSection() {
  return (
    <div className="max-w-md space-y-4">
      <Demo label="default">
        <Input placeholder="Placeholder" aria-label="Default" />
      </Demo>
      <Demo label="with value">
        <Input defaultValue="graal-night" aria-label="With value" />
      </Demo>
      <Demo label="disabled">
        <Input disabled defaultValue="Disabled" aria-label="Disabled" />
      </Demo>
      <Demo label="invalid">
        <Input aria-invalid defaultValue="Invalid" aria-label="Invalid" />
      </Demo>
      <Demo label="file">
        <Input type="file" aria-label="File" />
      </Demo>
    </div>
  );
}

function TextareaSection() {
  return (
    <div className="max-w-md space-y-4">
      <Textarea placeholder="Placeholder" aria-label="Default" />
      <Textarea defaultValue="Some text that is already there." aria-label="With value" />
      <Textarea disabled defaultValue="Disabled" aria-label="Disabled" />
      <Textarea aria-invalid defaultValue="Invalid" aria-label="Invalid" />
    </div>
  );
}

function LabelSection() {
  return (
    <Row>
      <div className="flex items-center gap-2">
        <Checkbox id="label-demo" />
        <Label htmlFor="label-demo">Accept the terms</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="label-demo-disabled" disabled />
        <Label htmlFor="label-demo-disabled">Disabled</Label>
      </div>
    </Row>
  );
}

function FieldSection() {
  return (
    <div className="grid max-w-3xl gap-4 sm:grid-cols-3">
      <Field label="Name" hint="Shown to your team.">
        {(props) => <Input {...props} defaultValue="Acme Data" />}
      </Field>
      <Field label="Slug" error="Already taken.">
        {(props) => <Input {...props} defaultValue="acme" />}
      </Field>
      <Field label="Description">{(props) => <Textarea {...props} />}</Field>
    </div>
  );
}

function CheckboxSection() {
  return (
    <Row>
      <Checkbox aria-label="Unchecked" />
      <Checkbox aria-label="Checked" defaultChecked />
      <Checkbox aria-label="Indeterminate" checked="indeterminate" />
      <Checkbox aria-label="Disabled" disabled />
      <Checkbox aria-label="Disabled checked" disabled defaultChecked />
      <Checkbox aria-label="Invalid" aria-invalid />
    </Row>
  );
}

function SwitchSection() {
  return (
    <div className="space-y-4">
      {(['default', 'sm'] as const).map((size) => (
        <Demo key={size} label={`size ${size}`}>
          <Switch size={size} aria-label="Off" />
          <Switch size={size} defaultChecked aria-label="On" />
          <Switch size={size} disabled aria-label="Disabled" />
          <Switch size={size} disabled defaultChecked aria-label="Disabled on" />
        </Demo>
      ))}
    </div>
  );
}

function NativeSelectSection() {
  return (
    <div className="max-w-xs space-y-3">
      <NativeSelect aria-label="Region" defaultValue="eu">
        <option value="eu">Europe</option>
        <option value="us">United States</option>
      </NativeSelect>
      <NativeSelect aria-label="Disabled" disabled>
        <option>Disabled</option>
      </NativeSelect>
    </div>
  );
}

function SelectSection() {
  const { open } = useUrlState();
  return (
    <div className="max-w-xs space-y-4">
      {(['default', 'sm'] as const).map((size) => (
        <Select key={size} defaultValue="dark" {...(open && size === 'default' ? { defaultOpen: true } : {})}>
          <SelectTrigger size={size} aria-label={`Mode ${size}`}>
            <SelectValue placeholder="Pick a mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Modes</SelectLabel>
              <SelectItem value="dark">Dark</SelectItem>
              <SelectItem value="light">Light</SelectItem>
            </SelectGroup>
            <SelectSeparator />
            <SelectItem value="system" disabled>
              System (disabled)
            </SelectItem>
          </SelectContent>
        </Select>
      ))}
      <Select disabled>
        <SelectTrigger aria-label="Disabled">
          <SelectValue placeholder="Disabled" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">A</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function InputGroupSection() {
  return (
    <div className="max-w-md space-y-4">
      <Block title="Addons and button">
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput placeholder="Search" aria-label="Search" />
          <InputGroupAddon align="inline-end">
            <InputGroupButton>Go</InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput placeholder="example.com" aria-label="Address" />
          <InputGroupAddon align="inline-end">
            <AtSignIcon />
          </InputGroupAddon>
        </InputGroup>
      </Block>
      <Block title="Textarea">
        <InputGroup>
          <InputGroupTextarea placeholder="Write a message" aria-label="Message" />
          <InputGroupAddon align="block-end">
            <InputGroupText>0 / 280</InputGroupText>
            <InputGroupButton variant="default" size="sm" className="ml-auto">
              Send
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </Block>
    </div>
  );
}

export const FORMS: Section[] = [
  { id: 'input', title: 'Input', group: 'Forms', render: () => <InputSection /> },
  { id: 'textarea', title: 'Textarea', group: 'Forms', render: () => <TextareaSection /> },
  { id: 'label', title: 'Label', group: 'Forms', render: () => <LabelSection /> },
  { id: 'field', title: 'Field', group: 'Forms', render: () => <FieldSection /> },
  { id: 'checkbox', title: 'Checkbox', group: 'Forms', render: () => <CheckboxSection /> },
  { id: 'switch', title: 'Switch', group: 'Forms', render: () => <SwitchSection /> },
  { id: 'native-select', title: 'NativeSelect', group: 'Forms', render: () => <NativeSelectSection /> },
  { id: 'select', title: 'Select', group: 'Forms', render: () => <SelectSection /> },
  { id: 'input-group', title: 'InputGroup', group: 'Forms', render: () => <InputGroupSection /> },
];

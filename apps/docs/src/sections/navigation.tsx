// SPDX-License-Identifier: Apache-2.0
/* eslint-disable react-refresh/only-export-components -- a section file exports its demos as data. */
import { BotIcon, FolderIcon, HomeIcon, PlayIcon, SettingsIcon } from 'lucide-react';
import {
  Badge,
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbBase,
  Breadcrumbs,
  Button,
  Disclosure,
  PageHeader,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  Tabs,
  TabsContent,
  TabsLink,
  TabsLinkList,
  TabsList,
  TabsTrigger,
  Wordmark,
} from '@graalsystems/react';
import { Block, Demo } from '../ui.js';
import type { Section } from './types.js';

function BreadcrumbSection() {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#breadcrumb">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbEllipsis />
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#breadcrumb">Projects</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Settings</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function BreadcrumbsSection() {
  return (
    <div className="space-y-4">
      <Demo label="steps">
        <Breadcrumbs
          steps={[
            { href: '#breadcrumbs', label: 'Organisation' },
            { href: '#breadcrumbs', label: 'Project' },
            { label: 'Runs' },
          ]}
        />
      </Demo>
      <Demo label="with a base (BreadcrumbBase)">
        <BreadcrumbBase.Provider value={[{ href: '#breadcrumbs', label: 'Administration' }]}>
          <Breadcrumbs steps={[{ label: 'Members' }]} />
        </BreadcrumbBase.Provider>
      </Demo>
    </div>
  );
}

function TabsSection() {
  return (
    <div className="space-y-6">
      {(['default', 'line'] as const).map((variant) => (
        <Tabs key={variant} defaultValue="overview" className="max-w-md">
          <TabsList variant={variant}>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="runs">Runs</TabsTrigger>
            <TabsTrigger value="settings" disabled>
              Disabled
            </TabsTrigger>
          </TabsList>
          <TabsContent value="overview">Variant {variant}: the overview panel.</TabsContent>
          <TabsContent value="runs">The runs panel.</TabsContent>
        </Tabs>
      ))}
      <Block title="TabsLinkList" note="Navigation between pages, not an ARIA tablist.">
        <TabsLinkList className="max-w-md">
          <TabsLink href="#tabs" active>
            General
          </TabsLink>
          <TabsLink href="#tabs">Members</TabsLink>
          <TabsLink href="#tabs">Billing</TabsLink>
        </TabsLinkList>
      </Block>
    </div>
  );
}

function PageHeaderSection() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Runs"
        description="Everything the agents did in this project."
        meta={<Badge tone="running">live</Badge>}
        actions={
          <>
            <Button variant="outline">Export</Button>
            <Button>New run</Button>
          </>
        }
      />
      <PageHeader title="A title without anything else" />
    </div>
  );
}

function DisclosureSection() {
  return (
    <div className="max-w-md space-y-3">
      <Disclosure title="Advanced options" summary="3 set">
        <p className="py-2 text-sm text-muted-foreground">Retries, timeout and concurrency.</p>
      </Disclosure>
      <Disclosure title="Open by default" defaultOpen>
        <p className="py-2 text-sm text-muted-foreground">The content is visible.</p>
      </Disclosure>
    </div>
  );
}

function SidebarSection() {
  return (
    // `transform` makes this box the containing block of the sidebar's fixed positioning.
    <div className="relative h-[34rem] overflow-hidden rounded-xl ring-1 ring-border [transform:translateZ(0)]">
      <SidebarProvider
        className="h-full min-h-0"
        style={{ '--sidebar-width': '15rem' } as React.CSSProperties}
      >
        <Sidebar collapsible="none" className="h-full border-r border-sidebar-border">
          <SidebarHeader>
            <Wordmark theme={{ product_name: 'graal' }} tile />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Workspace</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton isActive>
                      <HomeIcon />
                      Home
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton>
                      <PlayIcon />
                      Runs
                    </SidebarMenuButton>
                    <SidebarMenuBadge>12</SidebarMenuBadge>
                    <SidebarMenuSub>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton href="#sidebar">Scheduled</SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton href="#sidebar" isActive>
                          Failed
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton>
                      <BotIcon />
                      Agents
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSkeleton showIcon />
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel>Library</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton>
                      <FolderIcon />
                      Projects
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenuButton>
              <SettingsIcon />
              Settings
            </SidebarMenuButton>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="p-4">
          <SidebarTrigger />
          <p className="mt-3 text-sm text-muted-foreground">
            The inset: the page next to the navigation. The sidebar is not collapsible in this demo.
          </p>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}

export const NAVIGATION: Section[] = [
  { id: 'breadcrumb', title: 'Breadcrumb', group: 'Navigation', render: () => <BreadcrumbSection /> },
  { id: 'breadcrumbs', title: 'Breadcrumbs', group: 'Navigation', render: () => <BreadcrumbsSection /> },
  { id: 'tabs', title: 'Tabs', group: 'Navigation', render: () => <TabsSection /> },
  { id: 'sidebar', title: 'Sidebar', group: 'Navigation', render: () => <SidebarSection /> },
  { id: 'page-header', title: 'PageHeader', group: 'Navigation', render: () => <PageHeaderSection /> },
  { id: 'disclosure', title: 'Disclosure', group: 'Navigation', render: () => <DisclosureSection /> },
];

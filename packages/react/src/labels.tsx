// SPDX-License-Identifier: Apache-2.0
'use client';

import * as React from 'react';
import type { RunStatus } from './status-badge.js';

/**
 * Every piece of text the components write themselves (accessible names, status words, the
 * breadcrumb's landmark). The library never hard-codes UI text: a product wraps its tree in a
 * `GraalLabelsProvider` and passes its own translations; without a provider the English defaults apply.
 */
export interface GraalLabels {
  close: string;
  moreActions: string;
  copy: string;
  copied: string;
  copyFailed: string;
  loading: string;
  /** Accessible name of the sidebar's mobile sheet. */
  navigation: string;
  collapse: string;
  expand: string;
  /** Accessible name of the `Breadcrumbs` landmark. */
  breadcrumb: string;
  /** Accessible name of the logo. */
  logo: string;
  agentBadge: string;
  agentCreatedBy: string;
  agentVia: (client: string) => string;
  /** The word of each run status (`StatusBadge`). */
  status: Record<RunStatus, string>;
}

export const DEFAULT_LABELS: GraalLabels = {
  close: 'Close',
  moreActions: 'More actions',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  loading: 'Loading',
  navigation: 'Navigation',
  collapse: 'Collapse the sidebar',
  expand: 'Expand the sidebar',
  breadcrumb: 'Breadcrumb',
  logo: 'graal',
  agentBadge: 'Agent',
  agentCreatedBy: 'Created by an AI agent',
  agentVia: (client) => `via ${client}`,
  status: {
    queued: 'Queued',
    pending: 'Pending',
    running: 'Running',
    succeeded: 'Succeeded',
    failed: 'Failed',
    cancelled: 'Cancelled',
    retrying: 'Retrying',
    skipped: 'Skipped',
  },
};

const LabelsContext = React.createContext<GraalLabels>(DEFAULT_LABELS);

export type PartialLabels = Partial<Omit<GraalLabels, 'status'>> & {
  status?: Partial<GraalLabels['status']>;
};

/** Provides the labels; any key left out keeps its English default. */
export function GraalLabelsProvider({
  labels,
  children,
}: {
  labels: PartialLabels;
  children: React.ReactNode;
}) {
  const value = React.useMemo<GraalLabels>(
    () => ({ ...DEFAULT_LABELS, ...labels, status: { ...DEFAULT_LABELS.status, ...labels.status } }),
    [labels],
  );
  return <LabelsContext.Provider value={value}>{children}</LabelsContext.Provider>;
}

/** The labels in force: the provider's, or the English defaults. */
export function useLabels(): GraalLabels {
  return React.useContext(LabelsContext);
}

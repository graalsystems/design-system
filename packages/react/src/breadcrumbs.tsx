// SPDX-License-Identifier: Apache-2.0
'use client';

import * as React from 'react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './breadcrumb.js';
import { useLabels } from './labels.js';

export interface BreadcrumbStep {
  href?: string;
  label: React.ReactNode;
}

/**
 * The steps above the current page, set by a layout (the project, the administration): a page's
 * breadcrumbs start with them, so the trail is one line from the organisation down.
 */
export const BreadcrumbBase = React.createContext<BreadcrumbStep[]>([]);

/**
 * Where one is, and the way back up: the trail carries the hierarchy. The steps of the enclosing
 * layout (`BreadcrumbBase`) come first. The last step is the current page. `renderLink` dresses the
 * router's link (it receives the `href`, the classes and the label); it defaults to a plain `<a>`.
 */
function Breadcrumbs({
  steps,
  renderLink,
  className,
}: {
  steps: BreadcrumbStep[];
  renderLink?: (props: { href: string; className?: string; children: React.ReactNode }) => React.ReactElement;
  className?: string;
}) {
  const labels = useLabels();
  const base = React.useContext(BreadcrumbBase);
  const trail = [...base, ...steps];
  return (
    <Breadcrumb aria-label={labels.breadcrumb} className={className}>
      <BreadcrumbList>
        {trail.map((step, index) => {
          const last = index === trail.length - 1;
          return (
            <React.Fragment key={index}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem className="min-w-0">
                {step.href && !last ? (
                  renderLink ? (
                    <BreadcrumbLink asChild>
                      {renderLink({ href: step.href, children: step.label })}
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbLink href={step.href}>{step.label}</BreadcrumbLink>
                  )
                ) : (
                  <BreadcrumbPage className="truncate">{step.label}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export { Breadcrumbs };

// SPDX-License-Identifier: Apache-2.0
import type { ReactNode } from 'react';

/** One section of the Components page: one module of @graalsystems/react (its file name is the id). */
export interface Section {
  id: string;
  title: string;
  group: string;
  render: () => ReactNode;
}

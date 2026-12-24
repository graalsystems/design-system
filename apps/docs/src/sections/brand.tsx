// SPDX-License-Identifier: Apache-2.0
/* eslint-disable react-refresh/only-export-components -- a section file exports its demos as data. */
import { ActivityIcon, BotIcon, DatabaseIcon, GitBranchIcon, InboxIcon, ShieldCheckIcon } from 'lucide-react';
import {
  AgentBadge,
  Dot,
  IconTile,
  Logo,
  Sigle,
  StepNumber,
  Wordmark,
  HUES,
  type Tone,
} from '@graalsystems/react';
import { loadTheme, THEME_IDS } from '../themes.js';
import { Block, Demo, Row } from '../ui.js';
import type { Section } from './types.js';

function LogoSection() {
  return (
    <div className="space-y-6">
      <Block
        title="Logo"
        note="Ring and letters in the current text colour, the sun in its own. The mono tone takes the primary text role instead."
      >
        <Row>
          <Logo />
          <Logo withTagline className="h-12" />
          <Logo withTagline tone="mono" className="h-12" />
        </Row>
      </Block>
      <Block title="Sigle">
        <Row>
          <Sigle />
          <Sigle className="h-8" />
          <Sigle tone="mono" className="h-8" />
        </Row>
      </Block>
    </div>
  );
}

function WordmarkSection() {
  return (
    <Block
      title="Wordmark"
      note="Fed with a resolved theme. The example theme names logo files that this showcase does not serve, so its wordmark is shown without them."
    >
      <div className="space-y-4">
        {THEME_IDS.map((id) => {
          const { resolved } = loadTheme(id);
          const theme = { product_name: resolved.product_name };
          return (
            <Demo key={id} label={`${id}: ${resolved.product_name}`}>
              <Wordmark theme={theme} />
              <Wordmark theme={theme} tile />
              <Wordmark theme={theme} compact tile />
            </Demo>
          );
        })}
      </div>
    </Block>
  );
}

const DOT_TONES: Tone[] = ['neutral', 'accent', 'ok', 'warn', 'danger', 'running', 'agent', 'retrying'];

function DotSection() {
  return (
    <Block title="Dot" note="Sizes 4, 6 and 8, one per tone. Decorative: the words beside it say the same.">
      <div className="space-y-3">
        {([4, 6, 8] as const).map((size) => (
          <Demo key={size} label={`size ${size}`}>
            {DOT_TONES.map((tone) => (
              <span key={tone} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Dot tone={tone} size={size} />
                {tone}
              </span>
            ))}
          </Demo>
        ))}
      </div>
    </Block>
  );
}

const ICONS = [ActivityIcon, BotIcon, DatabaseIcon, GitBranchIcon, InboxIcon, ShieldCheckIcon];

function IconTileSection() {
  return (
    <div className="space-y-4">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <Block key={size} title={`size ${size}`}>
          <Row>
            <IconTile icon={ActivityIcon} size={size} />
            {HUES.map((hue) => (
              <IconTile key={hue} icon={ICONS[hue % ICONS.length] ?? ActivityIcon} hue={hue} size={size} />
            ))}
          </Row>
        </Block>
      ))}
    </div>
  );
}

function StepNumberSection() {
  return (
    <Block title="StepNumber">
      <Row>
        {[1, 2, 3, 10].map((value) => (
          <StepNumber key={value} value={value} />
        ))}
      </Row>
    </Block>
  );
}

function AgentBadgeSection() {
  return (
    <Block title="AgentBadge" note="Hover for the tooltip.">
      <Row>
        <AgentBadge />
        <AgentBadge client="an MCP client" />
      </Row>
    </Block>
  );
}

export const BRAND: Section[] = [
  { id: 'logo', title: 'Logo and Sigle', group: 'Brand', render: () => <LogoSection /> },
  { id: 'wordmark', title: 'Wordmark', group: 'Brand', render: () => <WordmarkSection /> },
  { id: 'dot', title: 'Dot', group: 'Brand', render: () => <DotSection /> },
  { id: 'icon-tile', title: 'IconTile', group: 'Brand', render: () => <IconTileSection /> },
  { id: 'step-number', title: 'StepNumber', group: 'Brand', render: () => <StepNumberSection /> },
  { id: 'agent-badge', title: 'AgentBadge', group: 'Brand', render: () => <AgentBadgeSection /> },
];

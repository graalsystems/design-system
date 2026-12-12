// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from './cn.js';
import type { Hue } from './hue.js';
import { IconTile } from './icon-tile.js';

function Card({
  className,
  size = 'default',
  ...props
}: React.ComponentProps<'div'> & { size?: 'default' | 'sm' }) {
  return (
    <div
      data-slot="card"
      data-size={size}
      className={cn(
        // graal: no shadow, a 1 px hairline (ring-border) and surface-radius corners (rounded-xl).
        'group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl bg-card py-(--card-spacing) text-sm text-card-foreground ring-1 ring-border [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl',
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        'group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)',
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-title"
      className={cn('text-sm leading-snug font-semibold group-data-[size=sm]/card:text-control', className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="card-description" className={cn('text-sm text-muted-foreground', className)} {...props} />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-action"
      className={cn('col-start-2 row-span-2 row-start-1 self-start justify-self-end', className)}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('px-(--card-spacing)', className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center rounded-b-xl border-t bg-surface-2/50 p-(--card-spacing)', className)}
      {...props}
    />
  );
}

export interface CardWithHeaderProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  title?: React.ReactNode;
  /** The title is data (a project's name): it keeps its case. */
  verbatimTitle?: boolean;
  /** A short line above the title. */
  eyebrow?: React.ReactNode;
  /** A button or a link, on the right of the header. */
  action?: React.ReactNode;
  /** A card that is a link: its border strengthens on hover. */
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** What the card is about, as an icon on its hue before its title. */
  icon?: LucideIcon;
  hue?: Hue;
}

const CARD_PADDINGS = {
  none: '[--card-spacing:--spacing(0)] gap-0',
  sm: '[--card-spacing:--spacing(3)]',
  md: '',
  lg: '[--card-spacing:--spacing(8)]',
} as const;

/**
 * The console's card: a composition of `Card`, `CardHeader` and `CardContent` taking a title, an
 * eyebrow, an action and an icon as props. Its title is a level-2 heading: under a page's `h1`, an
 * `h3` is a skipped level for axe (`heading-order`).
 */
function CardWithHeader({
  title,
  verbatimTitle,
  eyebrow,
  action,
  interactive,
  padding = 'md',
  icon,
  hue,
  className,
  children,
  ...props
}: CardWithHeaderProps) {
  const hasHeader = title != null || eyebrow != null || action != null;
  return (
    <Card
      data-padding={padding}
      className={cn(
        CARD_PADDINGS[padding],
        interactive && 'transition-colors duration-200 hover:ring-input',
        className,
      )}
      {...props}
    >
      {hasHeader && (
        <CardHeader className={cn(padding === 'none' && 'px-5 pt-5')}>
          <div className={cn('min-w-0', icon ? 'flex items-start gap-2.5' : 'space-y-1')}>
            {icon && <IconTile icon={icon} hue={hue} />}
            <div className="min-w-0 space-y-1">
              {eyebrow != null && <span className="block text-xs text-muted-foreground">{eyebrow}</span>}
              {typeof title === 'string' ? (
                <h2
                  data-slot="card-title"
                  className="text-sm leading-snug font-semibold text-card-foreground"
                  data-verbatim={verbatimTitle || undefined}
                >
                  {title}
                </h2>
              ) : (
                title
              )}
            </div>
          </div>
          {action != null && <CardAction>{action}</CardAction>}
        </CardHeader>
      )}
      {children != null && padding !== 'none' ? <CardContent>{children}</CardContent> : children}
    </Card>
  );
}

export { Card, CardWithHeader, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent };

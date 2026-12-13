// SPDX-License-Identifier: Apache-2.0
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CodeBlock,
  Code,
  Heading,
  Lead,
} from '@graalsystems/react';
import { hasErrors } from '@graalsystems/theme';
import { EXAMPLE_SOURCE, loadTheme, THEME_IDS, MODES } from '../themes.js';
import { Block } from '../ui.js';

const STATIC_SNIPPET = `/* 1. Static: the theme is a stylesheet shipped with the app. */
@import "@graalsystems/themes/graal-night.css";

<html data-theme="graal-night" data-mode="dark">`;

const RUNTIME_SNIPPET = `/* 2. Scoped at run time: this showcase. toCss() output, one block per theme. */
import { resolve, toCss } from '@graalsystems/theme';
import { applyTheme } from '@graalsystems/theme/dom';

const { theme, violations } = resolve([{ theme: source }]);
style.textContent = toCss(theme);      // [data-theme="acme"] { ... }
applyTheme('acme', 'light');           // data-theme + data-mode on <html>`;

const SERVED_SNIPPET = `/* 3. Served by an API (a customer theme): the :root:root form wins whatever the order. */
import { applyServedThemeCss } from '@graalsystems/theme/dom';

applyServedThemeCss(resolvedThemeFromApi);   // <style id="graal-theme"> + favicon + data-default-mode`;

function Island({ id, mode }: { id: (typeof THEME_IDS)[number]; mode: (typeof MODES)[number] }) {
  return (
    <div
      data-theme={id}
      data-mode={mode}
      data-testid={`island-${id}-${mode}`}
      className="space-y-3 rounded-xl border border-border bg-background p-4 text-foreground"
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-2xs text-muted-foreground">
          {id} / {mode}
        </span>
        <Badge>Accent</Badge>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Nested island</CardTitle>
          <CardDescription>Recoloured by its own attributes.</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Button>Primary</Button>
          <Button variant="outline">Outline</Button>
        </CardContent>
      </Card>
    </div>
  );
}

export function ThemingPage() {
  const acme = loadTheme('acme');
  const issues = acme.violations;
  return (
    <div className="space-y-10" data-page="theming">
      <div className="space-y-2">
        <Heading as="h1" size="xl">
          Theming
        </Heading>
        <Lead>
          A client theme is a small JSON file. <Code>resolve()</Code> flattens it over its parent,{' '}
          <Code>toCss()</Code> turns it into variables, <Code>data-theme</Code> and <Code>data-mode</Code>{' '}
          select it.
        </Lead>
      </div>

      <Block
        title="The example theme and its CSS"
        note={
          <>
            Source: <Code>themes/_example/theme.json</Code>, extending <Code>graal</Code>. Resolution reports{' '}
            {issues.length} violation(s){hasErrors(issues) ? ', at least one is an error' : ''}. The CSS on
            the right is exactly what is injected here, plus the font face the theme declares (its files are
            not served by this showcase).
          </>
        }
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <CodeBlock label="theme.json" code={JSON.stringify(EXAMPLE_SOURCE, null, 2)} wrap />
          <CodeBlock label="toCss(resolve(theme))" code={acme.css} wrap />
        </div>
      </Block>

      <Block
        title="Three ways to integrate"
        note="The same roles and the same components in each; only where the CSS comes from changes."
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <CodeBlock label="Static" code={STATIC_SNIPPET} wrap />
          <CodeBlock label="Run time, scoped" code={RUNTIME_SNIPPET} wrap />
          <CodeBlock label="Served" code={SERVED_SNIPPET} wrap />
        </div>
      </Block>

      <Block
        title="Nested themes"
        note="Each island carries its own data-theme and data-mode, so it recolours its subtree whatever the page is."
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {THEME_IDS.flatMap((id) =>
            MODES.map((mode) => <Island key={`${id}-${mode}`} id={id} mode={mode} />),
          )}
        </div>
      </Block>
    </div>
  );
}

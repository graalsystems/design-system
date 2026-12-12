// SPDX-License-Identifier: Apache-2.0
import type { Page } from '@playwright/test';
import { CONTRACT_VARIABLES } from './helpers.js';

export interface Finding {
  kind: string;
  detail: string;
}

/**
 * The guards run in the page. "Background = text": an element whose computed text colour equals the
 * colour it is painted on means an unresolved token (the text came out as the background, or the
 * other way round). Colours are normalised through a canvas, so `oklch()`, `color-mix()` results and
 * `rgb()` compare as what they are. Alpha is composited layer by layer over the page background.
 */
export async function backgroundEqualsText(page: Page): Promise<Finding[]> {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('No 2d canvas');
    type Rgba = [number, number, number, number];
    const cache = new Map<string, Rgba>();
    const parse = (value: string): Rgba => {
      const hit = cache.get(value);
      if (hit) return hit;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'black';
      ctx.fillStyle = value;
      // fillRect with the parsed colour; a value the canvas refuses leaves the black default.
      ctx.fillRect(0, 0, 1, 1);
      const data = ctx.getImageData(0, 0, 1, 1).data;
      const rgba: Rgba = [data[0] ?? 0, data[1] ?? 0, data[2] ?? 0, (data[3] ?? 0) / 255];
      cache.set(value, rgba);
      return rgba;
    };
    const over = (top: Rgba, bottom: [number, number, number]): [number, number, number] => [
      top[0] * top[3] + bottom[0] * (1 - top[3]),
      top[1] * top[3] + bottom[1] * (1 - top[3]),
      top[2] * top[3] + bottom[2] * (1 - top[3]),
    ];

    const canvasBackground = (): [number, number, number] => {
      const html = parse(getComputedStyle(document.documentElement).backgroundColor);
      const body = parse(getComputedStyle(document.body).backgroundColor);
      return over(body, over(html, [255, 255, 255]));
    };
    const base = canvasBackground();

    const paintedUnder = (element: Element): [number, number, number] => {
      const layers: Rgba[] = [];
      let node: Element | null = element;
      while (node && node !== document.documentElement) {
        const layer = parse(getComputedStyle(node).backgroundColor);
        if (layer[3] > 0) layers.push(layer);
        if (layer[3] >= 0.999) break;
        node = node.parentElement;
      }
      let colour: [number, number, number] = base;
      for (const layer of layers.reverse()) colour = over(layer, colour);
      return colour;
    };

    const visible = (element: Element): boolean => {
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
        return false;
      }
      const box = element.getBoundingClientRect();
      // sr-only text is 1 px and clipped: it is not painted.
      return box.width > 1 && box.height > 1;
    };

    const findings: { kind: string; detail: string }[] = [];
    const seen = new Set<Element>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const element = text.parentElement;
      if (!element || seen.has(element) || !(text.textContent ?? '').trim()) continue;
      seen.add(element);
      if (element.closest('script, style, noscript') || !visible(element)) continue;
      const style = getComputedStyle(element);
      const fg = parse(style.color);
      const bg = paintedUnder(element);
      const ink = over(fg, bg);
      const same = ink.every((channel, index) => Math.abs(channel - (bg[index] ?? 0)) <= 1);
      if (same) {
        const label = `${element.tagName.toLowerCase()}${element.getAttribute('data-slot') ? `[${element.getAttribute('data-slot')}]` : ''}`;
        findings.push({
          kind: 'background=text',
          detail: `${label} "${(text.textContent ?? '').trim().slice(0, 40)}": colour ${style.color} on ${bg.map(Math.round).join(',')}`,
        });
      }
    }
    return findings;
  });
}

/**
 * Every role and scale of the contract has a value on the root element, and so has every `--g-*`
 * variable that a stylesheet of the page reads (the ones the components use).
 */
export async function variablesResolve(page: Page): Promise<Finding[]> {
  return page.evaluate((contract) => {
    const root = getComputedStyle(document.documentElement);
    const findings: { kind: string; detail: string }[] = [];
    for (const name of contract) {
      if (root.getPropertyValue(name).trim() === '') {
        findings.push({ kind: 'variable-empty', detail: `${name} has no value on :root` });
      }
    }
    const used = new Set<string>();
    const scan = (rules: CSSRuleList): void => {
      for (const rule of Array.from(rules)) {
        for (const match of rule.cssText.matchAll(/var\((--g-[a-z0-9-]+)/g)) {
          if (match[1]) used.add(match[1]);
        }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        scan(sheet.cssRules);
      } catch {
        // A cross-origin sheet cannot be read; the showcase serves everything same-origin.
      }
    }
    for (const name of used) {
      if (root.getPropertyValue(name).trim() === '') {
        findings.push({
          kind: 'variable-used-but-empty',
          detail: `${name} is read by a stylesheet but empty on :root`,
        });
      }
    }
    return findings;
  }, CONTRACT_VARIABLES);
}

export const format = (findings: Finding[]): string =>
  findings.map((finding) => `${finding.kind}: ${finding.detail}`).join('\n');

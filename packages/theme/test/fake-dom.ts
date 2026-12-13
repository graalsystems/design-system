// SPDX-License-Identifier: Apache-2.0
// A tiny stand-in for the part of the DOM `@graalsystems/theme/dom` touches (no jsdom dependency).

class FakeElement {
  attributes = new Map<string, string>();
  dataset: Record<string, string> = {};
  textContent = '';
  id = '';
  constructor(
    public tag: string,
    private owner: FakeNode,
  ) {}
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }
  remove(): void {
    this.owner.children = this.owner.children.filter((child) => child !== this);
  }
}

interface FakeNode {
  children: FakeElement[];
}

export function fakeDocument() {
  const head: FakeNode & { appendChild: (element: FakeElement) => void } = {
    children: [],
    appendChild(element) {
      this.children.push(element);
    },
  };
  const root = new FakeElement('html', head);
  const document = {
    head,
    documentElement: root,
    createElement: (tag: string) => new FakeElement(tag, head),
    getElementById: (id: string) => head.children.find((child) => child.id === id) ?? null,
    querySelector: (selector: string) =>
      selector === 'link[rel="icon"]'
        ? (head.children.find((child) => child.tag === 'link' && child.getAttribute('rel') === 'icon') ??
          null)
        : null,
  };
  return {
    document: document as unknown as Document,
    root,
    head,
    style: () => head.children.find((child) => child.tag === 'style'),
    icon: () => head.children.find((child) => child.tag === 'link'),
  };
}

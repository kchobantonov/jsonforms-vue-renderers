// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createWebComponentFonts } from '../src/webcomponent/inject-fonts';

const namespace = 'jsonforms-vue-vuetify';
const id = `${namespace}-fonts-custom`;
const face = (name: string) => `@font-face { font-family: ${name}; src: url(${name}.woff2); }`;
const styles = () => document.head.querySelectorAll(`style[id="${id}"]`);
const css = () => styles()[0]?.textContent ?? '';

let frame: HTMLIFrameElement;

beforeEach(() => {
  // jsdom exposes CSSOM for a document with a browsing context.
  frame = document.body.appendChild(document.createElement('iframe'));
  vi.spyOn(document.implementation, 'createHTMLDocument').mockReturnValue(frame.contentDocument!);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  frame.remove();
});

it('deduplicates custom rules without removing another instance’s faces', () => {
  const first = createWebComponentFonts(namespace);
  const second = createWebComponentFonts(namespace);
  try {
    first.update(document, '', face('Shared') + face('First') + '.form { color: red; }');
    second.update(document, '', face('Shared') + face('Second'));
    expect(styles()).toHaveLength(1);
    expect(css().match(/Shared\.woff2/g)).toHaveLength(1);
    expect(css()).toContain('First.woff2');
    expect(css()).toContain('Second.woff2');
    expect(css()).not.toContain('.form');

    first.update(document, '', face('Updated'));
    expect(css()).not.toContain('First.woff2');
    expect(css()).toContain('Updated.woff2');
    expect(css()).toContain('Second.woff2');

    second.dispose();
    expect(css()).toContain('Updated.woff2');
    expect(css()).not.toContain('Shared.woff2');
    expect(css()).not.toContain('Second.woff2');
    first.dispose();
    expect(styles()).toHaveLength(0);
  } finally {
    first.dispose();
    second.dispose();
  }
});

it('ignores an imported stylesheet that resolves after its owner unmounts', async () => {
  const owner = createWebComponentFonts(namespace);
  const remaining = createWebComponentFonts(namespace);
  let finish!: (response: Response) => void;
  vi.stubGlobal(
    'fetch',
    () =>
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
  );
  try {
    owner.update(document, '', '@import url(https://example.com/fonts/main.css);');
    remaining.update(document, '', face('Remaining'));
    owner.dispose();
    finish(new Response(face('Stale')));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(styles()).toHaveLength(1);
    expect(css()).toContain('Remaining.woff2');
    expect(css()).not.toContain('Stale.woff2');
  } finally {
    remaining.dispose();
    owner.dispose();
  }
});

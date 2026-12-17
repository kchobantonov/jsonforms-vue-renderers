import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/web-component-fonts/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/web-component-fonts/uischema.json' with { type: 'json' };
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const font = readFileSync(
  new URL(
    import.meta
      .resolve('@chobantonov/jsonforms-extended-spec/examples/web-component-fonts/PatrickHand-Regular.ttf'),
  ),
);
const fontRoute = '**/fonts/patrick-hand.ttf';
const cssRoute = '**/fonts/form.css';
const nestedCssRoute = '**/fonts/form-fonts.css';

async function assertRenderedFont(page, selector, family) {
  const labelSelector = 'label:not([aria-hidden="true"])';
  const label = page.locator(selector).locator(labelSelector);
  await label.waitFor();
  assert.equal(
    await label.evaluate((element) => getComputedStyle(element).fontFamily.split(',')[0]),
    family,
  );
  const loaded = await page.evaluate(async (family) => {
    const faces = await document.fonts.load(`16px "${family}"`, 'Your name');
    return faces.map((face) => face.status);
  }, family);
  assert.deepEqual(loaded, ['loaded']);

  const devtools = await page.context().newCDPSession(page);
  try {
    await devtools.send('DOM.enable');
    await devtools.send('CSS.enable');
    await devtools.send('DOM.getDocument');
    const { result } = await devtools.send('Runtime.evaluate', {
      expression: `document.querySelector(${JSON.stringify(selector)}).shadowRoot.querySelector(${JSON.stringify(labelSelector)})`,
    });
    assert.ok(result.objectId, 'the form exposes the rendered label');
    const { nodeId } = await devtools.send('DOM.requestNode', { objectId: result.objectId });
    const { fonts } = await devtools.send('CSS.getPlatformFontsForNode', { nodeId });
    assert.ok(
      fonts.some(
        ({ familyName, isCustomFont, glyphCount }) =>
          familyName === 'Patrick Hand' && isCustomFont && glyphCount > 0,
      ),
      `Expected rendered Patrick Hand glyphs in ${selector}. Found ${JSON.stringify(fonts)}`,
    );
  } finally {
    await devtools.detach();
  }
}

export async function testWebComponentFonts(page, tag) {
  await page.route(fontRoute, (route) => route.fulfill({ contentType: 'font/ttf', body: font }));
  await page.route(cssRoute, (route) =>
    route.fulfill({
      contentType: 'text/css',
      body: '@import url("./form-fonts.css") screen; body { --imported-form-style: 1; }',
    }),
  );
  await page.route(nestedCssRoute, (route) =>
    route.fulfill({
      contentType: 'text/css',
      body: '@font-face { font-family: ImportedTestFont; src: url("./patrick-hand.ttf"); }',
    }),
  );
  try {
    assert.equal(
      await page.evaluate(() =>
        [...document.fonts].some((face) => /DirectTestFont|ImportedTestFont/.test(face.family)),
      ),
      false,
    );
    await page.evaluate(
      ({ tag, schema, uischema }) => {
        const originalLabel = document.createElement('label');
        originalLabel.id = 'font-host-label';
        originalLabel.style.fontFamily = 'serif';
        originalLabel.textContent = 'Host text';
        document.body.append(originalLabel);
        for (const [index, family] of ['DirectTestFont', 'ImportedTestFont'].entries()) {
          const form = Object.assign(document.createElement(tag), {
            id: `font-form-${index}`,
            schema,
            uischema,
            data: schema.examples[index],
          });
          const css = `
          @import url("./fonts/form.css");
          @font-face { font-family: DirectTestFont; src: url("./fonts/patrick-hand.ttf"); }
          @font-face { font-family: InstanceTestFont${index}; src: url("./fonts/patrick-hand.ttf"); }
          label, input { font: 400 16px ${family}, monospace !important; }
        `;
          if (index === 0) Object.assign(form, { customStyle: css });
          else
            form.setAttribute(
              tag.startsWith('jsonforms-svelte-') ? 'customstyle' : 'custom-style',
              css,
            );
          document.body.append(form);
        }
      },
      { tag, schema, uischema },
    );
    await page.waitForFunction((tag) => {
      const styles = document.head.querySelectorAll(`style[id="${tag}-fonts-custom"]`);
      const css = styles[0]?.textContent ?? '';
      const uniqueFaces = ['DirectTestFont', 'ImportedTestFont'];
      const expectedFragments = [
        'InstanceTestFont0',
        'InstanceTestFont1',
        new URL('./fonts/patrick-hand.ttf', location.href).href,
        '@media screen',
      ];
      return (
        styles.length === 1 &&
        uniqueFaces.every((family) => css.split(family).length === 2) &&
        expectedFragments.every((fragment) => css.includes(fragment)) &&
        !css.includes('--imported-form-style')
      );
    }, tag);
    await assertRenderedFont(page, `${tag}#font-form-0`, 'DirectTestFont');
    await assertRenderedFont(page, `${tag}#font-form-1`, 'ImportedTestFont');
    for (const [index, { name }] of schema.examples.slice(0, 2).entries()) {
      const input = page.locator(`${tag}#font-form-${index}`).getByRole('textbox');
      assert.equal(await input.inputValue(), name);
      assert.match(await input.evaluate((field) => getComputedStyle(field).fontFamily), /TestFont/);
    }
    assert.equal(
      await page
        .locator('#font-host-label')
        .evaluate((label) => getComputedStyle(label).fontFamily),
      'serif',
    );
    await page.evaluate(() => document.getElementById('font-form-0')?.remove());
    await page.waitForFunction((tag) => {
      const css = document.getElementById(`${tag}-fonts-custom`)?.textContent ?? '';
      return css.includes('InstanceTestFont1') && !css.includes('InstanceTestFont0');
    }, tag);
    await assertRenderedFont(page, `${tag}#font-form-1`, 'ImportedTestFont');

    await page.evaluate(async () => {
      const frame = document.createElement('iframe');
      frame.id = 'font-target-document';
      frame.srcdoc = '<!doctype html><body></body>';
      const loaded = new Promise((resolve) =>
        frame.addEventListener('load', resolve, { once: true }),
      );
      document.body.append(frame);
      await loaded;
      const child = frame.contentWindow;
      const fetchFromFrame = child.fetch.bind(child);
      child.fetch = (url, options) => {
        if (new URL(url, child.document.baseURI).pathname.endsWith('/fonts/form.css')) {
          frame.dataset.fontImport = 'requested';
        }
        return fetchFromFrame(url, options);
      };
      frame.contentDocument.body.append(document.getElementById('font-form-1'));
    });
    await page.waitForFunction((tag) => {
      const style = `${tag}-fonts-custom`;
      const destination = document.getElementById('font-target-document').contentDocument;
      return (
        !document.getElementById(style) &&
        destination.getElementById(style)?.textContent.includes('ImportedTestFont')
      );
    }, tag);
    assert.equal(
      await page.locator('#font-target-document').getAttribute('data-font-import'),
      'requested',
    );
    const adopted = page.frameLocator('#font-target-document').locator(`${tag}#font-form-1`);
    const face = await adopted.evaluate(async (element) => {
      const document = element.ownerDocument;
      const label = element.shadowRoot.querySelector('label:not([aria-hidden="true"])');
      return {
        family: document.defaultView.getComputedStyle(label).fontFamily.split(',')[0],
        status: (await document.fonts.load('16px "ImportedTestFont"', 'Your name')).map(
          (face) => face.status,
        ),
      };
    });
    assert.deepEqual(face, { family: 'ImportedTestFont', status: ['loaded'] });
    await adopted.evaluate((element) => element.remove());
    await page.waitForFunction((tag) => {
      const destination = document.getElementById('font-target-document').contentDocument;
      return !destination.getElementById(`${tag}-fonts-custom`);
    }, tag);
  } finally {
    await page.evaluate(() => {
      document.getElementById('font-form-0')?.remove();
      document.getElementById('font-form-1')?.remove();
      document.getElementById('font-target-document')?.remove();
      document.getElementById('font-host-label')?.remove();
    });
    await page.unroute(cssRoute);
    await page.unroute(nestedCssRoute);
    await page.unroute(fontRoute);
  }
  await page.waitForFunction((tag) => !document.getElementById(`${tag}-fonts-custom`), tag);
  assert.equal(
    await page.evaluate(() =>
      [...document.fonts].some((face) => /DirectTestFont|ImportedTestFont/.test(face.family)),
    ),
    false,
  );
  assert.equal(
    await page.evaluate(() =>
      getComputedStyle(document.body).getPropertyValue('--imported-form-style'),
    ),
    '',
  );
  if (tag === 'jsonforms-vue-vuetify') {
    await page.waitForFunction((tag) => {
      const css = document.getElementById(`${tag}-fonts`)?.textContent ?? '';
      return css.includes('agGridQuartz') && css.includes('Material Design Icons');
    }, tag);
    for (const font of ['agGridQuartz', 'Material Design Icons']) {
      assert.equal(
        await page.evaluate(async (font) => {
          const faces = await document.fonts.load(`16px "${font}"`);
          return faces.some((face) => face.status === 'loaded');
        }, font),
        true,
      );
    }
  }
}

const importOrder = behavior.find(({ id }) => id === 'web-component-font-import-order');

export async function testWebComponentFontImports(browser) {
  const page = await browser.newPage();
  const root = 'http://jsonforms-font-test.invalid';
  const requests = [];
  const stylesheets = new Map([
    [
      '/fonts/a.css',
      '@import url("./b.css"); @font-face { font-family: CycleA; src: url("./cycle-a.ttf"); }',
    ],
    [
      '/fonts/b.css',
      '@import url("./a.css"); @font-face { font-family: CycleB; src: url("./cycle-b.ttf"); }',
    ],
    [
      '/fonts/outer.css',
      '@import url("./nested/faces.css") supports(display: grid) screen; @font-face { font-family: OuterFace; src: url("./outer.ttf"); }',
    ],
    [
      '/fonts/nested/faces.css',
      '@font-face { font-family: NestedFace; src: url("../nested-face.ttf"); }',
    ],
    ['/fonts/bundled.css', '@font-face { font-family: OverrideFace; src: url("./bundled.ttf"); }'],
    ['/fonts/early.css', '@font-face { font-family: InstanceOverride; src: url("./early.ttf"); }'],
  ]);
  try {
    await page.route(`${root}/**`, (route) => {
      const path = new URL(route.request().url()).pathname;
      requests.push(path);
      if (path === '/')
        return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' });
      const css = stylesheets.get(path);
      if (css) return route.fulfill({ contentType: 'text/css', body: css });
      if (path.endsWith('.ttf')) return route.fulfill({ contentType: 'font/ttf', body: font });
      return route.fulfill({ status: 404 });
    });
    await page.goto(root);
    const source = readFileSync(
      new URL(
        '../../packages/jsonforms-vue-extended-renderers/src/webcomponent/inject-fonts.ts',
        import.meta.url,
      ),
      'utf8',
    );
    await page.addScriptTag({
      content: stripTypeScriptTypes(source).replace(
        'export function createWebComponentFonts',
        'globalThis.createWebComponentFonts = function',
      ),
    });
    await page.evaluate(() => {
      const createFonts = globalThis.createWebComponentFonts;
      createFonts('font-a').update(document, '', '@import url("/fonts/a.css");');
      createFonts('font-b').update(document, '', '@import url("/fonts/b.css");');
      createFonts('font-nested').update(document, '', '@import url("/fonts/outer.css");');
      createFonts('font-order').update(
        document,
        '@import url("/fonts/bundled.css");',
        '@font-face { font-family: OverrideFace; src: url("/fonts/custom.ttf"); }',
      );
      createFonts('font-instances').update(document, '', '@import url("/fonts/early.css");');
      createFonts('font-instances').update(
        document,
        '',
        '@font-face { font-family: InstanceOverride; src: url("/fonts/later.ttf"); }',
      );
    });
    // Get both the base and custom sheets before requesting any OverrideFace
    // glyphs. This distinguishes which source actually wins the cascade.
    await page.waitForFunction(() =>
      document.getElementById('font-order-fonts')?.textContent?.includes('bundled.ttf'),
    );
    await page.waitForFunction(() =>
      document.getElementById('font-instances-fonts-custom')?.textContent?.includes('early.ttf'),
    );
    await page.evaluate(async () => {
      for (const family of ['OverrideFace', 'InstanceOverride']) {
        const sample = document.createElement('span');
        sample.textContent = 'Font check';
        sample.style.font = `16px ${family}, monospace`;
        document.body.append(sample);
        sample.getBoundingClientRect();
      }
      await document.fonts.ready;
    });

    const faults = [];
    if (!requests.includes('/fonts/custom.ttf') || requests.includes('/fonts/bundled.ttf')) {
      faults.push(importOrder.expected.renderedOverride);
    }
    assert.ok(requests.includes('/fonts/later.ttf'), 'The later instance retains font precedence');
    assert.ok(
      !requests.includes('/fonts/early.ttf'),
      'The earlier import must not override the later instance',
    );
    const expanded = await page
      .waitForFunction(
        () => {
          const sheet = (id) =>
            document.getElementById(`font-${id}-fonts-custom`)?.textContent ?? '';
          const precedes = (css, first, second) =>
            css.includes(first) && css.indexOf(first) < css.indexOf(second);
          const nested = sheet('nested');
          return (
            precedes(sheet('a'), 'CycleB', 'CycleA') &&
            precedes(sheet('b'), 'CycleA', 'CycleB') &&
            nested.includes('@media screen') &&
            nested.includes('@supports (display: grid)') &&
            precedes(nested, 'NestedFace', 'OuterFace') &&
            nested.includes(new URL('/fonts/nested-face.ttf', location.href).href)
          );
        },
        undefined,
        { timeout: 3000 },
      )
      .then(
        () => true,
        () => false,
      );
    if (!expanded) faults.push(importOrder.expected.nestedFace, importOrder.expected.sourceOrder);
    for (const path of ['/fonts/a.css', '/fonts/b.css']) {
      if (requests.filter((request) => request === path).length !== 1) {
        faults.push(`fetch ${path} once across concurrent traversals`);
      }
    }
    assert.deepEqual(faults, []);
  } finally {
    await page.close();
  }
}

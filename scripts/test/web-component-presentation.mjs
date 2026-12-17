import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

export async function testWebComponentDelegatedEvents(page, tag) {
  await page.evaluate((tag) => {
    const boundary = document.createElement('section');
    boundary.id = 'delegated-form-boundary';
    const form = Object.assign(document.createElement(tag), {
      schema: { type: 'object', properties: { name: { type: 'string', minLength: 2 } } },
      uischema: {
        type: 'VerticalLayout',
        elements: [
          { type: 'Control', scope: '#/properties/name' },
          { type: 'Button', label: 'Save name', action: 'saveName', script: '() => undefined' },
        ],
      },
      data: { name: 'Ada' },
    });
    const emitted = new Map();
    const delegated = new Map();
    for (const type of ['change', 'validity-change', 'handle-action', 'ui-diagnostic']) {
      emitted.set(type, []);
      delegated.set(type, []);
      form.addEventListener(type, (event) => {
        if (event instanceof CustomEvent) emitted.get(type).push(event);
      });
      boundary.addEventListener(type, (event) => {
        if (!(event instanceof CustomEvent)) return;
        delegated.get(type).push(event);
        if (type === 'handle-action') {
          const action = event.detail[0];
          action.callback = (received) => {
            boundary.saved = received.context.data.name;
          };
        }
      });
    }
    boundary.emitted = emitted;
    boundary.delegated = delegated;
    boundary.attachShadow({ mode: 'open' }).append(form);
    document.body.append(boundary);
  }, tag);

  const boundary = page.locator('#delegated-form-boundary');
  const host = await boundary.elementHandle();
  try {
    const field = boundary.getByRole('textbox', { name: 'Name', exact: true });
    await field.fill('X');
    await field.press('Tab');
    await page.waitForFunction(
      (element) =>
        element.emitted
          .get('validity-change')
          .some(({ detail }) => detail[0].errors.some(({ keyword }) => keyword === 'minLength')),
      host,
      { timeout: 5000 },
    );
    assert.ok(
      await boundary.evaluate((element) =>
        element.delegated
          .get('validity-change')
          .some(({ detail }) => detail[0].errors.some(({ keyword }) => keyword === 'minLength')),
      ),
      `${tag} reports its validation result across the enclosing Shadow DOM`,
    );
    await field.fill('Grace');
    await field.press('Tab');
    await boundary.getByRole('button', { name: 'Save name', exact: true }).click();
    await page.waitForFunction((element) => element.saved === 'Grace', host);
    await boundary.evaluate((element) => {
      for (const [type, events] of element.delegated) {
        const emitted = element.emitted.get(type);
        if (
          events.length === 0 ||
          events.length !== emitted.length ||
          events.some(
            (event, index) =>
              event !== emitted[index] ||
              !event.bubbles ||
              !event.composed ||
              !Array.isArray(event.detail) ||
              event.detail.length !== 1,
          )
        ) {
          throw new Error(
            `Expected one delegated event for each ${type} emission with its original payload`,
          );
        }
      }
    });
    assert.deepEqual(
      await boundary.evaluate((element) => ({
        data: element.delegated.get('change').at(-1).detail[0].data,
        actions: element.delegated.get('handle-action').length,
      })),
      { data: { name: 'Grace' }, actions: 1 },
    );
  } finally {
    await host.dispose();
    await boundary.evaluate((element) => element.remove());
  }
}

async function expectScheme(input, scheme) {
  await input.evaluate(
    (element, scheme) =>
      new Promise((resolve, reject) => {
        const deadline = performance.now() + 3000;
        function check() {
          const actual = element.ownerDocument.defaultView.getComputedStyle(element).colorScheme;
          if (actual === scheme) resolve();
          else if (performance.now() >= deadline)
            reject(new Error(`Expected ${scheme}, got ${actual}`));
          else requestAnimationFrame(check);
        }
        check();
      }),
    scheme,
  );
}

export async function testWebComponentPresentation(page, tag) {
  if (tag.endsWith('vuetify')) await testVuetifyShadowTheme(page, tag);
  await page.emulateMedia({ colorScheme: 'light' });
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { name: { type: 'string', minLength: 3 } } },
    uischema: { type: 'Control', scope: '#/properties/name' },
    data: { name: 'Keep this value' },
  });
  const input = form.getByRole('textbox', { name: 'Name', exact: true });
  try {
    await expectScheme(input, 'light');
    await expectScheme(form, 'light');
    await form.evaluate((element) => {
      element.mode = 'light';
      element.setAttribute('dark', '');
    });
    await expectScheme(input, 'dark');
    await expectScheme(form, 'dark');
    await form.evaluate((element) => {
      element.mode = 'dark';
      element.setAttribute('dark', 'false');
    });
    await expectScheme(input, 'light');
    await form.evaluate((element) => {
      element.removeAttribute('dark');
      element.mode = 'system';
    });
    await form.evaluate((element) => element.setAttribute('rtl', ''));
    assert.equal(await input.evaluate((element) => getComputedStyle(element).direction), 'rtl');
    await form.evaluate((element) => element.setAttribute('readonly', ''));
    assert.equal(await input.isEditable(), false);
    await form.evaluate((element) => {
      element.removeAttribute('readonly');
      element.rtl = false;
    });
    assert.equal(await input.isEditable(), true);
    assert.equal(await input.evaluate((element) => getComputedStyle(element).direction), 'ltr');

    await input.focus();
    await input.evaluate((element) => element.setSelectionRange(0, 4));
    await page.emulateMedia({ colorScheme: 'dark' });
    await expectScheme(input, 'dark');
    await form.evaluate((element) => (element.mode = false));
    await expectScheme(input, 'light');
    await form.evaluate((element) => (element.mode = 42));
    await expectScheme(input, 'dark');
    assert.equal(await input.inputValue(), 'Keep this value');
    assert.deepEqual(
      await input.evaluate((element) => [
        element.getRootNode().activeElement === element,
        element.selectionStart,
        element.selectionEnd,
      ]),
      [true, 0, 4],
    );

    await form.evaluate((element) => {
      const frame = document.createElement('iframe');
      frame.dataset.themeDocument = 'true';
      document.body.append(frame);
      const view = frame.contentWindow;
      const matchMedia = view.matchMedia.bind(view);
      const query = Object.assign(new view.EventTarget(), {
        media: '(prefers-color-scheme: dark)',
        matches: false,
      });
      view.matchMedia = (media) => (media === query.media ? query : matchMedia(media));
      frame.contentDocument.body.append(element);
    });
    const adoptedForm = page.frameLocator('iframe[data-theme-document]').locator(tag);
    const adopted = adoptedForm.getByRole('textbox', { name: 'Name', exact: true });
    await expectScheme(adopted, 'light');
    await adopted.evaluate((element) => {
      const view = element.ownerDocument.defaultView;
      const query = view.matchMedia('(prefers-color-scheme: dark)');
      query.matches = true;
      query.dispatchEvent(new view.MediaQueryListEvent('change', { matches: true }));
    });
    await expectScheme(adopted, 'dark');
    await expectScheme(adoptedForm, 'dark');
    assert.equal(await adopted.inputValue(), 'Keep this value');

    const adoptedHost = await adoptedForm.elementHandle();
    try {
      const owner = await adoptedHost.ownerFrame();
      await adopted.fill('X');
      await adopted.press('Tab');
      await owner.waitForFunction(
        (element) =>
          element.latestData?.name === 'X' &&
          element.latestValidity?.current &&
          !element.latestValidity.valid &&
          element.latestValidity.errors.some(({ keyword }) => keyword === 'minLength'),
        adoptedHost,
      );
    } finally {
      await adoptedHost.dispose();
    }
  } finally {
    const frame = page.locator('iframe[data-theme-document]');
    if (await frame.count()) await frame.evaluate((element) => element.remove());
    else await form.evaluate((element) => element.remove());
    await page.emulateMedia({ colorScheme: null });
  }
}

async function testVuetifyShadowTheme(page, tag) {
  const stylesheet = 'vuetify-theme-stylesheet';
  const hostStyle = ':root { --vuetify-host-theme-probe: preserved; }';
  await page.evaluate(
    ({ stylesheet, hostStyle }) => {
      const style = document.createElement('style');
      style.id = stylesheet;
      style.textContent = hostStyle;
      document.head.append(style);
    },
    { stylesheet, hostStyle },
  );
  const props = {
    schema: { type: 'object', properties: { name: { type: 'string' } } },
    uischema: { type: 'Control', scope: '#/properties/name' },
    data: { name: 'Original' },
  };
  const first = await mountTemplateForm(page, tag, {
    ...props,
    mode: 'light',
    vuetifyOptions: {
      theme: {
        defaultTheme: 'berry',
        themes: {
          berry: { dark: false, colors: { primary: '#822254' } },
          berryDark: { dark: true, colors: { primary: '#d289ac' } },
        },
      },
    },
  });
  await first.evaluate((element) => (element.id = 'berry-form'));
  const berry = page.locator('#berry-form');
  const second = await mountTemplateForm(page, tag, {
    ...props,
    mode: 'light',
    vuetifyOptions: {
      theme: {
        stylesheetId: 'garden-theme-stylesheet',
        defaultTheme: 'garden',
        themes: { garden: { dark: false, colors: { primary: '#206a40' } } },
      },
    },
  });
  const primary = (element) =>
    element.evaluate((element) => getComputedStyle(element).getPropertyValue('--v-theme-primary'));
  const head = page.locator(`head > #${stylesheet}`);
  try {
    const input = berry.getByRole('textbox', { name: 'Name' });
    const garden = second.getByRole('textbox', { name: 'Name' });
    await input.waitFor();
    await garden.waitFor();
    assert.equal(await head.textContent(), hostStyle);
    assert.equal(await page.locator('head > #garden-theme-stylesheet').count(), 0);
    assert.equal(await primary(input), '130,34,84');
    assert.equal(await primary(garden), '32,106,64');

    await input.focus();
    await berry.evaluate((element) => (element.mode = 'dark'));
    await expectScheme(input, 'dark');
    assert.equal(await primary(input), '210,137,172');
    assert.equal(await primary(berry), '210,137,172');
    assert.equal(await primary(garden), '32,106,64');
    await berry.evaluate((element) => {
      const options = structuredClone(element.vuetifyOptions);
      options.theme.themes.berryDark.colors.primary = '#a7628a';
      element.vuetifyOptions = options;
    });
    assert.equal(await primary(input), '167,98,138');
    assert.equal(await primary(berry), '167,98,138');
    assert.equal(await primary(garden), '32,106,64');
    assert.equal(await head.textContent(), hostStyle);
    assert.ok(await input.evaluate((element) => element.getRootNode().activeElement === element));
    assert.equal(await input.inputValue(), 'Original');
  } finally {
    await second.evaluate((element) => element.remove());
    await berry.evaluate((element) => element.remove());
    await head.evaluate((element) => element.remove());
  }
}

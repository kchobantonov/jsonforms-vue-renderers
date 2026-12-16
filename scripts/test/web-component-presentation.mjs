import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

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

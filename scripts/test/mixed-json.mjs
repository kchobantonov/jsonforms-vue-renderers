import assert from 'node:assert/strict';

export async function testMixedJson(page, tag) {
  await mountJsonFields(page, tag);
  const form = page.locator(tag).last();
  const editors = form.locator('.monaco-editor');
  const first = editors.nth(0);
  const second = editors.nth(1);
  await second.waitFor();
  assert.equal(await form.getByRole('combobox').count(), 0);
  assert.equal((await first.locator('.view-lines').textContent()).trim(), 'null');

  // The shape is valid JSON, but only the second field's local reference permits the value.
  await replaceJson(page, first, '{"name":"second"}');
  await waitForErrors(form, ['enum']);
  await first.locator('.squiggly-warning, .squiggly-error').first().waitFor();
  assert.equal(await second.locator('.squiggly-warning, .squiggly-error').count(), 0);
  assert.deepEqual(await form.evaluate((el) => el.jsonResult.data.left), { name: 'second' });

  await replaceJson(page, first, '{"name":');
  await waitForErrors(form, ['enum', 'invalidJson']);
  const lines = await first.locator('.view-lines').elementHandle();
  await page.waitForFunction((element) => element.textContent.trim() === '{"name":', lines);
  assert.deepEqual(await form.evaluate((el) => el.jsonResult.data.left), { name: 'second' });
  await replaceJson(page, second, '[1,');
  await waitForErrors(form, ['enum', 'invalidJson', 'invalidJson']);

  const read = form.getByRole('button', { name: 'Read JSON fields' });
  await checkBlocked(form, read);
  await replaceJson(page, first, 'null');
  await waitForErrors(form, ['invalidJson']);
  assert.equal(await form.evaluate((el) => el.jsonResult.data.left), null);
  await checkBlocked(form, read);

  await replaceJson(page, second, '{"name":"second"}');
  await waitForErrors(form, []);
  await read.evaluate(async (el) => {
    el.click();
    await new Promise(requestAnimationFrame);
  });
  assert.deepEqual(await form.evaluate((el) => el.jsonAction), {
    left: null,
    right: { name: 'second' },
  });

  await replaceJson(page, second, '{"name":');
  await waitForErrors(form, ['invalidJson']);
  await form.evaluate((el) => {
    const left = el.uischema.elements[0];
    el.uischema = { ...el.uischema, elements: [left] };
  });
  await waitForErrors(form, []);
  await form.evaluate((el) => el.remove());
}

async function checkBlocked(form, button) {
  await button.evaluate(async (element) => {
    element.click();
    await new Promise(requestAnimationFrame);
  });
  assert.equal(await form.evaluate((element) => element.jsonAction), undefined);
}

export async function replaceJson(page, editor, value) {
  const lines = editor.locator('.view-lines');
  await lines.click();
  const modifier = await page.evaluate(() =>
    navigator.platform.includes('Mac') ? 'Meta' : 'Control',
  );
  await page.keyboard.press(`${modifier}+a`);
  await editor.locator('textarea.inputarea').evaluate((input, text) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', text);
    input.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
    );
  }, value);
}

async function waitForErrors(form, keywords) {
  await form.evaluate((element, keywords) => {
    const expected = JSON.stringify([...keywords].sort());
    if (
      JSON.stringify(element.jsonResult?.errors.map(({ keyword }) => keyword).sort()) === expected
    )
      return;
    return new Promise((resolve, reject) => {
      const listener = () => {
        if (
          JSON.stringify(element.jsonResult?.errors.map(({ keyword }) => keyword).sort()) ===
          expected
        ) {
          clearTimeout(timer);
          element.removeEventListener('change', listener);
          resolve();
        }
      };
      const timer = setTimeout(() => {
        element.removeEventListener('change', listener);
        reject(
          new Error(`Expected ${expected}, got ${JSON.stringify(element.jsonResult?.errors)}`),
        );
      }, 5000);
      element.addEventListener('change', listener);
    });
  }, keywords);
}

async function mountJsonFields(page, tag) {
  await page.evaluate((tag) => {
    const form = document.createElement(tag);
    const field = (name) => ({
      type: ['object', 'null'],
      properties: { name: { $ref: `#/definitions/${name}` } },
      required: ['name'],
    });
    form.schema = {
      type: 'object',
      definitions: {
        LeftName: { enum: ['first'] },
        RightName: { enum: ['second'] },
      },
      properties: { left: field('LeftName'), right: field('RightName') },
    };
    form.config = { jsonformsExtended: { mixed: { structuredLayout: 'code' } } };
    form.uischema = {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/left', label: 'First JSON field' },
        {
          type: 'Control',
          scope: '#/properties/right',
          label: 'Second JSON field',
          options: { structuredLayout: 'code' },
        },
        { type: 'Button', label: 'Read JSON fields', action: 'readJsonFields' },
      ],
    };
    form.data = { left: null, right: { name: 'second' } };
    form.addEventListener('change', ({ detail }) => {
      [form.jsonResult] = Array.isArray(detail) ? detail : [detail];
    });
    form.addEventListener('handle-action', ({ detail }) => {
      const [action] = Array.isArray(detail) ? detail : [detail];
      form.jsonAction = action.context.data;
    });
    document.body.append(form);
  }, tag);
}

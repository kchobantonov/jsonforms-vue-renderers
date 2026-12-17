import assert from 'node:assert/strict';
import { downloadDemoForm, importDemoForm } from './form-document.mjs';
import { replaceJson } from './mixed-json.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const schema = { type: 'object', properties: { code: { type: 'string' } } };
const control = (focus, options) => ({
  type: 'Control',
  scope: '#/properties/code',
  options: { format: 'code', focus, ...options },
});
const originalCode = 'original\nsecond line\nlast';
const replacementCode = 'from host\nsecond line\nlast';
const editedCode = 'from host\nsecond x\nlast';

async function selectLastWordOnSecondLine(input) {
  await input.focus();
  await input.press('ArrowDown');
  await input.press('End');
  for (let index = 0; index < 4; index++) await input.press('Shift+ArrowLeft');
}

export async function testMonacoExternalSelection(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema: control(false, { language: 'plaintext' }),
    data: { code: originalCode },
  });
  const host = await form.elementHandle();
  try {
    const surface = form.locator('.monaco-editor');
    const input = form.getByRole('textbox', { name: 'Code', exact: true });
    const lines = surface.locator('.view-lines');
    await lines.filter({ hasText: 'original' }).waitFor();
    const uri = await surface.getAttribute('data-uri');
    assert.ok(uri);
    await selectLastWordOnSecondLine(input);

    await form.evaluate((element, code) => {
      element.data = { code };
    }, replacementCode);
    await lines.filter({ hasText: 'from host' }).waitFor();
    await page.waitForFunction(
      ([element, text]) => element.latestData?.code === text,
      [host, replacementCode],
    );
    assert.equal(await surface.getAttribute('data-uri'), uri);
    assert.equal(await input.and(page.locator(':focus')).count(), 1);
    await input.press('x');
    await input.evaluate((element) => element.blur());
    await page.waitForFunction(
      ([element, text]) =>
        typeof element.latestData?.code === 'string' && element.latestData.code !== text,
      [host, replacementCode],
    );
    const saved = await form.evaluate((element) => element.latestData.code);
    assert.equal(
      saved,
      editedCode,
      `${tag} keeps the active selection across a host value replacement`,
    );
  } finally {
    await host.dispose();
    await form.evaluate((element) => element.remove());
  }
}

export async function testDemoMonacoExternalSelection(page, url, tag, webcomponent) {
  const family = tag.split('-').at(-1);
  await page.addInitScript(
    (key) => localStorage.setItem(key, JSON.stringify('demo-and-data')),
    `${family}-example-layout`,
  );
  await page.goto(`${url}#/examples/main?drawer=false&use-webcomponent=${webcomponent}`);
  await importDemoForm(page, 'monaco-selection.form.json', {
    schema,
    uischema: control(false, { language: 'plaintext' }),
    data: { code: originalCode },
  });
  const input = page.getByRole('textbox', { name: 'Code', exact: true });
  const editors = page.locator('.monaco-editor:visible');
  const code = editors.filter({ has: input });
  const data = editors.filter({ hasNot: input });
  await code.locator('.view-lines').filter({ hasText: 'original' }).waitFor();
  const uri = await code.getAttribute('data-uri');
  assert.ok(uri);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await selectLastWordOnSecondLine(input);
  await replaceJson(page, data, JSON.stringify({ code: replacementCode }));
  await page.getByRole('button', { name: 'Apply Data', exact: true }).click();
  await code.locator('.view-lines').filter({ hasText: 'from host' }).waitFor();
  assert.equal(await code.getAttribute('data-uri'), uri);
  await input.press('x');
  await input.evaluate((element) => element.blur());
  const { document } = await downloadDemoForm(page);
  assert.equal(document.data.code, editedCode);
}

export async function testMonacoInitialFocus(page, tag) {
  const outside = await page.evaluateHandle(() => {
    const button = document.createElement('button');
    button.textContent = 'Outside the form';
    document.body.prepend(button);
    return button;
  });
  const hide = await page.addStyleTag({ content: `${tag}[hidden] { display: none !important; }` });
  const mount = (props) =>
    mountTemplateForm(page, tag, {
      schema,
      uischema: control(true),
      data: { code: 'initial' },
      ...props,
    });
  try {
    const visible = await mount({
      config: { separateReadonlyFromDisabled: true },
      uischema: control(true, { readonly: true }),
      rtl: true,
    });
    const input = visible.getByRole('textbox', { name: 'Code', exact: true });
    await input.and(page.locator(':focus')).waitFor({ timeout: 8000 });
    const lines = visible.locator('.view-lines');
    assert.equal(await lines.evaluate((element) => getComputedStyle(element).direction), 'ltr');
    await outside.focus();
    await visible.evaluate((form) => {
      form.data = { code: 'replacement' };
      form.mode = 'dark';
    });
    await lines.filter({ hasText: 'replacement' }).waitFor();
    assert.equal(await outside.evaluate((element) => element === document.activeElement), true);
    await visible.evaluate((form) => form.remove());

    const hidden = await mount({ hidden: true });
    await hidden.locator('.monaco-editor').waitFor({ state: 'attached' });
    await hidden.evaluate((form) => {
      form.hidden = false;
    });
    await hidden.getByRole('textbox', { name: 'Code', exact: true }).waitFor();
    await hidden.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    assert.equal(await outside.evaluate((element) => element === document.activeElement), true);
    await hidden.evaluate((form) => form.remove());

    const disabled = await mount({
      uischema: {
        ...control(true),
        rule: { effect: 'DISABLE', condition: { scope: '#', schema: true } },
      },
    });
    await testMonacoDisabledFocus(page, disabled, outside);
    await disabled.evaluate((form) => form.remove());

    const late = await mount({ uischema: control(false) });
    const editor = late.locator('.monaco-editor');
    await editor.waitFor();
    const model = await editor.getAttribute('data-uri');
    await late.evaluate((form, uischema) => {
      form.uischema = uischema;
      form.data = { code: 'updated' };
    }, control(true));
    await late.locator('.view-lines').filter({ hasText: 'updated' }).waitFor();
    assert.equal(await editor.getAttribute('data-uri'), model);
    assert.equal(await outside.evaluate((element) => element === document.activeElement), true);
    await late.evaluate((form) => form.remove());
    if (tag.endsWith('-vuetify')) {
      const empty = await mount({ uischema: control(false), data: { code: '' } });
      const container = await empty.locator('.monaco-editor').elementHandle();
      const opacity = (value) =>
        page.waitForFunction(
          ([element, expected]) => getComputedStyle(element).opacity === expected,
          [container, value],
        );
      try {
        await opacity('0');
        await empty.getByRole('textbox', { name: 'Code', exact: true }).focus();
        await opacity('1');
        await outside.focus();
        await opacity('0');
      } finally {
        await container.dispose();
        await empty.evaluate((form) => form.remove());
      }
    }
  } finally {
    await hide.evaluate((element) => element.remove());
    await outside.evaluate((element) => element.remove());
    await outside.dispose();
  }
}

async function testMonacoDisabledFocus(page, form, outside) {
  const input = form.getByRole('textbox', { name: 'Code', exact: true });
  const expand = form.getByRole('button', { name: 'Maximize code editor' });
  const family = (await form.evaluate((element) => element.localName)).split('-').at(-1);
  const nativeButton = { antdv: '.ant-btn', shadcn: '[data-slot="button"]', vuetify: '.v-btn' };
  await input.waitFor();
  assert.equal(await expand.and(form.locator(nativeButton[family])).count(), 1);
  assert.equal(await input.getAttribute('tabindex'), '-1');
  assert.equal(await input.isDisabled(), true);
  assert.equal(await expand.isDisabled(), true);
  assert.equal(await outside.evaluate((element) => element === document.activeElement), true);
  await page.keyboard.press('Tab');
  assert.equal(await input.and(page.locator(':focus')).count(), 0);

  await form.evaluate(
    (el, uischema) => {
      el.uischema = uischema;
    },
    control(false, { monaco: { options: { tabIndex: 2 } } }),
  );
  await input.and(form.locator('[tabindex="2"]')).waitFor();
  assert.equal(await input.isDisabled(), false);
  assert.equal(await expand.isEnabled(), true);
  await expand.press('Enter');
  await form.getByRole('button', { name: 'Restore code editor' }).waitFor();
  await input.and(page.locator(':focus')).waitFor();
  await input.press('Escape');
  await expand.waitFor();
  await outside.focus();
}

export async function testMonacoPermissions(page, tag) {
  const vuetify = { 'v-monaco-editor': { clearable: true } };
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema: control(false, { vuetify }),
    data: { code: 'initial' },
    config: { separateReadonlyFromDisabled: true },
  });
  const input = form.getByRole('textbox', { name: 'Code', exact: true });
  const lines = form.locator('.view-lines');
  const clear = form.locator('.v-field__clearable');
  const deferred = tag.includes('vuetify');
  try {
    await input.waitFor();
    if (deferred) {
      await clear.waitFor({ state: 'attached' });
      await form.evaluate((element) => {
        function revokeOnPending({ detail }) {
          if (!(Array.isArray(detail) ? detail[0] : detail).pending) return;
          element.removeEventListener('validity-change', revokeOnPending);
          element.readonly = true;
        }
        element.addEventListener('validity-change', revokeOnPending);
      });
    }
    await input.press('End');
    await input.press('x');
    if (!deferred) {
      await lines.filter({ hasText: /^initialx$/ }).waitFor();
      await form.evaluate((element) => {
        element.readonly = true;
      });
    }
    await page.waitForFunction((tag) => [...document.querySelectorAll(tag)].at(-1).readonly, tag);
    const stored = deferred ? 'initial' : 'initialx';
    await lines.filter({ hasText: new RegExp(`^${stored}$`) }).waitFor();
    if (deferred) await clear.waitFor({ state: 'detached' });
    await input.focus();
    await input.and(page.locator(':focus')).waitFor();
    await input.press('Home');
    await input.press('y');
    assert.equal(await lines.textContent(), stored);
    assert.equal(await form.evaluate((element) => element.latestData?.code), stored);
    assert.equal(await form.evaluate((element) => element.latestValidity.pending), false);

    await form.evaluate(
      (element, readonlySchema) => {
        element.uischema = readonlySchema;
        element.readonly = false;
      },
      control(false, {
        vuetify,
        monaco: { options: { readOnly: true, ariaLabel: 'Read-only code' } },
      }),
    );
    const readonlyInput = form.getByRole('textbox', { name: 'Read-only code', exact: true });
    await readonlyInput.waitFor();
    if (deferred) await clear.waitFor({ state: 'detached' });
    await readonlyInput.press('y');
    assert.equal(await lines.textContent(), stored);
    assert.equal(await form.evaluate((element) => element.latestData?.code), stored);

    await form.evaluate(
      (element, uiSchema) => (element.uischema = uiSchema),
      control(false, { vuetify }),
    );
    await input.waitFor();
    await input.press('End');
    await input.press('z');
    await input.blur();
    await form
      .page()
      .waitForFunction(
        ({ tag, value }) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.code === value,
        { tag, value: `${stored}z` },
      );
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testMonacoConvertedDraft(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { code: { type: 'object' } } },
    uischema: control(false, { language: 'json', convertJson: true }),
    data: { code: { saved: true } },
    config: { separateReadonlyFromDisabled: true },
  });
  const editor = form.locator('.monaco-editor');
  const lines = editor.locator('.view-lines');
  const input = form.getByRole('textbox', { name: 'Code', exact: true });
  const compact = lines.filter({ hasText: /^\{"saved":false\}$/ });
  const syntaxError = form.getByText('Enter valid JSON.', { exact: true }).first();
  const removeClosingBrace = async () => {
    await compact.waitFor();
    await input.press('End');
    await input.press('Backspace');
    await syntaxError.waitFor();
  };
  try {
    await input.waitFor();
    await lines.getByText('"saved": true', { exact: false }).waitFor();
    await replaceJson(page, editor, '{"saved":false}');
    await removeClosingBrace();
    await lines.filter({ hasText: /^\{"saved":false$/ }).waitFor();
    assert.deepEqual(await form.evaluate((element) => element.latestData.code), { saved: false });

    await replaceJson(page, editor, '{"saved":false}');
    await syntaxError.waitFor({ state: 'hidden' });

    await removeClosingBrace();
    await form.evaluate((element) => {
      element.readonly = true;
    });
    await syntaxError.waitFor({ state: 'hidden' });
    await lines.getByText('"saved": false', { exact: false }).waitFor();
    assert.deepEqual(await form.evaluate((element) => element.latestData.code), { saved: false });
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

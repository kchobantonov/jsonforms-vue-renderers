import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

const schema = { type: 'object', properties: { code: { type: 'string' } } };
const control = (focus, options) => ({
  type: 'Control',
  scope: '#/properties/code',
  options: { format: 'code', focus, ...options },
});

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
    });
    const input = visible.getByRole('textbox', { name: 'Code', exact: true });
    await input.and(page.locator(':focus')).waitFor({ timeout: 8000 });
    await outside.focus();
    await visible.evaluate((form) => {
      form.data = { code: 'replacement' };
      form.mode = 'dark';
    });
    await visible.locator('.view-lines').filter({ hasText: 'replacement' }).waitFor();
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
    await disabled.getByRole('textbox', { name: 'Code', exact: true }).waitFor();
    assert.equal(await outside.evaluate((element) => element === document.activeElement), true);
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
  } finally {
    await hide.evaluate((element) => element.remove());
    await outside.evaluate((element) => element.remove());
    await outside.dispose();
  }
}

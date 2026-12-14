import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

export async function testMixedTreeFixedTypes(page, tag) {
  const viewport = page.viewportSize();
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      $defs: { amount: { type: 'number', title: 'Amount' } },
      properties: {
        payload: {
          type: ['object', 'string'],
          properties: {
            amount: { $ref: '#/$defs/amount' },
            none: { type: 'null' },
          },
        },
      },
    },
    uischema: { type: 'Control', scope: '#/properties/payload', label: 'Payload' },
    data: { payload: { amount: 4, none: null } },
  });

  try {
    const tree = form.getByRole('region', { name: 'Value structure', exact: true });
    const detail = form.getByRole('region', { name: 'Selected value', exact: true });
    await tree.getByRole('button', { name: 'Show primitive values', exact: true }).press('Space');
    await tree.getByText('amount', { exact: true }).click();

    const type = detail.locator('.jsonforms-mixed-fixed-type');
    const selector = type.getByRole('combobox', { name: 'Value type', exact: true });
    const editor = detail.getByRole('spinbutton').or(detail.getByRole('textbox')).first();
    await type.getByText('number', { exact: true }).filter({ visible: true }).first().waitFor();
    await editor.waitFor();
    assert.equal(await editor.inputValue(), '4');
    assert.ok((await type.boundingBox()).x < (await editor.boundingBox()).x);

    await page.setViewportSize({ ...viewport, width: 410 });
    const inputBounds = await editor.boundingBox();
    const selectorBounds = await type.boundingBox();
    assert.ok(inputBounds.y >= selectorBounds.y + selectorBounds.height);
    await editor.fill('4.5');
    await editor.press('Tab');
    const handle = await form.elementHandle();
    try {
      await page.waitForFunction((el) => el.latestData?.payload.amount === 4.5, handle);
    } finally {
      await handle.dispose();
    }

    await tree.getByText('none', { exact: true }).click();
    await type.getByText('null', { exact: true }).filter({ visible: true }).first().waitFor();
    assert.equal(await editor.count(), 0);
    assert.ok(await selector.isEnabled());
  } finally {
    await form.evaluate((el) => el.remove());
    await page.setViewportSize(viewport);
  }
}

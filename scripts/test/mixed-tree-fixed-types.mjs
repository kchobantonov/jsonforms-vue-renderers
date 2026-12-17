import assert from 'node:assert/strict';
import { waitForMixedTreePanesStacked } from './mixed-tree-viewports.mjs';
import { selectOneOf } from './oneof-select.mjs';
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
            profile: {
              type: 'object',
              properties: { city: { type: 'string', title: 'City' } },
            },
            waypoints: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    uischema: { type: 'Control', scope: '#/properties/payload', label: 'Payload' },
    data: { payload: { amount: 4, none: null, profile: { city: 'Oslo' }, waypoints: ['Bergen'] } },
  });

  try {
    const { tree, detail } = await showPrimitiveTreeRows(form);
    await tree.getByText('amount', { exact: true }).click();

    const type = detail.locator('.jsonforms-mixed-fixed-type');
    const selector = type.getByRole('combobox', { name: 'Value type', exact: true });
    const editor = detail.getByRole('spinbutton').or(detail.getByRole('textbox')).first();
    await type.getByText('number', { exact: true }).filter({ visible: true }).first().waitFor();
    await editor.waitFor();
    assert.equal(await editor.inputValue(), '4');
    assert.ok((await type.boundingBox()).x < (await editor.boundingBox()).x);

    const city = detail.getByRole('textbox', { name: 'City', exact: true });
    await tree.getByText('profile', { exact: true }).click();
    await assertFullWidthComplexType(type, 'object', city);
    assert.equal(await city.inputValue(), 'Oslo');

    await page.setViewportSize({ ...viewport, width: 410 });
    await waitForMixedTreePanesStacked(page, form);
    await assertFullWidthComplexType(type, 'object', city);
    await tree.getByText('waypoints', { exact: true }).click();
    await assertFullWidthComplexType(type, 'array', detail.locator('input[value="Bergen"]'));
    await tree.getByText('amount', { exact: true }).click();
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

async function assertFullWidthComplexType(type, value, editor) {
  await type.getByText(value, { exact: true }).filter({ visible: true }).first().waitFor();
  await editor.waitFor();
  const { width, availableWidth, bottom } = await type.evaluate((element) => {
    const field = element.querySelector('[data-mixed-type-select]').getBoundingClientRect();
    return {
      width: field.width,
      availableWidth: element.parentElement.clientWidth,
      bottom: field.bottom,
    };
  });
  const editorBounds = await editor.boundingBox();
  assert.ok(
    Math.abs(width - availableWidth) <= 1,
    `Type selector width ${width} should fill ${availableWidth}`,
  );
  assert.ok(bottom <= editorBounds.y, 'Place the type above the complex editor');
}

export async function testMixedTreeArrayPositions(page, tag) {
  const item = { type: ['string', 'null'] };
  await testPositions(page, tag, { items: item });
  await testPositions(page, tag, { prefixItems: [item], items: item });
}

async function testPositions(page, tag, arrayItems) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: ['array', 'null'],
      ...arrayItems,
    },
    uischema: { type: 'Control', scope: '#', label: 'Values' },
    data: ['First', 'Second'],
  });
  try {
    const { tree, detail } = await showPrimitiveTreeRows(form);
    const expected = ['First', 'Second'];
    for (const index of expected.keys()) {
      const row = tree.getByText(`Item ${index}`, { exact: true });
      await row.click();
      const selector = detail.getByRole('combobox', { name: 'Value type', exact: true });
      await selector.focus();
      const typePicker = detail.locator('[data-mixed-type-select]');
      assert.equal(await typePicker.getByRole('button', { name: /clear/i }).count(), 0);
      const previous = expected[index];
      expected[index] = null;
      await selectOneOf(page, selector, 'null');
      await assertArraySlots(form, expected);
      await row.waitFor();
      await detail
        .locator('[aria-current="page"]')
        .filter({ hasText: `Item ${index}` })
        .waitFor();
      await selectOneOf(page, selector, 'string');
      expected[index] = '';
      await assertArraySlots(form, expected);
      const editor = detail.getByRole('textbox');
      await editor.fill(previous);
      await editor.press('Tab');
      expected[index] = previous;
      await assertArraySlots(form, expected);
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function assertArraySlots(form, expected) {
  assert.deepEqual(
    await form.evaluate((el) => ({
      values: el.latestData,
      keys: Object.keys(el.latestData),
    })),
    { values: expected, keys: expected.map((_, index) => String(index)) },
  );
}

async function showPrimitiveTreeRows(form) {
  const tree = form.getByRole('region', { name: 'Value structure', exact: true });
  const detail = form.getByRole('region', { name: 'Selected value', exact: true });
  await tree.getByRole('button', { name: 'Show primitive values', exact: true }).press('Space');
  return { tree, detail };
}

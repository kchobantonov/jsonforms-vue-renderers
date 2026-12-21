import { assertCollectionPageSize, changeCollectionPageSize } from './collection-pager.mjs';
import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';
import { mixedTreeRows } from './mixed-tree.mjs';

export async function testAdditionalProperties(page, tag) {
  const vector = behavior.find(({ id }) => id === 'port-literal-key');
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        labels: {
          type: 'object',
          properties: { legacy: { type: 'object', properties: { key: { type: 'string' } } } },
          additionalProperties: { type: 'string', title: 'Custom labels' },
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/labels',
      options: {
        allowEmptyPropertyNames: true,
        additionalProperties: { pagination: { pageSize: 2 } },
      },
    },
    config: {
      jsonformsExtended: {
        confirmation: { renderers: { additionalProperties: { delete: 'always' } } },
      },
    },
    data: { labels: vector.input.data },
  });
  await form.getByText('Custom labels', { exact: true }).waitFor({ timeout: 5000 });
  if (tag.endsWith('-shadcn')) {
    const group = form.locator('.jsonforms-shadcn-additional-properties[data-slot="field-group"]');
    await group.waitFor();
    assert.equal(
      await group.evaluate((element) => getComputedStyle(element).flexDirection),
      'column',
    );
  }
  const rows = form.locator('[class$="-additional-properties-item-row"]');
  const first = rows.first();
  await first.getByRole('textbox').fill('D');
  await first.getByRole('textbox').press('Tab');
  await waitForLabels(page, tag, vector.expected.data);
  const emptyRow = rows.nth(1);
  const empty = emptyRow.getByRole('textbox');
  await assertEmptyPropertyActions(emptyRow, tag);
  await empty.fill('Empty key value');
  await empty.press('Tab');
  const expected = { ...vector.expected.data, '': 'Empty key value' };
  await waitForLabels(page, tag, expected);

  const name = 'items[0]';
  await form.getByRole('textbox', { name: 'Property name', exact: true }).fill(name);
  await form.getByRole('button', { name: 'Add property', exact: true }).click();
  const added = rows.getByRole('textbox', { name, exact: true });
  await added.fill('New value');
  await added.press('Tab');
  await waitForLabels(page, tag, { ...expected, [name]: 'New value' });
  await added.focus();
  await rows
    .filter({ has: page.getByRole('textbox', { name, exact: true }) })
    .getByRole('button', { name: 'Clear value', exact: true })
    .click();
  await waitForLabels(page, tag, { ...expected, [name]: '' });
  await added.and(page.locator(':focus')).waitFor();
  await form.getByRole('button', { name: 'Previous page' }).click();

  if (tag.endsWith('-shadcn')) await form.evaluate((element) => (element.rtl = true));
  await first.getByRole('button', { name: 'Rename property' }).click();
  const rename = page.getByRole('dialog', { name: 'Rename property' });
  if (tag.endsWith('-shadcn')) await assertCenteredRtlDialog(rename);
  const nextName = '  changed[1]  ';
  await rename.getByRole('textbox', { name: 'Property name' }).fill(nextName);
  await rename.getByRole('button', { name: 'Rename', exact: true }).click();
  const { 'legacy.key': renamed, ...rest } = expected;
  const afterRename = { ...rest, [nextName]: renamed, [name]: '' };
  await waitForLabels(page, tag, afterRename);
  await waitForRowFocus(page, first);

  const remove = first.getByRole('button', { name: 'Remove property' });
  const deletion = page.getByRole('dialog', { name: 'Delete property?' });
  await remove.click();
  await deletion.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.deepEqual(await form.evaluate((element) => element.latestData.labels), afterRename);
  await remove.click();
  await deletion.getByRole('button', { name: 'Confirm', exact: true }).click();
  await waitForLabels(page, tag, { ...rest, [name]: '' });
  await form.evaluate((element) => element.remove());
}

export async function assertCenteredRtlDialog(dialog) {
  const { direction, left, width, viewport } = await dialog.evaluate((element) => {
    const { left, width } = element.getBoundingClientRect();
    return {
      direction: getComputedStyle(element).direction,
      left,
      width,
      viewport: element.ownerDocument.documentElement.clientWidth,
    };
  });
  assert.equal(direction, 'rtl');
  assert.ok(
    Math.abs(left + width / 2 - viewport / 2) <= 2,
    `RTL dialog should be centered, received left ${left} and width ${width}`,
  );
}

export async function assertEmptyPropertyActions(row, tag, removeName = 'Remove property') {
  const value = row.getByRole('textbox');
  await value.waitFor();
  assert.equal(await row.getByText('""', { exact: true }).count(), 0);
  if (tag.endsWith('-vuetify')) {
    const field = await row.locator('.v-field').boundingBox();
    const rename = await row.getByRole('button', { name: 'Rename property' }).boundingBox();
    const remove = await row.getByRole('button', { name: removeName }).boundingBox();
    assert.ok(Math.abs(rename.x - remove.x) <= 1, 'Property actions share one column');
    assert.ok(rename.y + rename.height <= remove.y + 1, 'Rename precedes remove vertically');
    assert.ok(field.x + field.width <= rename.x + 1, 'Property actions are outside the field');
    assert.ok(remove.y + remove.height <= field.y + Math.max(field.height, 48) + 1);
    const sibling = row.locator(
      'xpath=preceding-sibling::div[contains(@class, "-additional-properties-item-row")][1]',
    );
    if (await sibling.count()) {
      const siblingField = await sibling.locator('.v-field').boundingBox();
      assert.ok(Math.abs(field.width - siblingField.width) <= 1, 'Empty and named fields align');
    }
    return;
  }
  const valueBounds = await value.boundingBox();
  for (const name of ['Rename property', removeName]) {
    const actionBounds = await row.getByRole('button', { name, exact: true }).boundingBox();
    assert.ok(
      actionBounds.y + actionBounds.height <= valueBounds.y + 1,
      `${tag} ${name} above empty key value`,
    );
  }
}

export async function testAdditionalPropertyTypeRename(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      patternProperties: {
        '^text_': { type: 'string' },
        '^count_': { type: 'integer', minimum: 0 },
      },
      additionalProperties: false,
    },
    uischema: { type: 'Control', scope: '#' },
    data: { text_quantity: 'five' },
  });
  const row = form.locator('[class$="-additional-properties-item-row"]');
  try {
    await row.getByRole('textbox', { name: 'text_quantity', exact: true }).waitFor();
    await row.getByRole('button', { name: 'Rename property', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Rename property' });
    await dialog.getByRole('textbox', { name: 'Property name' }).fill('count_quantity');
    await dialog.getByRole('button', { name: 'Rename', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });

    const numeric = row.getByLabel('count_quantity', { exact: true });
    await numeric.waitFor();
    assert.equal(await numeric.getAttribute('aria-invalid'), 'true');
    assert.deepEqual(await form.evaluate((element) => element.latestData), {
      count_quantity: 'five',
    });
    const hint = row.getByRole('button', { name: 'Stored value', exact: true });
    await hint.hover();
    await page
      .locator('[role="tooltip"], [data-slot="tooltip-content"]')
      .filter({ hasText: /^"five"$/, visible: true })
      .first()
      .waitFor();
    await numeric.fill('5');
    await numeric.press('Tab');
    await hint.waitFor({ state: 'detached' });
    assert.deepEqual(await form.evaluate((element) => element.latestData), { count_quantity: 5 });
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testUnicodePropertyPatterns(page, tag) {
  const schema = {
    type: 'object',
    patternProperties: { '^\\p{Letter}+$': { type: 'integer', minimum: 0 } },
    additionalProperties: false,
  };
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema: { type: 'Control', scope: '#' },
    data: { 東京: 2 },
  });
  const read = () => form.evaluate((el) => ({ data: el.latestData, errors: el.latestErrors }));
  try {
    const draft = form.getByRole('textbox', { name: 'Property name', exact: true });
    const add = form.getByRole('button', { name: 'Add property', exact: true });
    await draft.fill('123');
    assert.equal(await add.isDisabled(), true);
    await draft.fill('Łódź');
    assert.equal(await add.isEnabled(), true);
    await add.click();
    const field = form.getByLabel('Łódź', { exact: true });
    assert.equal(await field.inputValue(), '0');
    await field.fill('3');
    await field.press('Tab');
    const row = form
      .locator('[class$="-additional-properties-item-row"]')
      .filter({ has: page.getByLabel('Łódź', { exact: true }) });
    await row.getByRole('button', { name: 'Rename property', exact: true }).click();
    const dialog = form.getByRole('dialog', { name: 'Rename property' });
    await dialog.getByRole('textbox', { name: 'Property name' }).fill('Ελλάδα');
    await dialog.getByRole('button', { name: 'Rename', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    assert.deepEqual(await read(), { data: { 東京: 2, Ελλάδα: 3 }, errors: [] });
  } finally {
    await form.evaluate((el) => el.remove());
  }
  await testMixedUnicodePattern(page, tag, schema);
}

async function testMixedUnicodePattern(page, tag, schema) {
  const form = await mountTemplateForm(page, tag, {
    schema: { ...schema, type: ['object', 'null'] },
    uischema: { type: 'Control', scope: '#' },
    data: { 東京: 2 },
  });
  const family = tag.split('-').at(-1);
  const tree = form.locator(`.jsonforms-${family}-mixed-tree-pane`);
  const { descendants } = mixedTreeRows(tree, family);
  try {
    await tree.getByRole('button', { name: 'Show primitive values', exact: true }).click();
    await descendants
      .filter({ has: page.getByText('東京', { exact: true }) })
      .getByRole('button', { name: 'Rename', exact: true })
      .click();
    const rename = tree.getByRole('textbox', { name: 'Rename', exact: true });
    await rename.fill('Ελλάδα');
    await rename.press('Enter');
    await rename.waitFor({ state: 'hidden' });
    assert.deepEqual(
      await form.evaluate((el) => ({ data: el.latestData, errors: el.latestErrors })),
      { data: { Ελλάδα: 2 }, errors: [] },
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function waitForLabels(page, tag, expected) {
  await page.waitForFunction(
    ({ tag, expected }) => {
      const actual = [...document.querySelectorAll(tag)].at(-1)?.latestData?.labels;
      if (!actual) return false;
      const sorted = (value) => JSON.stringify(Object.entries(value).sort());
      return sorted(actual) === sorted(expected);
    },
    { tag, expected },
  );
}

export async function testPropertyPatterns(page, tag, mixed = false) {
  const vector = behavior.find(({ id }) => id === 'port-pattern-intersection');
  const form = await mountTemplateForm(page, tag, {
    schema: mixed ? { ...vector.input.schema, type: ['object', 'null'] } : vector.input.schema,
    data: vector.input.data,
    uischema: { type: 'Control', scope: '#' },
  });
  if (mixed)
    await form.locator('[class$="-mixed-tree-pane"]').getByText('x', { exact: true }).click();
  const row = mixed
    ? form.locator('[class$="-mixed-detail-pane"]')
    : form.locator('[class$="-additional-properties-item-row"]').first();
  const [left, right] = vector.expected.editableFieldsAtX;
  const first = row.getByRole('textbox', { name: /^left$/i });
  const second = row.getByLabel(/^right$/i);
  await first.fill('updated');
  await first.press('Tab');
  const tabs = row.getByRole('tab');
  if ((await tabs.count()) > 1 && !(await second.isVisible())) await tabs.nth(1).click();
  await second.fill('3');
  await second.press('Tab');
  await page.waitForFunction(
    ({ tag, left, right }) => {
      const value = [...document.querySelectorAll(tag)].at(-1)?.latestData?.x;
      return value?.[left] === 'updated' && value?.[right] === 3;
    },
    { tag, left, right },
  );
  await form.evaluate((element) => element.remove());
}

export async function testDeclaredPropertyPatterns(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { price_total: { type: 'number', title: 'Total price' } },
      patternProperties: {
        '^price_': { minimum: 0 },
        _total$: { maximum: 1000 },
      },
      additionalProperties: false,
    },
    uischema: { type: 'Control', scope: '#' },
    data: { price_total: 1001 },
  });
  const input = form.getByLabel('Total price', { exact: true });
  await input.waitFor();
  const error = form.getByText(/1000/);
  await error.waitFor();
  const result = await form.evaluate((element) => element.latestErrors);
  assert.ok(
    result.some(
      ({ keyword, instancePath }) => keyword === 'maximum' && instancePath === '/price_total',
    ),
  );
  assert.equal(await form.locator('[class$="-additional-properties-item-row"]').count(), 0);
  await input.fill('500');
  await input.press('Tab');
  await error.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((element) => element.latestData), {
    price_total: 500,
  });
  await form.evaluate((element) => element.remove());
}

export async function testAdditionalPropertyPagination(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        labels: { type: 'object', additionalProperties: { type: 'integer', maximum: 10 } },
      },
    },
    data: { labels: { good: 1, 'bad.key/~': 20, third: 3 } },
    config: {
      restrict: true,
      jsonformsExtended: { additionalProperties: { pagination: false } },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/labels',
      options: {
        additionalProperties: { pagination: { pageSize: 1, pageSizeOptions: [1, 2, 5] } },
      },
    },
  });
  const row = form.locator('[class$="-additional-properties-item-row"]');
  const first = row.getByLabel('good', { exact: true });
  const size = form.getByRole('combobox', { name: 'Items per page' });
  const errorsOnTwo = form.getByRole('button', { name: 'Page 2: 1 error' });
  await errorsOnTwo.waitFor();

  await form.evaluate((element) => {
    element.validationMode = 'ValidateAndHide';
  });
  await errorsOnTwo.waitFor({ state: 'hidden' });
  await form.evaluate((element) => {
    element.validationMode = 'ValidateAndShow';
  });
  await errorsOnTwo.waitFor();

  await first.fill('11');
  const invalid = form.getByText('Enter a value no greater than 10.', { exact: true });
  await invalid.waitFor();
  await changeCollectionPageSize(page, size, 2);
  const pager = form.locator('.jsonforms-property-pager');
  await assertCollectionPageSize(size, 1);
  await errorsOnTwo.click();
  assert.equal(await first.inputValue(), '11');
  assert.match(await pager.textContent(), /Page 1 of 3/);
  await first.fill('2');
  await waitForLabels(page, tag, { good: 2, 'bad.key/~': 20, third: 3 });

  await errorsOnTwo.press('Enter');
  const problem = row.getByLabel('bad.key/~', { exact: true });
  await problem.waitFor();
  await waitForRowFocus(page, row);
  assert.match(await pager.textContent(), /Page 2 of 3/);
  assert.equal(await errorsOnTwo.count(), 0);

  // Expanding the page keeps the first visible property's page and preserves all data.
  await changeCollectionPageSize(page, size, 2);
  await row.getByLabel('good', { exact: true }).waitFor();
  await assertCollectionPageSize(size, 2);
  await row.getByLabel('bad.key/~', { exact: true }).fill('6');
  await row.getByLabel('bad.key/~', { exact: true }).press('Tab');
  await waitForLabels(page, tag, { good: 2, 'bad.key/~': 6, third: 3 });

  await form.getByRole('button', { name: 'Next page' }).click();
  await row.getByRole('button', { name: 'Rename property' }).click();
  const rename = page.getByRole('dialog', { name: 'Rename property' });
  const name = rename.getByRole('textbox', { name: 'Property name' });
  const confirm = rename.getByRole('button', { name: 'Rename', exact: true });
  await name.fill('good');
  await rename.getByText('This property name is already defined.', { exact: true }).waitFor();
  assert.equal(await confirm.isDisabled(), true);
  await name.fill('1');
  await confirm.click();
  await waitForLabels(page, tag, { 1: 3, good: 2, 'bad.key/~': 6 });
  const renamedRow = row.filter({ has: page.getByLabel('1', { exact: true }) });
  await waitForRowFocus(page, renamedRow);
  assert.match(await pager.textContent(), /Page 1 of 2/);

  await form.evaluate((element) => {
    element.uischema = { ...element.uischema, options: {} };
  });
  await pager.waitFor({ state: 'hidden' });
  await row.getByLabel('bad.key/~', { exact: true }).waitFor();
  assert.equal(await row.count(), 3);
  await form.evaluate((element) => element.remove());
}

async function waitForRowFocus(page, row) {
  await page.waitForFunction(
    (element) => element.getRootNode().activeElement === element,
    await row.elementHandle(),
  );
}

export async function testRejectedAdditionalProperties(page, tag) {
  const closedObject = {
    type: 'object',
    patternProperties: { '^fixed/': { type: 'string' } },
    additionalProperties: false,
  };
  const data = {
    'profile/primary': { 'legacy.key': 'Preserve me' },
    sibling: { 'raw/name': 'Keep me' },
  };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { 'profile/primary': closedObject, sibling: closedObject },
    },
    config: {
      jsonformsExtended: {
        confirmation: { renderers: { additionalProperties: { delete: 'always' } } },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/profile~1primary', i18n: 'primary' },
        { type: 'Control', scope: '#/properties/sibling', i18n: 'sibling' },
      ],
    },
    data,
    translations: {
      en: {
        'primary.error.custom': 'Use an approved profile key.',
        'sibling.error.custom': 'Use an approved sibling key.',
      },
      bg: {
        'additionalProperties.rejected': '{property} — {message}',
        'primary.error.custom': 'Използвайте разрешен ключ.',
      },
    },
  });
  const messages = form.locator('[data-rejected-properties]');
  const primary = messages.and(form.getByRole('img', { name: /legacy\.key/ }));
  const sibling = messages.and(form.getByRole('img', { name: /raw\/name/ }));
  await assertRejectedPropertyTooltip(
    page,
    tag,
    primary,
    '"legacy.key": Use an approved profile key.',
  );
  await assertRejectedPropertyTooltip(
    page,
    tag,
    sibling,
    '"raw/name": Use an approved sibling key.',
  );
  await form.evaluate((el) => {
    el.locale = 'bg';
  });
  await assertRejectedPropertyTooltip(
    page,
    tag,
    primary,
    '"legacy.key" — Използвайте разрешен ключ.',
  );
  await form.evaluate((el) => {
    el.locale = 'en';
    el.validationMode = 'ValidateAndHide';
  });
  await primary.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.latestData), data);
  await form.evaluate((el) => {
    el.validationMode = 'ValidateAndShow';
  });
  await primary.waitFor();
  const rows = form.locator('[class$="-additional-properties-item-row"]');
  await rows.first().getByRole('button', { name: 'Rename property' }).click();
  const rename = page.getByRole('dialog', { name: 'Rename property' });
  await rename.getByRole('textbox', { name: 'Property name' }).fill('fixed/name');
  await rename.getByRole('button', { name: 'Rename', exact: true }).click();
  await primary.waitFor({ state: 'hidden' });
  await sibling.waitFor();
  assert.deepEqual(await form.evaluate((el) => el.latestData), {
    'profile/primary': { 'fixed/name': 'Preserve me' },
    sibling: { 'raw/name': 'Keep me' },
  });
  await rows.last().getByRole('button', { name: 'Remove property' }).click();
  await page
    .getByRole('dialog', { name: 'Delete property?' })
    .getByRole('button', { name: 'Confirm', exact: true })
    .click();
  await sibling.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.latestData), {
    'profile/primary': { 'fixed/name': 'Preserve me' },
    sibling: {},
  });
  await form.evaluate((el) => el.remove());
}

export async function assertRejectedPropertyTooltip(page, tag, marker, message) {
  await marker.waitFor();
  assert.ok((await marker.getAttribute('aria-label')).includes(message));
  await marker.hover();
  const tooltip = tag.endsWith('shadcn')
    ? page.locator('[data-slot="tooltip-content"]')
    : page.getByRole('tooltip');
  await tooltip.filter({ hasText: message }).and(page.locator(':visible')).first().waitFor();
}

export async function testAdditionalPropertyNameValidation(page, tag) {
  const original = { sensors: { 'sensor-x': 42 } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      definitions: {
        sensorKey: { type: 'string', allOf: [{ pattern: '^sensor-' }, { minLength: 9 }] },
      },
      properties: {
        sensors: {
          type: 'object',
          propertyNames: { $ref: '#/definitions/sensorKey' },
          additionalProperties: { type: 'integer' },
        },
      },
    },
    uischema: { type: 'Control', scope: '#/properties/sensors' },
    translations: {
      en: {
        'error.minLength': 'Use at least {limit} characters for the key.',
        'error.pattern': 'Prefix the key with sensor-.',
      },
      bg: { 'error.minLength': 'Въведете поне {limit} знака за ключа.' },
    },
    data: original,
  });
  const row = form.locator('[class$="-additional-properties-item-row"]');
  const marker = row.locator('[data-property-name-error]');
  const value = row.getByLabel('sensor-x', { exact: true });
  await marker.waitFor();
  assert.equal(
    await marker.getAttribute('aria-label'),
    '"sensor-x": Use at least 9 characters for the key.',
  );
  assert.notEqual(await value.getAttribute('aria-invalid'), 'true');
  assert.equal(await form.locator('[data-object-validation]').count(), 0);
  await row.focus();
  await row.press('Tab');
  assert.ok(await marker.evaluate((el) => el.getRootNode().activeElement === el));
  const tooltip = tag.endsWith('shadcn')
    ? page.locator('[data-slot="tooltip-content"]')
    : page.getByRole('tooltip');
  await tooltip
    .filter({ hasText: 'Use at least 9 characters for the key.' })
    .and(page.locator(':visible'))
    .first()
    .waitFor({ timeout: 5000 });

  await row.getByRole('button', { name: 'Rename property' }).click();
  const dialog = page.getByRole('dialog', { name: 'Rename property' });
  const name = dialog.getByRole('textbox', { name: 'Property name' });
  const confirm = dialog.getByRole('button', { name: 'Rename', exact: true });
  await dialog.getByText('Use at least 9 characters for the key.', { exact: true }).waitFor();
  assert.equal(await confirm.isDisabled(), true);
  await name.fill('invalid-long-key');
  await dialog.getByText('Prefix the key with sensor-.', { exact: true }).waitFor();
  assert.equal(await confirm.isDisabled(), true);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.latestData), original);

  await form.evaluate((el) => {
    el.locale = 'bg';
  });
  await row
    .getByRole('img', { name: '"sensor-x": Въведете поне 9 знака за ключа.', exact: true })
    .waitFor();
  await row.getByRole('button', { name: 'Rename property' }).click();
  await name.fill('sensor-good');
  await confirm.click();
  await marker.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.latestData), { sensors: { 'sensor-good': 42 } });
  await form.evaluate((el) => el.remove());
}

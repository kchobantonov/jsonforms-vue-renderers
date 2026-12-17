import { selectTableRow, tableRowDelete } from './table-row-removal.mjs';
import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const fillPrefix = behavior.find(({ id }) => id === 'tuple-fill-prefix');
const tupleIconButtons = {
  'jsonforms-vue-antdv': 'button.ant-btn',
  'jsonforms-vue-shadcn': 'button[data-slot="button"]',
  'jsonforms-vue-vuetify': 'button.v-btn--icon',
};

async function expectTupleIconButton(button, tag, label) {
  assert.equal(await button.getAttribute('aria-label'), label);
  assert.equal(
    await button.evaluate((el, selector) => el.matches(selector), tupleIconButtons[tag]),
    true,
  );
  await button.locator('svg, .v-icon').waitFor();
}

function tupleTooltip(root, tag, label) {
  if (tag.endsWith('vuetify')) {
    return root
      .getByRole('tooltip')
      .and(root.locator('.v-overlay--active'))
      .filter({ hasText: label });
  }
  const tooltip = tag.endsWith('shadcn')
    ? root.locator('[data-slot="tooltip-content"]')
    : root.getByRole('tooltip');
  return tooltip.filter({ hasText: label });
}

export async function testTupleExample(page, url, tag, webcomponent) {
  await page.setViewportSize({ width: 420, height: 880 });
  const vuetify = tag.endsWith('vuetify');
  if (vuetify) {
    await page.addInitScript(() => localStorage.setItem('vuetify-example-theme', 'shrine'));
  }
  await page.goto(
    `${url}#/examples/spec-tuple-control?drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page.getByText('Missing and trailing values', { exact: true }).click();
  const inspection = page.getByRole('group', { name: 'Inspection record' });
  const add = inspection.getByRole('button', { name: 'Add item', exact: true });
  if (vuetify) {
    await page.setViewportSize({ width: 1200, height: 880 });
    const order = page.getByRole('group', { name: 'Order line', exact: true });
    const fields = order.locator('.v-field');
    const expectAlignedFields = async () => {
      const bounds = await fields.evaluateAll((elements) =>
        elements.map((element) => {
          const { top, bottom } = element.getBoundingClientRect();
          return { top, bottom };
        }),
      );
      assert.equal(bounds.length, 2);
      assert.deepEqual(bounds[0], bounds[1]);
    };
    await expectAlignedFields();
    await order.getByRole('textbox', { name: 'Product code', exact: true }).fill('SKU-2');
    await expectAlignedFields();
    await order.getByRole('button', { name: 'Increase value', exact: true }).click();
    const quantity = order.getByRole('textbox', { name: 'Quantity', exact: true });
    assert.equal(await quantity.inputValue(), '1');
    await expectAlignedFields();
    await testTupleActionTooltips(page, inspection, add, tag);
    await page.setViewportSize({ width: 420, height: 880 });
  }
  await expectTupleIconButton(add, tag, 'Add item');
  await add.hover();
  await tupleTooltip(page, tag, 'Add item').waitFor();
  await add.press('Enter');
  const remove = inspection.getByRole('button', { name: 'Delete Item 4', exact: true });
  await remove.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

async function testTupleActionTooltips(page, inspection, add, tag) {
  // Reproduce the clipping boundary of an embedded tuple in a scrolling container.
  await inspection.evaluate((fieldset) => {
    fieldset.style.position = 'relative';
    fieldset.style.overflow = 'hidden';
  });
  try {
    for (const [button, label] of [
      [add, 'Add item'],
      [inspection.getByRole('button', { name: 'Delete Item 3', exact: true }), 'Delete Item 3'],
    ]) {
      await button.hover();
      const content = tupleTooltip(page, tag, label).locator('.v-overlay__content');
      const ratio = await content.evaluate(
        (element) =>
          new Promise((resolve) => {
            const observer = new IntersectionObserver(([entry]) => {
              observer.disconnect();
              resolve(entry.intersectionRatio);
            });
            observer.observe(element);
          }),
      );
      assert.ok(ratio >= 0.99, `Expected the full ${label} tooltip to be visible, got ${ratio}`);
    }
  } finally {
    await inspection.evaluate((fieldset) => {
      fieldset.style.removeProperty('overflow');
      fieldset.style.removeProperty('position');
    });
  }
}

export async function testTupleControls(page, tag) {
  await page.evaluate(
    ({ tag, prefix }) => {
      const form = document.createElement(tag);
      form.schema = {
        type: 'object',
        properties: {
          coordinates: {
            ...prefix.schema,
            title: 'Coordinates',
            items: [
              { ...prefix.schema.items[0], title: 'Code' },
              { ...prefix.schema.items[1], title: 'Quantity', minimum: 1 },
            ],
            minItems: 2,
            additionalItems: false,
          },
          dimensions: {
            type: 'array',
            title: 'Dimensions',
            items: { type: 'number' },
            minItems: 2,
            maxItems: 2,
          },
          plain: {
            type: 'array',
            title: 'Ordinary dimensions',
            items: { type: 'number' },
            minItems: 2,
            maxItems: 2,
          },
          inspection: {
            type: 'array',
            title: 'Inspection',
            items: [{ type: 'string', title: 'Inspector' }],
            additionalItems: { type: 'string' },
            minItems: 1,
            maxItems: 4,
          },
        },
      };
      form.uischema = {
        type: 'VerticalLayout',
        elements: [
          { type: 'Control', scope: '#/properties/coordinates' },
          {
            type: 'Control',
            scope: '#/properties/dimensions',
            options: {
              variant: 'tuple',
              detail: {
                type: 'HorizontalLayout',
                elements: [
                  { type: 'Control', scope: '#/items/1' },
                  { type: 'Control', scope: '#/items/0' },
                ],
              },
            },
          },
          { type: 'Control', scope: '#/properties/plain' },
          {
            type: 'Control',
            scope: '#/properties/inspection',
            options: { vertical: true, additionalItems: { pagination: { pageSize: 1 } } },
          },
        ],
      };
      form.config = {
        jsonformsExtended: {
          confirmation: { renderers: { additionalItems: { delete: 'always' } } },
        },
      };
      form.data = {
        coordinates: prefix.data,
        dimensions: [],
        plain: [1, 2],
        inspection: ['Jules', 'First'],
      };
      form.tupleChanges = 0;
      form.addEventListener('change', ({ detail }) => {
        const event = Array.isArray(detail) ? detail[0] : detail;
        form.latestData = event.data;
        form.tupleChanges++;
      });
      document.body.append(form);
    },
    { tag, prefix: fillPrefix.input },
  );

  const form = page.locator(tag).last();
  const coordinates = form.getByRole('group', { name: 'Coordinates', exact: true });
  const quantity = coordinates.getByLabel('Quantity', { exact: true });
  const code = coordinates.getByLabel('Code', { exact: true });
  await code.waitFor();
  await waitForTuple(page, tag, 'coordinates', fillPrefix.input.data);
  const before = await form.evaluate((el) => el.tupleChanges);
  const position = coordinates.locator('input').nth(fillPrefix.input.edit.index);
  await position.fill(String(fillPrefix.input.edit.value));
  await quantity.press('Tab');
  await waitForTuple(page, tag, 'coordinates', fillPrefix.expected.data);
  assert.equal(await form.evaluate((el) => el.tupleChanges), before + fillPrefix.expected.changes);
  await code.fill('Box');
  await code.press('Tab');
  await waitForTuple(page, tag, 'coordinates', ['Box', fillPrefix.input.edit.value]);
  await code.fill('');
  await code.press('Tab');
  await waitForTuple(page, tag, 'coordinates', fillPrefix.expected.data);

  await quantity.fill('');
  await quantity.press('Tab');
  await coordinates.getByText('Enter a value for this position.', { exact: true }).waitFor();
  assert.deepEqual(
    await form.evaluate((el) => el.latestData.coordinates),
    fillPrefix.expected.data,
  );
  await quantity.fill('9');
  await waitForTuple(page, tag, 'coordinates', ['', 9]);

  const dimensions = form.getByRole('group', { name: 'Dimensions', exact: true });
  await dimensions.getByLabel('Item 2', { exact: true }).fill('4');
  await waitForTuple(page, tag, 'dimensions', [0, 4]);
  assert.equal(await form.locator('fieldset.jsonforms-tuple').count(), 3);

  const inspection = form.getByRole('group', { name: 'Inspection', exact: true });
  const add = inspection.getByRole('button', { name: 'Add item' });
  await expectTupleIconButton(add, tag, 'Add item');
  await add.hover();
  await tupleTooltip(page, tag, 'Add item').waitFor();
  await add.press('Enter');
  await waitForTuple(page, tag, 'inspection', ['Jules', 'First', '']);
  const newItem = inspection.getByLabel('Item 3', { exact: true });
  await newItem.fill('Second');
  await newItem.press('Tab');
  await waitForTuple(page, tag, 'inspection', ['Jules', 'First', 'Second']);
  const remove = inspection.getByRole('button', { name: 'Delete Item 3' });
  await expectTupleIconButton(remove, tag, 'Delete Item 3');
  await newItem.hover();
  await remove.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await remove.and(page.locator(':focus')).waitFor();
  await tupleTooltip(page, tag, 'Delete Item 3').waitFor();
  const actionColor = (action) => action.evaluate((el) => getComputedStyle(el).color);
  assert.notEqual(await actionColor(add), await actionColor(remove));
  const dialog = page.getByRole('dialog', { name: 'Delete item?' });
  await remove.press('Enter');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await remove.and(page.locator(':focus')).waitFor();
  await waitForTuple(page, tag, 'inspection', ['Jules', 'First', 'Second']);

  await remove.press('Enter');
  assert.notEqual(await dialog.evaluate((element) => element.tagName), 'DIALOG');
  await dialog.getByText('Delete the selected item?', { exact: true }).waitFor();
  await form.evaluate((el) => {
    el.data = { ...el.latestData, inspection: ['Jules', 'First', 'Replacement'] };
  });
  await dialog.waitFor({ state: 'hidden' });
  await waitForTuple(page, tag, 'inspection', ['Jules', 'First', 'Replacement']);
  await remove.press('Enter');
  await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
  await waitForTuple(page, tag, 'inspection', ['Jules', 'First']);
  await inspection.getByLabel('Item 2', { exact: true }).waitFor();

  // Existing extra values in a closed tuple are left in place for corrective removal.
  await form.evaluate((el) => {
    el.data = { ...el.latestData, coordinates: ['', 9, true] };
  });
  await waitForTuple(page, tag, 'coordinates', ['', 9, true]);
  await coordinates
    .locator(':scope > .jsonforms-tuple-error')
    .filter({ hasText: /more than 2 items/ })
    .waitFor();
  assert.equal(await coordinates.getByRole('button', { name: 'Add item' }).count(), 0);
  await coordinates.getByRole('button', { name: 'Delete Item 3' }).click();
  await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
  await waitForTuple(page, tag, 'coordinates', ['', 9]);
  await form.evaluate((el) => el.remove());
  await testTupleTemporalInitialization(page, tag);
  await testNestedTupleDelete(page, tag);
}

export async function testContainsRemoval(page, tag, collection = 'table') {
  const matches = { type: 'string', const: 'match' };
  const row = {
    type: 'object',
    properties: {
      value: { type: 'string' },
      ...(collection === 'expandable'
        ? { detail: { type: 'object', properties: { note: { type: 'string' } } } }
        : {}),
    },
  };
  const initial = {
    tuple: ['fixed', 'match', 'keep'],
    table: [{ value: 'match' }, { value: 'keep' }],
  };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      $defs: {
        tupleShape: { type: 'array', prefixItems: [{ type: 'string' }], items: { type: 'string' } },
        tableShape: { type: 'array', items: row },
        tableMinimum: {
          contains: { type: 'object', required: ['value'], properties: { value: matches } },
          minItems: 1,
          maxItems: 2,
        },
      },
      properties: {
        tuple: {
          $ref: '#/$defs/tupleShape',
          title: 'Tuple minimum',
          contains: matches,
          minItems: 2,
          maxItems: 3,
        },
        table: {
          $ref: '#/$defs/tableShape',
          title: 'Table minimum',
          allOf: [{ $ref: '#/$defs/tableMinimum' }],
        },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/tuple', label: 'Tuple minimum' },
        {
          type: collection === 'list' ? 'ListWithDetail' : 'Control',
          scope: '#/properties/table',
          options: { table: collection === 'table' },
        },
      ],
    },
    config: { restrict: true, jsonformsExtended: { confirmation: { default: 'never' } } },
    data: initial,
  });
  try {
    const tuple = form.getByRole('group', { name: 'Tuple minimum' });
    const protectedItem = tuple.getByRole('button', { name: 'Delete Item 2' });
    const rowActions = { name: /^(Remove item(?: \d+)?|Delete button)$/i };
    const row = (index) => form.locator(`[data-array-table-row="${index}"]`);
    const removeRow = (index) =>
      collection === 'table'
        ? tableRowDelete(form, row(index), tag)
        : form.locator('[data-array-panel-body]').getByRole('button', rowActions).nth(index);
    if (collection === 'table') await selectTableRow(row(0), tag);
    const protectedRow = removeRow(0);
    const [addTuple, addRow] = await form.getByRole('button', { name: /^Add/ }).all();
    assert.equal(await addTuple.isDisabled(), true);
    assert.equal(await addRow.isDisabled(), true);
    assert.equal(await protectedItem.isDisabled(), true);
    assert.equal(await protectedRow.isDisabled(), true);
    await tuple.getByRole('button', { name: 'Delete Item 3' }).click();
    if (collection === 'table') {
      await selectTableRow(row(0), tag, false);
      await selectTableRow(row(1), tag);
    }
    await removeRow(1).click();
    await (collection === 'table' ? row(1) : removeRow(1)).waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      tuple: ['fixed', 'match'],
      table: [{ value: 'match' }],
    });
    assert.equal(await addTuple.isEnabled(), true);
    assert.equal(await addRow.isEnabled(), true);

    // Remove the matching value externally so only the length minimum protects the row.
    const withoutMatches = { tuple: ['fixed', 'keep'], table: [{ value: 'keep' }] };
    await form.evaluate((el, data) => (el.data = data), withoutMatches);
    await page.waitForFunction(
      (tag) =>
        [...document.querySelectorAll(tag)]
          .at(-1)
          ?.latestErrors.some(({ keyword }) => keyword === 'contains'),
      tag,
    );
    if (collection === 'table') await selectTableRow(row(0), tag);
    assert.equal(await protectedItem.isDisabled(), true);
    assert.equal(await protectedRow.isDisabled(), true);

    await form.evaluate((el) => {
      el.config = { ...el.config, restrict: false };
    });
    await protectedItem.click();
    await protectedRow.click();
    await (collection === 'table' ? row(0) : protectedRow).waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), { tuple: ['fixed'], table: [] });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testNestedTupleDelete(page, tag) {
  const initial = [{ positions: ['Fixed', 'Trailing'] }];
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          positions: {
            type: 'array',
            title: 'Positions',
            items: [{ type: 'string' }],
            additionalItems: { type: 'string' },
          },
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#',
      options: {
        table: true,
        columnDefs: [{ field: 'positions' }],
        cells: {
          positions: {
            summary: { type: 'Label', text: 'Positions' },
            detail: { type: 'Control', scope: '#' },
          },
        },
      },
    },
    data: initial,
    config: { jsonformsExtended: { confirmation: { default: 'always' } } },
  });
  try {
    await form.getByRole('button', { name: 'Edit Positions' }).press('Enter');
    const editor = form.getByRole('dialog', { name: 'Edit Positions' });
    const remove = editor.getByRole('button', { name: 'Delete Item 2' });
    await remove.hover();
    await tupleTooltip(editor, tag, 'Delete Item 2').waitFor();
    await remove.press('Enter');
    const confirm = editor.getByRole('dialog', { name: 'Delete item?' });
    assert.equal(await confirm.evaluate((element) => element.tagName), 'DIALOG');
    const buttonSelector = tupleIconButtons[tag].replace('.v-btn--icon', '.v-btn');
    const cancel = confirm.getByRole('button', { name: 'Cancel', exact: true });
    const accept = confirm.getByRole('button', { name: 'Confirm', exact: true });
    await cancel.and(confirm.locator(buttonSelector)).press('Enter');
    await confirm.waitFor({ state: 'hidden' });
    await remove.and(page.locator(':focus')).waitFor();
    await remove.press('Enter');
    await accept.and(confirm.locator(buttonSelector)).click();
    await remove.waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), initial);
    await editor.getByRole('button', { name: 'Apply', exact: true }).click();
    await editor.waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), [{ positions: ['Fixed'] }]);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testTupleTemporalInitialization(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      items: [
        { type: ['string'], format: 'date', title: 'Start date' },
        { type: 'string', format: 'time', title: 'Start time' },
        { type: 'integer', title: 'People' },
      ],
      additionalItems: { $ref: '#/definitions/timestamp' },
      definitions: { timestamp: { type: ['string'], format: 'date-time' } },
    },
    data: [],
    uischema: { type: 'Control', scope: '#' },
  });
  const data = () => form.evaluate((el) => el.latestData);
  const waitForLength = async (length) => {
    const handle = await form.elementHandle();
    try {
      await page.waitForFunction(
        ([el, length]) => el.latestData?.length === length,
        [handle, length],
      );
    } finally {
      await handle.dispose();
    }
  };
  try {
    await waitForLength(0);
    const start = await page.evaluate(() => Date.now());
    await form.getByLabel('People', { exact: true }).fill('5');
    await waitForLength(3);
    const [date, clock, count] = await data();
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(clock, /^\d{2}:\d{2}:\d{2}$/);
    assert.equal(count, 5);
    await form.getByRole('button', { name: 'Add item', exact: true }).click();
    await waitForLength(4);
    const actual = await data();
    const finish = await page.evaluate(() => Date.now());
    assert.deepEqual(actual.slice(0, 3), [date, clock, count]);
    const initializedAt = Date.parse(actual[3]);
    assert.ok(initializedAt >= start && initializedAt <= finish);

    const replaceTail = (allowed) =>
      form.evaluate((el, allowed) => {
        el.schema = {
          ...el.schema,
          additionalItems: { $ref: '#/definitions/tail' },
          definitions: { tail: allowed },
        };
      }, allowed);
    const add = form.getByRole('button', { name: 'Add item', exact: true });
    await replaceTail(true);
    await add.click();
    await waitForLength(5);
    assert.deepEqual(await data(), [...actual, '']);

    await replaceTail(false);
    await add.waitFor({ state: 'hidden' });
    assert.deepEqual(await data(), [...actual, '']);
    assert.equal(await form.getByRole('button', { name: 'Delete Item 5' }).isEnabled(), true);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function waitForTuple(page, tag, field, expected) {
  await page.waitForFunction(
    ({ tag, field, expected }) =>
      JSON.stringify([...document.querySelectorAll(tag)].at(-1)?.latestData?.[field]) ===
      JSON.stringify(expected),
    { tag, field, expected },
  );
}

export async function testTupleDialect(page, tag) {
  const input = await page.evaluateHandle(() => {
    const modernSchema = Object.freeze({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: {
        booking: {
          type: 'array',
          title: 'Booking',
          prefixItems: [
            { type: 'string', format: 'email', title: 'Email' },
            { type: 'integer', minimum: 1, title: 'Quantity' },
          ],
          items: false,
          minItems: 2,
        },
      },
    });
    return {
      schema: modernSchema,
      modernSchema,
      data: { booking: ['bad email', 2, true] },
      uischema: { type: 'Control', scope: '#/properties/booking' },
      translations: {
        en: {
          'error.items': 'Remove the forbidden extra item.',
          'error.additionalItems': 'This tuple has no trailing items.',
        },
      },
    };
  });
  const form = await mountTemplateForm(page, tag, input).finally(() => input.dispose());
  const email = form.getByLabel('Email', { exact: true });
  const tailError = form.locator('[data-additional-items-errors]');
  await email.waitFor();
  await waitForTupleErrors(page, tag, ['format', 'items']);
  await tailError
    .and(form.getByText('Remove the forbidden extra item.', { exact: true }))
    .waitFor();
  assert.equal(await form.locator('[data-additional-items-summary]').count(), 0);
  assert.equal(await form.evaluate((el) => Object.hasOwn(el.modernSchema, '$id')), false);
  assert.equal(await form.getByRole('button', { name: 'Add item' }).count(), 0);
  await form.getByRole('button', { name: 'Delete Item 3' }).click();
  await tailError.waitFor({ state: 'hidden' });
  await email.fill('test@example.org');
  await email.press('Tab');
  await waitForTuple(page, tag, 'booking', ['test@example.org', 2]);
  await waitForTupleErrors(page, tag, []);

  await form.evaluate((el) => {
    const booking = el.modernSchema.properties.booking;
    el.schema = {
      ...el.modernSchema,
      $schema: 'http://json-schema.org/draft-07/schema#',
      properties: {
        booking: {
          type: 'array',
          title: booking.title,
          items: booking.prefixItems,
          additionalItems: false,
        },
      },
    };
    el.data = { booking: ['test@example.org', 2, true] };
  });
  await waitForTupleErrors(page, tag, ['additionalItems']);
  await tailError
    .and(form.getByText('This tuple has no trailing items.', { exact: true }))
    .waitFor();
  await form.evaluate((el) => {
    el.schema = el.modernSchema;
  });
  await waitForTupleErrors(page, tag, ['items']);

  // Install a custom validator and then clear it on the same mounted element.
  await form.evaluate((el) => {
    el.ajv = {
      opts: { schemaId: '$id' },
      getSchema() {},
      addSchema() {
        el.sharedValidatorWasModified = true;
      },
      removeSchema() {},
      compile(schema) {
        el.compiledDialect = schema.$schema;
        const validate = () => false;
        validate.errors = [
          {
            keyword: 'const',
            instancePath: '/booking/0',
            schemaPath: '#/custom/const',
            params: { allowedValue: 'override' },
            message: 'Custom validator applied',
          },
        ];
        return validate;
      },
    };
  });
  await waitForTupleErrors(page, tag, ['const']);
  await tailError.waitFor({ state: 'hidden' });
  assert.equal(
    await form.evaluate((el) => el.compiledDialect),
    'https://json-schema.org/draft/2020-12/schema',
  );
  assert.equal(await form.evaluate((el) => el.sharedValidatorWasModified), undefined);
  await form.evaluate((el) => {
    el.ajv = undefined;
  });
  await waitForTupleErrors(page, tag, ['items']);
  await form.evaluate((el) => el.remove());
}

export async function testTupleTailValidation(page, tag) {
  const value = ['bad', 'valid', 'off', 'bad'];
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        tuple: {
          type: 'array',
          items: [{ type: 'string', minLength: 5 }],
          additionalItems: { type: 'string', minLength: 5 },
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/tuple',
      options: { additionalItems: { pagination: { pageSize: 1 } } },
    },
    data: { tuple: value },
  });
  const tail = form.getByRole('region', { name: 'Additional items', exact: true });
  const notice = tail.locator('[data-additional-items-summary]');
  await notice.getByText('Some items contain errors.', { exact: true }).waitFor();
  await tail.locator('[data-tuple-index="1"]').waitFor();
  await form.evaluate((el) => {
    el.config = { jsonformsExtended: { showValidationIndicatorCount: true } };
  });
  await notice.getByText('2 errors in items.', { exact: true }).waitFor();
  await notice.getByRole('button', { name: 'Go to first error', exact: true }).press('Enter');
  const invalid = tail.locator('[data-tuple-index="2"]');
  await invalid.and(page.locator(':focus')).waitFor();
  assert.deepEqual(await form.evaluate((el) => el.latestData), { tuple: value });
  await form.evaluate((el) => {
    el.config = {
      jsonformsExtended: { showValidationIndicatorCount: true, hideArraySummaryValidation: true },
    };
  });
  await notice.waitFor({ state: 'hidden' });
  assert.equal(await invalid.isVisible(), true);
  await form.evaluate((el) => el.remove());
}

async function waitForTupleErrors(page, tag, expected) {
  await page.waitForFunction(
    ({ tag, expected }) => {
      const errors = [...document.querySelectorAll(tag)].at(-1)?.latestErrors;
      return (
        errors !== undefined &&
        JSON.stringify(errors.map(({ keyword }) => keyword).sort()) === JSON.stringify(expected)
      );
    },
    { tag, expected },
  );
}

export async function testTuplePositionLayouts(page, tag) {
  for (const modern of [false, true]) {
    await page.evaluate(
      ({ tag, modern }) => {
        const form = document.createElement(tag);
        const positions = [
          { type: 'string', title: 'Code' },
          { type: 'integer', title: 'Hidden count', minimum: 0 },
          { type: 'string', title: 'Status' },
        ];
        form.schema = {
          ...(modern ? { $schema: 'https://json-schema.org/draft/2020-12/schema' } : {}),
          type: 'object',
          properties: {
            entry: {
              type: 'array',
              title: 'Entry',
              ...(modern
                ? { prefixItems: positions, items: false }
                : { items: positions, additionalItems: false }),
            },
          },
        };
        const prefix = modern ? '#/prefixItems/' : '#/items/';
        form.uischema = {
          type: 'Control',
          scope: '#/properties/entry',
          options: {
            detail: {
              type: 'VerticalLayout',
              elements: [
                {
                  type: 'Group',
                  label: 'Authored positions',
                  elements: [
                    { type: 'Control', scope: prefix + '2', label: 'Last position' },
                    {
                      type: 'Control',
                      scope: prefix + '0',
                      label: 'First fallback',
                      i18n: 'tuple.layout.first',
                      rule: {
                        effect: 'DISABLE',
                        condition: { scope: '#', schema: { contains: { const: 'locked' } } },
                      },
                    },
                    { type: 'Control', scope: prefix + '3' },
                  ],
                },
              ],
            },
          },
        };
        form.data = { entry: ['start', -1, 'finish'] };
        form.translations = {
          en: {
            'tuple.layout.first.label': 'First position',
            'error.minimum': 'Enter {limit} or more.',
          },
          bg: {
            'tuple.layout.first.label': 'Първа позиция',
            'error.minimum': 'Въведете {limit} или повече.',
          },
        };
        form.addEventListener('change', ({ detail }) => {
          const event = Array.isArray(detail) ? detail[0] : detail;
          form.latestData = event.data;
        });
        document.body.append(form);
      },
      { tag, modern },
    );

    const form = page.locator(tag).last();
    const tuple = form.getByRole('group', { name: 'Entry', exact: true });
    await tuple.getByText('Authored positions', { exact: true }).waitFor();
    const first = tuple.getByLabel('First position', { exact: true });
    const last = tuple.getByLabel('Last position', { exact: true });
    assert.equal(await first.inputValue(), 'start');
    assert.equal(await last.inputValue(), 'finish');
    assert.equal(
      await last.evaluate(
        (element, other) =>
          !!(element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING),
        await first.elementHandle(),
      ),
      true,
    );
    await form.evaluate((element) => {
      element.locale = 'bg';
    });
    await tuple.getByLabel('Първа позиция', { exact: true }).waitFor();
    await form.evaluate((element) => {
      element.locale = 'en';
    });
    await first.waitFor();
    const invalid = tuple.getByRole('status').filter({ hasText: /invalid position/ });
    assert.match(await invalid.textContent(), modern ? /prefixItems\/3/ : /items\/3/);
    const omitted = tuple.getByRole('list', { name: 'Errors in omitted tuple positions' });
    await omitted.getByText(/Hidden count.*Enter 0 or more\./).waitFor();
    assert.equal(await tuple.getByLabel('Hidden count').count(), 0);

    await form.evaluate((element) => {
      element.locale = 'bg';
    });
    await tuple.getByText(/Hidden count.*Въведете 0 или повече\./).waitFor();
    await form.evaluate((element) => {
      element.locale = 'en';
      element.validationMode = 'ValidateAndHide';
    });
    await omitted.waitFor({ state: 'hidden' });
    await form.evaluate((element) => {
      element.validationMode = 'ValidateAndShow';
    });
    await omitted.getByText(/Hidden count/).waitFor();

    await last.fill('locked');
    await last.press('Tab');
    await waitForTuple(page, tag, 'entry', ['start', -1, 'locked']);
    assert.equal(await first.isDisabled(), true);
    await form.evaluate((element) => element.remove());
  }
}

export async function testTupleComplexDetails(page, tag) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 420, height: 760 });
  try {
    await testTupleDialogSession(page, tag);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

async function testTupleDialogSession(page, tag) {
  const input = await page.evaluateHandle(() => {
    const schema = {
      type: 'object',
      properties: {
        positions: {
          type: 'array',
          title: 'Complex positions',
          items: [
            {
              type: ['object'],
              title: 'Address',
              properties: {
                street: { type: 'string' },
                rooms: { type: 'integer', minimum: 1 },
                notes: {
                  type: 'array',
                  title: 'Notes',
                  items: [
                    { type: 'object', title: 'Note', properties: { code: { type: 'string' } } },
                  ],
                  additionalItems: false,
                },
              },
            },
            { type: ['array'], title: 'Phones', items: { type: 'string' } },
            { type: 'object', title: 'Contact', properties: { name: { type: 'string' } } },
            { type: 'object', title: 'Missing position', properties: { code: { type: 'string' } } },
          ],
          additionalItems: false,
        },
      },
    };
    const uischema = {
      type: 'Control',
      scope: '#/properties/positions',
      options: { showEmptyButton: true, emptyLabel: 'tuple.empty' },
    };
    const translations = {
      en: {
        'tuple.empty': 'Empty position',
        'tuple.emptyAddress': 'Empty address',
        'composite.applyTooltip': 'Apply tuple changes',
        'composite.cancelTooltip': 'Discard tuple changes',
        'composite.emptyTooltip': 'Empty the draft',
      },
    };
    const uischemas = [
      {
        tester: (_schema, _, path) => (path === 'positions.0' ? 3 : -1),
        uischema: {
          type: 'Control',
          scope: '#',
          options: {
            emptyLabel: 'tuple.emptyAddress',
            summary: { type: 'Control', scope: '#/properties/street' },
            detail: {
              type: 'Group',
              label: 'Address details',
              elements: [
                { type: 'Control', scope: '#/properties/street', label: 'Street name' },
                { type: 'Control', scope: '#/properties/rooms', label: 'Rooms' },
                { type: 'Control', scope: '#/properties/notes' },
              ],
            },
          },
        },
      },
      {
        tester: (_schema, _, path) => (path === 'positions.1' ? 3 : -1),
        uischema: {
          type: 'Control',
          scope: '#',
          options: {
            summary: { type: 'Control', scope: '#' },
            detail: { type: 'Control', scope: '#' },
          },
        },
      },
      {
        tester: (_schema, _, path) => (path === 'positions.2' ? 3 : -1),
        uischema: {
          type: 'Control',
          scope: '#',
          options: { summary: { type: 'Control', scope: '#/properties/name' } },
        },
      },
    ];
    const data = {
      positions: [
        { street: 'Original', rooms: 1, notes: [{ code: 'retained' }] },
        ['111', '222', '333'],
        { name: 'Riley' },
      ],
    };
    return { schema, uischema, translations, uischemas, data };
  });
  const form = await mountTemplateForm(page, tag, input).finally(() => input.dispose());
  const expected = [
    { street: 'Original', rooms: 1, notes: [{ code: 'retained' }] },
    ['111', '222', '333'],
    { name: 'Riley' },
  ];
  const summary = form.getByText('Original', { exact: true });
  await summary.click();
  assert.equal(await page.getByRole('dialog').count(), 0);
  assert.equal(await form.getByText('111, 222 (+1 more)', { exact: true }).count(), 1);

  const openAddress = form.getByRole('button', { name: 'Edit Address', exact: true });
  const address = page.getByRole('dialog', { name: 'Edit Address', exact: true });
  const street = address.getByLabel('Street name', { exact: true });
  await expectTupleIconButton(openAddress, tag, 'Edit Address');
  await openAddress.press('Enter');
  await address.getByText('Address details', { exact: true }).waitFor();
  await waitForTuplePending(page, tag, true);
  const clearAddress = address.getByRole('button', { name: 'Empty address', exact: true });
  const cancelAddress = address.getByRole('button', { name: 'Cancel', exact: true });
  const applyAddress = address.getByRole('button', { name: 'Apply', exact: true });
  await clearAddress.hover();
  await tupleTooltip(page, tag, 'Empty the draft').waitFor();
  await cancelAddress.hover();
  await tupleTooltip(page, tag, 'Discard tuple changes').waitFor();
  await page.mouse.move(8, 8);
  await cancelAddress.press('Tab');
  await waitForFocus(page, applyAddress);
  await tupleTooltip(page, tag, 'Apply tuple changes').waitFor();
  const bounds = await address.boundingBox();
  assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 420);
  const family = tag.split('-').at(-1);
  const surface = `.jsonforms-${family}-tuple-dialog`;
  assert.equal(
    await address.evaluate(
      (element, selector) => !!(element.closest(selector) ?? element.querySelector(selector)),
      surface,
    ),
    true,
  );
  await street.fill('Discarded');
  await address.getByRole('button', { name: 'Cancel' }).click();
  await address.waitFor({ state: 'hidden' });
  await waitForFocus(page, openAddress);
  await waitForTuplePending(page, tag, false);
  assert.deepEqual(await form.evaluate((el) => el.latestData.positions), expected);

  await openAddress.click();
  await street.fill('Dismissed on backdrop');
  await page.mouse.click(8, 8);
  await address.waitFor({ state: 'hidden' });
  await waitForFocus(page, openAddress);
  assert.deepEqual(await form.evaluate((el) => el.latestData.positions), expected);

  await openAddress.click();
  const openNote = address.getByRole('button', { name: 'Edit Note', exact: true });
  await openNote.click();
  const note = page.getByRole('dialog', { name: 'Edit Note', exact: true });
  await note.getByLabel('Code', { exact: true }).fill('Nested draft');
  await note.getByRole('button', { name: 'Apply' }).click();
  await note.waitFor({ state: 'hidden' });
  await waitForFocus(page, openNote);
  await waitForTuplePending(page, tag, true);
  assert.deepEqual(await form.evaluate((el) => el.latestData.positions), expected);
  await address.getByRole('button', { name: 'Cancel' }).click();
  await address.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.latestData.positions), expected);

  await openAddress.click();
  assert.equal(await street.inputValue(), 'Original');
  await street.fill('Committed');
  const rooms = address.getByLabel('Rooms', { exact: true });
  await rooms.fill('0');
  await address.getByRole('button', { name: 'Apply' }).click();
  await address.getByText('Enter a value of at least 1.', { exact: true }).waitFor();
  assert.deepEqual(await form.evaluate((el) => el.latestData.positions), expected);
  await rooms.fill('2');
  await address.getByRole('button', { name: 'Apply' }).click();
  expected[0] = { street: 'Committed', rooms: 2, notes: [{ code: 'retained' }] };
  await waitForTuple(page, tag, 'positions', expected);
  await address.waitFor({ state: 'hidden' });

  await openAddress.click();
  await street.fill('Superseded');
  await clearAddress.click();
  await address.getByRole('button', { name: 'Apply' }).click();
  expected[0] = {};
  await waitForTuple(page, tag, 'positions', expected);

  await form.getByRole('button', { name: 'Edit Contact' }).click();
  const contact = page.getByRole('dialog', { name: 'Edit Contact' });
  await contact
    .getByRole('status')
    .getByText(/generated form/)
    .waitFor();
  await contact.getByLabel('Name', { exact: true }).fill('Discarded');
  await page.keyboard.press('Escape');
  await contact.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.latestData.positions), expected);

  await form.getByRole('button', { name: 'Edit Missing position' }).click();
  const missing = page.getByRole('dialog', { name: 'Edit Missing position' });
  await missing.getByLabel('Code', { exact: true }).waitFor();
  await missing.getByRole('button', { name: 'Apply' }).click();
  await missing.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.latestData.positions), expected);

  await form.getByRole('button', { name: 'Edit Phones' }).click();
  const phones = page.getByRole('dialog', { name: 'Edit Phones' });
  await phones
    .locator('.jsonforms-tuple-detail-actions')
    .getByRole('button', { name: 'Empty position', exact: true })
    .click();
  await phones.getByRole('button', { name: 'Apply' }).click();
  expected[1] = [];
  await waitForTuple(page, tag, 'positions', expected);

  if (tag === 'jsonforms-vue-antdv') {
    const tooltip = page.getByRole('tooltip').filter({ hasText: /^Edit Phones$/ });
    await tooltip.waitFor();
    assert.equal(
      await tooltip.evaluate((element) => getComputedStyle(element).pointerEvents),
      'none',
    );
  }
  await openAddress.click();
  await street.fill('Stale draft');
  await form.evaluate((el) => {
    el.data = { positions: [{ street: 'External replacement' }, [], { name: 'Riley' }] };
  });
  await address.waitFor({ state: 'hidden' });
  expected[0] = { street: 'External replacement' };
  await waitForTuple(page, tag, 'positions', expected);
  await waitForTuplePending(page, tag, false);
  await checkTupleReadonlyTransition(page, tag, form, openAddress, address, expected);
  await form.evaluate((element) => element.remove());
}

async function checkTupleReadonlyTransition(page, tag, form, trigger, dialog, expected) {
  await form.evaluate((element) => (element.config = { separateReadonlyFromDisabled: true }));
  await trigger.click();
  const street = dialog.getByLabel('Street name', { exact: true });
  await street.fill('Draft before lock');
  await street.press('Tab');
  await form.evaluate((element) => (element.readonly = true));
  await dialog.waitFor({ state: 'hidden', timeout: 5000 });
  await waitForTuplePending(page, tag, false);
  await waitForFocus(page, trigger);
  await waitForTuple(page, tag, 'positions', expected);

  await trigger.press('Enter');
  assert.equal(await street.inputValue(), expected[0].street);
  assert.equal(await street.isEditable(), false);
  assert.ok(await dialog.getByRole('button', { name: 'Apply', exact: true }).isDisabled());
  await waitForTuplePending(page, tag, false);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await waitForTuplePending(page, tag, false);
}

async function waitForTuplePending(page, tag, pending) {
  await page.waitForFunction(
    ({ tag, pending }) =>
      [...document.querySelectorAll(tag)].at(-1)?.latestValidity?.pending === pending,
    { tag, pending },
  );
}

async function waitForFocus(page, locator) {
  const target = await locator.elementHandle();
  try {
    await page.waitForFunction(
      (element) => element.getRootNode().activeElement === element,
      target,
    );
  } catch (error) {
    const focus = await target.evaluate((element) => {
      const root = element.getRootNode();
      const active = root.activeElement;
      return {
        host: root.host?.localName,
        target: element.ariaLabel,
        active: active?.ariaLabel ?? active?.outerHTML.slice(0, 220),
      };
    });
    throw new Error(`Tuple dialog focus: ${JSON.stringify(focus)}`, { cause: error });
  }
}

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
  await page.goto(
    `${url}#/examples/spec-tuple-control?drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page.getByText('Missing and trailing values', { exact: true }).click();
  const inspection = page.getByRole('group', { name: 'Inspection record' });
  const add = inspection.getByRole('button', { name: 'Add item', exact: true });
  await expectTupleIconButton(add, tag, 'Add item');
  await add.hover();
  await tupleTooltip(page, tag, 'Add item').waitFor();
  await add.press('Enter');
  const remove = inspection.getByRole('button', { name: 'Delete Item 4', exact: true });
  await remove.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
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
        [form.tupleResult] = Array.isArray(detail) ? detail : [detail];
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
    await form.evaluate((el) => el.tupleResult.data.coordinates),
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
    el.data = { ...el.tupleResult.data, inspection: ['Jules', 'First', 'Replacement'] };
  });
  await dialog.waitFor({ state: 'hidden' });
  await waitForTuple(page, tag, 'inspection', ['Jules', 'First', 'Replacement']);
  await remove.press('Enter');
  await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
  await waitForTuple(page, tag, 'inspection', ['Jules', 'First']);
  await inspection.getByLabel('Item 2', { exact: true }).waitFor();

  // Existing extra values in a closed tuple are left in place for corrective removal.
  await form.evaluate((el) => {
    el.data = { ...el.tupleResult.data, coordinates: ['', 9, true] };
  });
  await waitForTuple(page, tag, 'coordinates', ['', 9, true]);
  await coordinates.getByText(/more than 2 items/).waitFor();
  assert.equal(await coordinates.getByRole('button', { name: 'Add item' }).count(), 0);
  await coordinates.getByRole('button', { name: 'Delete Item 3' }).click();
  await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
  await waitForTuple(page, tag, 'coordinates', ['', 9]);
  await form.evaluate((el) => el.remove());
  await testTupleTemporalInitialization(page, tag);
  await testNestedTupleDelete(page, tag);
}

export async function testContainsRemoval(page, tag) {
  const matches = { type: 'string', const: 'match' };
  const row = { type: 'object', properties: { value: { type: 'string' } } };
  const initial = {
    tuple: ['fixed', 'match', 'keep'],
    table: [{ value: 'match' }, { value: 'keep' }],
  };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      definitions: {
        tupleMinimum: { contains: matches },
        tableMinimum: {
          contains: { type: 'object', required: ['value'], properties: { value: matches } },
        },
      },
      properties: {
        tuple: {
          type: 'array',
          title: 'Tuple minimum',
          items: [{ type: 'string' }],
          additionalItems: { type: 'string' },
          allOf: [{ $ref: '#/definitions/tupleMinimum' }],
        },
        table: {
          type: 'array',
          title: 'Table minimum',
          items: row,
          allOf: [{ $ref: '#/definitions/tableMinimum' }],
        },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/tuple' },
        { type: 'Control', scope: '#/properties/table', options: { table: true } },
      ],
    },
    config: { restrict: true, jsonformsExtended: { confirmation: { default: 'never' } } },
    data: initial,
  });
  try {
    const tuple = form.getByRole('group', { name: 'Tuple minimum' });
    const protectedItem = tuple.getByRole('button', { name: 'Delete Item 2' });
    const removeRow = (index) =>
      form
        .locator(`[data-array-table-row="${index}"]`)
        .getByRole('button', { name: /^(Remove item \d+|Delete button)$/ });
    const protectedRow = removeRow(0);
    assert.equal(await protectedItem.isDisabled(), true);
    assert.equal(await protectedRow.isDisabled(), true);
    await tuple.getByRole('button', { name: 'Delete Item 3' }).click();
    await removeRow(1).click();
    await removeRow(1).waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      tuple: ['fixed', 'match'],
      table: [{ value: 'match' }],
    });

    await form.evaluate((el) => {
      el.config = { ...el.config, restrict: false };
    });
    await protectedItem.click();
    await protectedRow.click();
    await protectedRow.waitFor({ state: 'hidden' });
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
        { type: 'string', format: 'date', title: 'Start date' },
        { type: 'string', format: 'time', title: 'Start time' },
        { type: 'integer', title: 'People' },
      ],
      additionalItems: { type: 'string', format: 'date-time' },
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
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function waitForTuple(page, tag, field, expected) {
  await page.waitForFunction(
    ({ tag, field, expected }) =>
      JSON.stringify([...document.querySelectorAll(tag)].at(-1)?.tupleResult?.data?.[field]) ===
      JSON.stringify(expected),
    { tag, field, expected },
  );
}

export async function testTupleDialect(page, tag) {
  await page.evaluate((tag) => {
    const form = document.createElement(tag);
    const schema = {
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
    };
    form.modernSchema = Object.freeze(schema);
    form.schema = form.modernSchema;
    form.data = { booking: ['bad email', 2, true] };
    form.uischema = { type: 'Control', scope: '#/properties/booking' };
    form.addEventListener('change', ({ detail }) => {
      [form.tupleResult] = Array.isArray(detail) ? detail : [detail];
    });
    document.body.append(form);
  }, tag);

  const form = page.locator(tag).last();
  const email = form.getByLabel('Email', { exact: true });
  await email.waitFor();
  await waitForTupleErrors(page, tag, ['format', 'items']);
  assert.equal(await form.evaluate((el) => Object.hasOwn(el.modernSchema, '$id')), false);
  assert.equal(await form.getByRole('button', { name: 'Add item' }).count(), 0);
  await form.getByRole('button', { name: 'Delete Item 3' }).click();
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

async function waitForTupleErrors(page, tag, expected) {
  await page.waitForFunction(
    ({ tag, expected }) => {
      const errors = [...document.querySelectorAll(tag)].at(-1)?.tupleResult?.errors;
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
          [form.tupleResult] = Array.isArray(detail) ? detail : [detail];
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
  await page.evaluate((tag) => {
    const form = document.createElement(tag);
    form.schema = {
      type: 'object',
      properties: {
        positions: {
          type: 'array',
          title: 'Complex positions',
          items: [
            {
              type: 'object',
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
            { type: 'array', title: 'Phones', items: { type: 'string' } },
            { type: 'object', title: 'Contact', properties: { name: { type: 'string' } } },
            { type: 'object', title: 'Missing position', properties: { code: { type: 'string' } } },
          ],
          additionalItems: false,
        },
      },
    };
    form.uischema = {
      type: 'Control',
      scope: '#/properties/positions',
      options: { showEmptyButton: true },
    };
    form.uischemas = [
      {
        tester: (_schema, _, path) => (path === 'positions.0' ? 3 : -1),
        uischema: {
          type: 'Control',
          scope: '#',
          options: {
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
    form.data = {
      positions: [
        { street: 'Original', rooms: 1, notes: [{ code: 'retained' }] },
        ['111', '222', '333'],
        { name: 'Riley' },
      ],
    };
    form.addEventListener('change', ({ detail }) => {
      [form.tupleResult] = Array.isArray(detail) ? detail : [detail];
    });
    document.body.append(form);
  }, tag);

  const form = page.locator(tag).last();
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
  assert.deepEqual(await form.evaluate((el) => el.tupleResult.data.positions), expected);

  await openAddress.click();
  await street.fill('Dismissed on backdrop');
  await page.mouse.click(8, 8);
  await address.waitFor({ state: 'hidden' });
  await waitForFocus(page, openAddress);
  assert.deepEqual(await form.evaluate((el) => el.tupleResult.data.positions), expected);

  await openAddress.click();
  const openNote = address.getByRole('button', { name: 'Edit Note', exact: true });
  await openNote.click();
  const note = page.getByRole('dialog', { name: 'Edit Note', exact: true });
  await note.getByLabel('Code', { exact: true }).fill('Nested draft');
  await note.getByRole('button', { name: 'Apply' }).click();
  await note.waitFor({ state: 'hidden' });
  await waitForFocus(page, openNote);
  assert.deepEqual(await form.evaluate((el) => el.tupleResult.data.positions), expected);
  await address.getByRole('button', { name: 'Cancel' }).click();
  await address.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.tupleResult.data.positions), expected);

  await openAddress.click();
  assert.equal(await street.inputValue(), 'Original');
  await street.fill('Committed');
  const rooms = address.getByLabel('Rooms', { exact: true });
  await rooms.fill('0');
  await address.getByRole('button', { name: 'Apply' }).click();
  await address.getByText('Enter a value of at least 1.', { exact: true }).waitFor();
  assert.deepEqual(await form.evaluate((el) => el.tupleResult.data.positions), expected);
  await rooms.fill('2');
  await address.getByRole('button', { name: 'Apply' }).click();
  expected[0] = { street: 'Committed', rooms: 2, notes: [{ code: 'retained' }] };
  await waitForTuple(page, tag, 'positions', expected);
  await address.waitFor({ state: 'hidden' });

  await openAddress.click();
  await street.fill('Superseded');
  await address.getByRole('button', { name: 'Clear', exact: true }).click();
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
  assert.deepEqual(await form.evaluate((el) => el.tupleResult.data.positions), expected);

  await form.getByRole('button', { name: 'Edit Missing position' }).click();
  const missing = page.getByRole('dialog', { name: 'Edit Missing position' });
  await missing.getByLabel('Code', { exact: true }).waitFor();
  await missing.getByRole('button', { name: 'Apply' }).click();
  await missing.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.tupleResult.data.positions), expected);

  await form.getByRole('button', { name: 'Edit Phones' }).click();
  const phones = page.getByRole('dialog', { name: 'Edit Phones' });
  await phones
    .locator('.jsonforms-tuple-detail-actions')
    .getByRole('button', { name: 'Clear', exact: true })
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
  await form.evaluate((element) => element.remove());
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

import { assertCollectionPageSize, changeCollectionPageSize } from './collection-pager.mjs';
import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };

export async function testAdditionalProperties(page, tag) {
  const vector = behavior.find(({ id }) => id === 'port-literal-key');
  await page.evaluate(
    ({ tag, data }) => {
      const form = document.createElement(tag);
      form.schema = {
        type: 'object',
        properties: {
          labels: {
            type: 'object',
            properties: { legacy: { type: 'object', properties: { key: { type: 'string' } } } },
            additionalProperties: { type: 'string' },
          },
        },
      };
      form.uischema = {
        type: 'Control',
        scope: '#/properties/labels',
        options: {
          allowEmptyPropertyNames: true,
          additionalProperties: { pagination: { pageSize: 2 } },
        },
      };
      form.config = {
        jsonformsExtended: {
          confirmation: { renderers: { additionalProperties: { delete: 'always' } } },
        },
      };
      form.data = { labels: data };
      form.addEventListener('change', ({ detail }) => {
        [form.propertyResult] = Array.isArray(detail) ? detail : [detail];
      });
      document.body.append(form);
    },
    { tag, data: vector.input.data },
  );

  const form = page.locator(tag).last();
  const rows = form.locator('[class$="-additional-properties-item-row"]');
  const first = rows.first();
  await first.getByRole('textbox').fill('D');
  await first.getByRole('textbox').press('Tab');
  await waitForLabels(page, tag, vector.expected.data);
  await rows.nth(1).getByRole('textbox').fill('Empty key value');
  await rows.nth(1).getByRole('textbox').press('Tab');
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

  await first.getByRole('button', { name: 'Rename property' }).click();
  const rename = page.getByRole('dialog', { name: 'Rename property' });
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
  assert.deepEqual(
    await form.evaluate((element) => element.propertyResult.data.labels),
    afterRename,
  );
  await remove.click();
  await deletion.getByRole('button', { name: 'Confirm', exact: true }).click();
  await waitForLabels(page, tag, { ...rest, [name]: '' });
  await form.evaluate((element) => element.remove());
}

async function waitForLabels(page, tag, expected) {
  await page.waitForFunction(
    ({ tag, expected }) => {
      const actual = [...document.querySelectorAll(tag)].at(-1)?.propertyResult?.data?.labels;
      if (!actual) return false;
      const sorted = (value) => JSON.stringify(Object.entries(value).sort());
      return sorted(actual) === sorted(expected);
    },
    { tag, expected },
  );
}

export async function testPropertyPatterns(page, tag, mixed = false) {
  const vector = behavior.find(({ id }) => id === 'port-pattern-intersection');
  await page.evaluate(
    ({ tag, schema, data, mixed }) => {
      const form = document.createElement(tag);
      form.schema = mixed ? { ...schema, type: ['object', 'null'] } : schema;
      form.data = data;
      form.uischema = { type: 'Control', scope: '#' };
      form.addEventListener('change', ({ detail }) => {
        [form.propertyResult] = Array.isArray(detail) ? detail : [detail];
      });
      document.body.append(form);
    },
    { tag, ...vector.input, mixed },
  );
  const form = page.locator(tag).last();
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
      const value = [...document.querySelectorAll(tag)].at(-1)?.propertyResult?.data?.x;
      return value?.[left] === 'updated' && value?.[right] === 3;
    },
    { tag, left, right },
  );
  await form.evaluate((element) => element.remove());
}

export async function testDeclaredPropertyPatterns(page, tag) {
  await page.evaluate((tag) => {
    const form = document.createElement(tag);
    form.schema = {
      type: 'object',
      properties: { price_total: { type: 'number', title: 'Total price' } },
      patternProperties: {
        '^price_': { minimum: 0 },
        _total$: { maximum: 1000 },
      },
      additionalProperties: false,
    };
    form.uischema = { type: 'Control', scope: '#' };
    form.data = { price_total: 1001 };
    form.addEventListener('change', ({ detail }) => {
      [form.propertyResult] = Array.isArray(detail) ? detail : [detail];
    });
    document.body.append(form);
  }, tag);

  const form = page.locator(tag).last();
  const input = form.getByLabel('Total price', { exact: true });
  await input.waitFor();
  const error = form.getByText(/1000/);
  await error.waitFor();
  const result = await form.evaluate((element) => element.propertyResult.errors);
  assert.ok(
    result.some(
      ({ keyword, instancePath }) => keyword === 'maximum' && instancePath === '/price_total',
    ),
  );
  assert.equal(await form.locator('[class$="-additional-properties-item-row"]').count(), 0);
  await input.fill('500');
  await input.press('Tab');
  await error.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((element) => element.propertyResult.data), {
    price_total: 500,
  });
  await form.evaluate((element) => element.remove());
}

export async function testAdditionalPropertyPagination(page, tag) {
  await page.evaluate((tag) => {
    const form = document.createElement(tag);
    form.schema = {
      type: 'object',
      properties: {
        labels: { type: 'object', additionalProperties: { type: 'integer', maximum: 10 } },
      },
    };
    form.data = { labels: { good: 1, 'bad.key/~': 20, third: 3 } };
    form.config = {
      restrict: true,
      jsonformsExtended: { additionalProperties: { pagination: false } },
    };
    form.uischema = {
      type: 'Control',
      scope: '#/properties/labels',
      options: {
        additionalProperties: { pagination: { pageSize: 1, pageSizeOptions: [1, 2, 5] } },
      },
    };
    form.addEventListener('change', ({ detail }) => {
      [form.propertyResult] = Array.isArray(detail) ? detail : [detail];
    });
    document.body.append(form);
  }, tag);

  const form = page.locator(tag).last();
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

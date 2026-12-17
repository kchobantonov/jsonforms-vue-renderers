import assert from 'node:assert/strict';
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const clearLabel = 'Изчисти избора';
const samples = [
  { kind: 'enum', presentation: 'dropdown', value: false },
  { kind: 'oneOf', presentation: 'dropdown', value: '' },
  { kind: 'enum', presentation: 'search', value: 0 },
  { kind: 'oneOf', presentation: 'search', value: null },
  { kind: 'enum', presentation: 'radio', value: 0 },
  { kind: 'oneOf', presentation: 'radio', value: false },
  { kind: 'enum', presentation: 'table', value: 0 },
  { kind: 'oneOf', presentation: 'table', value: false },
  { kind: 'oneOf', presentation: 'table', value: null, searchable: true },
  { kind: 'enum', presentation: 'dropdown', value: 'Imported value', unlisted: true },
];

function getChoiceInput(form, presentation, tag) {
  if (presentation !== 'radio' && tag.endsWith('vuetify')) {
    return form.locator('input[role="combobox"]').first();
  }
  return form.getByRole(presentation === 'radio' ? 'radio' : 'combobox').first();
}

async function assertChoiceFeedback(combobox, { table, tag, presentation }) {
  const container = table
    ? 'td, .ag-cell'
    : tag.endsWith('antdv') && presentation !== 'radio'
      ? '.ant-form-item'
      : undefined;
  if (!container) return;
  assert.equal(await combobox.getAttribute('aria-invalid'), 'true');
  assert.ok(
    await combobox.evaluate((input, selector) => {
      const field = input.closest(selector);
      const root = input.getRootNode();
      const ids = input.getAttribute('aria-describedby')?.split(/\s+/) ?? [];
      return ids.some((id) => {
        const description = root.getElementById(id);
        return field?.contains(description) && description.textContent.trim();
      });
    }, container),
  );
}

async function checkClearPermissions(form, combobox, clear, options) {
  await form.evaluate((element) => {
    element.readonly = true;
  });
  await clear.waitFor({ state: 'detached' });
  await form.evaluate((element, options) => {
    element.readonly = false;
    element.uischema = { ...element.uischema, options: { ...options, clearable: false } };
  }, options);
  await combobox.waitFor();
  await clear.waitFor({ state: 'detached' });
  await form.evaluate((element, options) => {
    element.uischema = { ...element.uischema, options };
  }, options);
}

async function mountChoiceSample(
  page,
  tag,
  { kind, presentation, value, unlisted, searchable = presentation === 'search' },
) {
  const grid = presentation === 'grid';
  const table = presentation === 'table' || grid;
  const property =
    kind === 'oneOf'
      ? {
          oneOf: [
            { const: value, title: 'Selected value' },
            { const: 'other', title: 'Other value' },
          ],
        }
      : { enum: [unlisted ? 'Listed value' : value, 'other'] };
  const row = { type: 'object', required: ['value'], properties: { value: property } };
  const options = {
    autocomplete: searchable,
    ...(presentation === 'radio' ? { format: 'radio' } : {}),
  };
  const form = await mountTemplateForm(page, tag, {
    schema: table ? { type: 'array', items: row } : row,
    data: table ? [{ value }] : { value },
    uischema: table
      ? {
          type: 'Control',
          scope: '#',
          options: {
            table: true,
            ...(grid ? { variant: 'ag-grid', agGridOptions: { animateRows: false } } : {}),
            cells: { value: options },
          },
        }
      : { type: 'Control', scope: '#/properties/value', label: 'Test choice', options },
    translations: { bg: { 'control.clearValue': clearLabel } },
    locale: 'bg',
  });
  return { form, options, table, grid };
}

async function assertClearedChoice(
  page,
  form,
  combobox,
  { kind, table, retainsEmpty, tag, presentation },
) {
  const keyword = retainsEmpty ? kind : 'required';
  const expectedData = retainsEmpty ? [{ value: '' }] : table ? [{}] : {};
  const handle = await form.elementHandle();
  try {
    await page.waitForFunction(
      ({ el, keyword }) => el.latestErrors?.some((error) => error.keyword === keyword),
      { el: handle, keyword },
    );
    assert.deepEqual(await form.evaluate((element) => element.latestData), expectedData);
    await assertChoiceFeedback(combobox, { table, tag, presentation });
  } finally {
    await handle.dispose();
  }
}

async function verifyChoiceClear(page, tag, sample) {
  const { kind, presentation, value } = sample;
  const { form, options, table, grid } = await mountChoiceSample(page, tag, sample);
  const combobox = getChoiceInput(form, presentation, tag);
  const clear = form.getByRole('button', { name: clearLabel, exact: true });
  try {
    await combobox.waitFor();
    await clear.waitFor();
    if (!table) await checkClearPermissions(form, combobox, clear, options);
    await page.mouse.move(0, 0);
    await clear.waitFor();
    await waitForClearVisibility(page, clear, false);
    await combobox.hover({ force: true });
    await waitForClearVisibility(page, clear, true);
    await page.mouse.move(0, 0);
    await combobox.focus();
    await waitForClearVisibility(page, clear, true);
    await activateClear(
      page,
      clear,
      presentation === 'radio' || presentation === 'search' ? 'Space' : 'Enter',
    );
    await combobox.and(page.locator(':focus')).waitFor();
    await clear.waitFor({ state: 'detached' });
    if (presentation === 'radio')
      assert.equal(await form.getByRole('radio', { checked: true }).count(), 0);

    await assertClearedChoice(page, form, combobox, {
      kind,
      table,
      retainsEmpty: grid && value !== '',
      tag,
      presentation,
    });
  } catch (error) {
    const state = await form.evaluate((el) => ({ data: el.latestData, errors: el.latestErrors }));
    throw new Error(
      `${tag} ${kind} ${presentation} clearing (${JSON.stringify(value)})\n${JSON.stringify(state)}`,
      {
        cause: error,
      },
    );
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testChoiceCellLabels(page, tag) {
  const rows = [{ status: 'Open', priority: 0 }];
  for (const grid of [false, true]) {
    const form = await mountTemplateForm(page, tag, {
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            status: { type: 'string', enum: ['Open', 'Closed'] },
            priority: {
              i18n: 'table.priority',
              oneOf: [
                { const: 0, title: 'Low' },
                { const: 1, title: 'High' },
              ],
            },
          },
        },
      },
      data: rows,
      config: { separateReadonlyFromDisabled: true },
      locale: 'en',
      translations: { bg: { 'table.priority.label': 'Приоритет' } },
      uischema: {
        type: 'Control',
        scope: '#',
        options: {
          table: true,
          ...(grid ? { variant: 'ag-grid' } : {}),
          columnDefs: [{ field: 'status', headerName: 'Current status' }, { field: 'priority' }],
          cells: { status: { autocomplete: false }, priority: { autocomplete: true } },
        },
      },
    });
    const choice = (name) => form.getByRole('combobox', { name, exact: true });
    try {
      await choice('Current status').waitFor({ timeout: 8000 });
      await choice('Priority').waitFor({ timeout: 8000 });
      await form.evaluate((el) => (el.locale = 'bg'));
      await choice('Приоритет').waitFor({ timeout: 8000 });
      await choice('Current status').waitFor({ timeout: 8000 });
      await form.evaluate((el) => (el.readonly = true));
      for (const name of ['Current status', 'Приоритет']) {
        const editor = form.locator('input[readonly]').and(form.getByLabel(name, { exact: true }));
        await editor.waitFor({ timeout: 8000 });
        await editor.press('ArrowDown');
        await editor.press('Enter');
      }
      assert.deepEqual(await form.evaluate((el) => el.latestData), rows);
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

export async function testChoiceClearing(page, tag) {
  for (const sample of samples) await verifyChoiceClear(page, tag, sample);
  await testClearWithReplacedRadioOptions(page, tag);
  if (tag.endsWith('vuetify')) {
    await verifyChoiceClear(page, tag, { kind: 'enum', presentation: 'grid', value: false });
    await verifyChoiceClear(page, tag, { kind: 'oneOf', presentation: 'grid', value: 0 });
    await verifyChoiceClear(page, tag, {
      kind: 'oneOf',
      presentation: 'grid',
      value: null,
      searchable: true,
    });
    await verifyChoiceClear(page, tag, { kind: 'enum', presentation: 'grid', value: '' });
  }
  await testNativeRadioPermissions(page, tag);
  await testRadioFeedback(page, tag);
  await testNativeDropdownPermissions(page, tag);
  await testChoiceCellLabels(page, tag);
}

export async function testClearWithReplacedRadioOptions(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { value: { enum: ['First', 'Second', 'Original'] } } },
    uischema: { type: 'Control', scope: '#/properties/value', options: { format: 'radio' } },
    data: { value: 'Original' },
  });
  try {
    const original = form.getByRole('radio', { name: 'Original', exact: true });
    await original.waitFor();
    await form.evaluate((element) => {
      const replaceOptions = ({ detail }) => {
        const change = Array.isArray(detail) ? detail[0] : detail;
        if (change.data.value !== undefined) return;
        element.removeEventListener('change', replaceOptions);
        element.schema = {
          ...element.schema,
          properties: { value: { enum: ['Replacement A', 'Replacement B'] } },
        };
      };
      element.addEventListener('change', replaceOptions);
    });
    await original.focus();
    await activateClear(
      page,
      form.getByRole('button', { name: 'Clear value', exact: true }),
      'Space',
    );
    await original.waitFor({ state: 'detached' });
    await form
      .getByRole('radio', { name: 'Replacement A', exact: true })
      .and(page.locator(':focus'))
      .waitFor();
    assert.equal(await form.evaluate((el) => Object.hasOwn(el.latestData, 'value')), false);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testRadioFeedback(page, tag) {
  const description = 'Choose how to receive updates.';
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      required: ['choice'],
      properties: { choice: { enum: ['Email', 'Post'], description } },
    },
    uischema: { type: 'Control', scope: '#/properties/choice', options: { format: 'radio' } },
    data: { choice: 'Email' },
  });
  const group = form.getByRole('radiogroup', { name: 'Choice' });
  const email = group.getByRole('radio', { name: 'Email' });
  const clear = form.getByRole('button', { name: 'Clear value', exact: true });
  const describedBy = () =>
    group.evaluate((el) => {
      const root = el.getRootNode();
      return (el.getAttribute('aria-describedby')?.match(/\S+/g) ?? [])
        .map((id) => root.getElementById(id)?.textContent.trim())
        .join(' ');
    });
  try {
    await email.focus();
    await form.getByText(description, { exact: true }).waitFor({ timeout: 5000 });
    assert.equal(await describedBy(), description);
    await activateClear(page, clear);
    const invalid = group.and(form.locator('[aria-invalid="true"]'));
    await invalid.waitFor({ timeout: 5000 });
    const message = await describedBy();
    assert.ok(message && message !== description);
    await form.getByText(message, { exact: true }).waitFor();

    await group.getByRole('radio', { name: 'Post' }).press('Space');
    await invalid.waitFor({ state: 'detached' });
    const descriptionId = await group.getAttribute('aria-describedby');
    await form
      .locator(`[id=${JSON.stringify(descriptionId)}]`)
      .filter({ hasText: /^Choose how to receive updates\.$/ })
      .waitFor({ timeout: 5000 });
    assert.equal(await describedBy(), description);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testNativeDropdownPermissions(page, tag) {
  const property = {
    oneOf: [
      { const: 0, title: 'Zero' },
      { const: 1, title: 'One' },
    ],
  };
  const choiceOptions = (native, autocomplete) => ({
    autocomplete,
    placeholder: 'Quantity value',
    antdv: { Select: native },
    shadcn: { SelectRoot: native, ComboboxRoot: native, NativeSelect: native },
    vuetify: { 'v-select': native, 'v-autocomplete': native },
  });
  const presentations = tag.endsWith('vuetify')
    ? ['control', 'table', 'grid']
    : ['control', 'table'];
  for (const presentation of presentations) {
    const table = presentation !== 'control';
    const grid = presentation === 'grid';
    for (const autocomplete of [false, true]) {
      const ui = (native) => {
        const options = choiceOptions(native, autocomplete);
        return table
          ? {
              type: 'Control',
              scope: '#',
              options: {
                table: true,
                ...(grid ? { variant: 'ag-grid', agGridOptions: { animateRows: false } } : {}),
                cells: { value: options },
              },
            }
          : { type: 'Control', scope: '#/properties/value', options };
      };
      const row = { type: 'object', properties: { value: property } };
      const data = table ? [{ value: 0 }] : { value: 0 };
      const form = await mountTemplateForm(page, tag, {
        schema: table ? { type: 'array', items: row } : row,
        uischema: ui({ disabled: true }),
        data,
      });
      const clear = form.getByRole('button', { name: 'Clear value', exact: true });
      const combo = getChoiceInput(form, presentation, tag);
      const setUi = (uischema) => form.evaluate((el, next) => (el.uischema = next), uischema);
      try {
        await combo.waitFor({ timeout: 5000 });
        assert.ok(await combo.isDisabled());
        assert.equal(await clear.count(), 0);

        await setUi(ui({ readonly: true }));
        const input = form.locator('input[readonly]').first();
        await input.waitFor({ timeout: 5000 });
        assert.ok(await input.isEnabled());
        assert.equal(await input.isEditable(), false);
        await input.press('ArrowDown');
        await input.press('Enter');
        assert.deepEqual(await form.evaluate((el) => el.latestData), data);
        assert.equal(await clear.count(), 0);

        await setUi(ui({ disabled: false, readonly: false }));
        await clear.waitFor();
        await form.evaluate((el) => (el.readonly = true));
        await clear.waitFor({ state: 'detached' });
        assert.ok(await combo.isDisabled());
      } catch (error) {
        throw new Error(
          `${tag} ${presentation} dropdown permissions (autocomplete: ${autocomplete})`,
          { cause: error },
        );
      } finally {
        await form.evaluate((element) => element.remove());
      }
    }
  }
}

export async function testNativeRadioPermissions(page, tag) {
  const ui = (native) => ({
    type: 'Control',
    scope: '#/properties/choice',
    options: {
      format: 'radio',
      antdv: { RadioGroup: native },
      shadcn: { RadioGroupRoot: native },
      vuetify: { 'v-radio-group': native },
    },
  });
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { choice: { enum: ['First', 'Second'] } } },
    uischema: ui({ disabled: true }),
    data: { choice: 'First' },
  });
  const first = form.getByRole('radio', { name: 'First', exact: true });
  const second = form.getByRole('radio', { name: 'Second', exact: true });
  const clear = form.getByRole('button', { name: 'Clear value', exact: true });
  const setUi = (uischema) => form.evaluate((el, next) => (el.uischema = next), uischema);
  try {
    await first.waitFor();
    assert.ok(await first.isDisabled());
    assert.equal(await clear.count(), 0);

    await setUi(ui({ readonly: true }));
    await form.getByRole('radiogroup').and(form.locator('[aria-readonly="true"]')).waitFor();
    assert.ok(await first.isEnabled());
    await first.press('ArrowRight');
    await second.press('Space');
    assert.ok(await first.isChecked());
    assert.deepEqual(await form.evaluate((el) => el.latestData), { choice: 'First' });
    assert.equal(await clear.count(), 0);

    await setUi(ui({}));
    await second.click();
    assert.deepEqual(await form.evaluate((el) => el.latestData), { choice: 'Second' });
    await clear.waitFor();
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testChoiceClearingTouch(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { choice: { enum: ['First', 'Second'] } } },
    data: { choice: 'First' },
    uischema: { type: 'Control', scope: '#/properties/choice', options: { format: 'radio' } },
  });
  const field = form.getByRole('radio', { name: 'First', exact: true });
  const clear = form.getByRole('button', { name: 'Clear value', exact: true });
  try {
    assert.ok(await page.evaluate(() => matchMedia('(hover: none)').matches));
    await field.waitFor();
    await waitForClearVisibility(page, clear, false);
    await field.focus();
    await waitForClearVisibility(page, clear, true);
    await activateClear(page, clear);
    await clear.waitFor({ state: 'detached' });
    assert.ok(!(await field.isChecked()));
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

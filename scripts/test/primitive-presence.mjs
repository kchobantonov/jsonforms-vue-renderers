import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/boolean-controls/translations.json' with { type: 'json' };
import nullData from '@chobantonov/jsonforms-extended-spec/examples/null-control/data.json' with { type: 'json' };
import nullSchema from '@chobantonov/jsonforms-extended-spec/examples/null-control/schema.json' with { type: 'json' };
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const primitive = behavior.find(({ id }) => id === 'primitive-presence-presentation');
const cellFeedback = behavior.find(({ id }) => id === 'port-cell-error-placement');
const control = (property, options) => ({
  type: 'Control',
  scope: `#/properties/${property}`,
  options,
});
const fields = (...elements) => ({ type: 'VerticalLayout', elements });
const primitiveField = (form, property) => form.locator(`[id$="${property}-input"]`);
const state = (form, property) =>
  form.locator(`.jsonforms-primitive-presence:has([id$="${property}-input"])`);
const switchData = (value) => (value.present ? { active: value.value } : {});

function receivedValue(handle, property, value) {
  return handle
    .evaluate((el, property) => el.latestData?.[property], property)
    .then((actual) => {
      assert.equal(actual, value);
    });
}

async function waitForState(input, expected) {
  const { checked, mixed = false, status } = expected;
  const handle = await input.elementHandle();
  try {
    await input.page().waitForFunction(
      ({ element, checked, mixed, status }) => {
        const actualState = element.getAttribute('aria-checked') ?? element.dataset.state;
        const actualChecked =
          ['true', 'checked', 'on'].includes(actualState) || element.checked === true;
        const actualMixed =
          ['mixed', 'indeterminate'].includes(actualState) || element.indeterminate === true;
        const descriptions = element.getAttribute('aria-describedby')?.match(/\S+/g) ?? [];
        const hint = descriptions
          .map((id) => element.getRootNode().getElementById(id))
          .find((node) => node?.matches('.jsonforms-primitive-state'));
        return (
          actualChecked === checked &&
          actualMixed === mixed &&
          (hint?.textContent.trim() ?? '') === status
        );
      },
      { element: handle, checked, mixed, status },
    );
  } catch (cause) {
    const actual = await handle.evaluate((element) => ({
      control: element.outerHTML,
      checked: element.checked,
      mixed: element.indeterminate,
      hint: element
        .closest('.jsonforms-primitive-presence')
        ?.querySelector('.jsonforms-primitive-state')?.textContent,
    }));
    throw new Error(
      `Expected ${JSON.stringify(expected)} on ${input}, got ${JSON.stringify(actual)}`,
      { cause },
    );
  } finally {
    await handle.dispose();
  }
}

async function attemptReadonlyToggle(input) {
  assert.equal(await input.isEnabled(), true);
  assert.equal(await input.getAttribute('aria-readonly'), 'true');
  await input.focus();
  assert.ok(await input.evaluate((element) => element.getRootNode().activeElement === element));
  await input.click({ timeout: 5000 });
  await input.press('Space');
  await input.press('Enter');
  await input.press('ArrowRight');
}

async function testSwitch(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', required: ['active'], properties: { active: { type: 'boolean' } } },
    uischema: control('active', { toggle: true }),
    data: switchData(primitive.input.switchValues[0]),
    locale: 'bg',
    translations,
  });
  const input = form.getByRole('switch', { name: 'Active' });
  const status = {
    'off-with-localized-unset-description': translations.bg['boolean.notSet'],
    'off-without-unset-description': '',
    'off-with-localized-invalid-description': translations.bg['boolean.invalid'],
  };
  try {
    for (const [index, value] of primitive.input.switchValues.entries()) {
      const data = switchData(value);
      await form.evaluate((el, data) => (el.data = data), data);
      await waitForState(input, {
        checked: false,
        status: status[primitive.expected.switchStates[index]],
      });
      assert.deepEqual(await form.evaluate((el) => el.latestData), data);
    }
    await input.press('Space');
    const handle = await form.elementHandle();
    try {
      await page.waitForFunction((el) => el.latestData?.active === true, handle);
      await input.press('Space');
      await page.waitForFunction(
        (el) => el.latestData?.active === false && el.latestErrors.length === 0,
        handle,
      );
      const clear = state(form, 'active').getByRole('button', { name: 'Clear value', exact: true });
      await activateClear(page, clear);
      await input.and(page.locator(':focus')).waitFor();
      await page.waitForFunction((el) => !Object.hasOwn(el.latestData, 'active'), handle);
      await waitForState(input, { checked: false, status: translations.bg['boolean.notSet'] });
      await form.evaluate((el) => (el.readonly = true));
      assert.equal(await input.isDisabled(), true);
      await form.evaluate((el) => (el.config = { separateReadonlyFromDisabled: true }));
      await attemptReadonlyToggle(input);
      await waitForState(input, { checked: false, status: translations.bg['boolean.notSet'] });
      assert.deepEqual(await form.evaluate((el) => el.latestData), {});
    } finally {
      await handle.dispose();
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testNull(page, tag) {
  const ui = fields(
    control('noSurcharge'),
    control('exceptionsChecked'),
    control('legacyApproval'),
  );
  const form = await mountTemplateForm(page, tag, {
    schema: nullSchema,
    data: nullData,
    uischema: ui,
  });
  const handle = await form.elementHandle();
  const legacy = primitiveField(form, 'legacyApproval');
  try {
    const status = { 'not-set': 'Not set', set: 'Set to null', invalid: 'Invalid value' };
    for (const [index, value] of primitive.input.nullValues.entries()) {
      const data = { ...nullData };
      if (value.present) data.legacyApproval = value.value;
      else delete data.legacyApproval;
      await form.evaluate((el, data) => (el.data = data), data);
      await waitForState(legacy, {
        checked: value.present && value.value === null,
        mixed: value.present && value.value !== null,
        status: status[primitive.expected.nullStates[index]],
      });
      await receivedValue(handle, 'legacyApproval', data.legacyApproval);
    }
    await legacy.press('Space');
    await page.waitForFunction((el) => el.latestData?.legacyApproval === null, handle);
    await waitForState(legacy, { checked: true, status: 'Set to null' });
    await legacy.press('Space');
    await page.waitForFunction((el) => !Object.hasOwn(el.latestData, 'legacyApproval'), handle);
    const required = primitiveField(form, 'exceptionsChecked');
    await required.press('Space');
    await page.waitForFunction(
      (el) => el.latestData?.exceptionsChecked === null && el.latestErrors.length === 0,
      handle,
    );
    await form.evaluate((el) => {
      el.config = { separateReadonlyFromDisabled: true };
      el.readonly = true;
    });
    await attemptReadonlyToggle(required);
    await waitForState(required, { checked: true, status: 'Set to null' });
    await receivedValue(handle, 'exceptionsChecked', null);
  } finally {
    await handle?.dispose();
    await form.evaluate((el) => el.remove());
  }
}

async function testCells(page, tag, grid = false) {
  const rows = structuredClone(cellFeedback.input.data);
  const target = cellFeedback.expected.invalidCell.row;
  rows.forEach((row, index) => {
    row.onCall = index === target ? 'false' : false;
    row.archived = index === target ? 'legacy' : null;
  });
  const array = structuredClone(cellFeedback.input.schema);
  Object.assign(array.items.properties, {
    onCall: { type: 'boolean', i18n: 'team.onCall' },
    archived: { type: 'null' },
  });
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { rows: array } },
    data: { rows },
    config: { separateReadonlyFromDisabled: true },
    locale: 'en',
    translations: { bg: { 'team.onCall.label': 'На повикване' } },
    uischema: control('rows', {
      table: true,
      ...(grid ? { variant: 'ag-grid', agGridOptions: { animateRows: false } } : {}),
      columnDefs: [
        { field: 'active', headerName: 'Account active' },
        { field: 'onCall' },
        { field: 'archived', headerName: 'Archive state' },
      ],
      cells: { onCall: { toggle: true } },
    }),
  });
  const row = grid
    ? form.locator(`.ag-center-cols-container [row-index="${target}"]`)
    : form
        .getByRole('row')
        .filter({ has: page.locator('.jsonforms-primitive-presence') })
        .nth(target);
  const cell = grid
    ? row.locator('[col-id="active"]')
    : row
        .getByRole('cell')
        .filter({ has: page.getByRole('checkbox') })
        .first();
  const active = cell.getByRole('checkbox');
  const onCall = row.getByRole('switch');
  const archived = grid
    ? row.locator('[col-id="archived"]').getByRole('checkbox')
    : row.getByRole('checkbox').nth(1);
  const handle = await form.elementHandle();
  try {
    await active.and(row.getByRole('checkbox', { name: 'Account active', exact: true })).waitFor();
    await onCall.and(row.getByRole('switch', { name: 'On Call', exact: true })).waitFor();
    await archived.and(row.getByRole('checkbox', { name: 'Archive state', exact: true })).waitFor();
    await form.evaluate((el) => (el.locale = 'bg'));
    await onCall.and(row.getByRole('switch', { name: 'На повикване', exact: true })).waitFor();
    await form.evaluate((el) => (el.locale = 'en'));
    await form.evaluate((el) => (el.readonly = true));
    for (const input of [active, onCall, archived]) await attemptReadonlyToggle(input);
    assert.deepEqual(await form.evaluate((el) => el.latestData.rows), rows);
    await form.locator('[data-jsonforms-primitive-clear]').waitFor({ state: 'detached' });
    await waitForState(active, { checked: false, mixed: true, status: 'Invalid boolean value' });
    await waitForState(onCall, { checked: false, status: 'Invalid boolean value' });
    assert.equal(await onCall.getAttribute('role'), 'switch');
    await waitForState(archived, { checked: false, mixed: true, status: 'Invalid value' });
    assert.deepEqual(await form.evaluate((el) => el.latestData.rows), rows);
    await cell.getByRole('button', { name: /Validation error:.*boolean/i }).waitFor();
    assert.equal(await row.getByRole('button', { name: /^Validation error:/i }).count(), 3);
    await form.getByText('Some items contain errors.', { exact: true }).waitFor();
    await form.evaluate((el) => (el.readonly = false));
    await active.press('Space');
    await onCall.press('Space');
    await archived.press('Space');
    await page.waitForFunction(
      ({ element, index }) =>
        element.latestData.rows[index].active === true &&
        element.latestData.rows[index].onCall === true &&
        element.latestData.rows[index].archived === null &&
        element.latestErrors.length === 0,
      { element: handle, index: target },
    );
    await clearCellValue(page, active, grid);
    if (grid) await clearCellValue(page, onCall, grid);
    await page.waitForFunction(
      ({ element, index, keys }) =>
        keys.every((key) => !Object.hasOwn(element.latestData.rows[index], key)),
      {
        element: handle,
        index: target,
        keys: grid ? ['active', 'onCall'] : ['active'],
      },
    );
    assert.deepEqual(await form.evaluate((el) => el.latestData.rows[0]), rows[0]);
  } finally {
    await handle?.dispose();
    await form.evaluate((el) => el.remove());
  }
}

async function clearCellValue(page, input, grid) {
  await input.focus();
  const clear = input
    .locator('xpath=ancestor::div[contains(@class, "jsonforms-primitive-presence")][1]')
    .getByRole('button', { name: 'Clear value', exact: true });
  await waitForClearVisibility(page, clear, true);
  if (grid) {
    await input.press('Tab');
    await clear.and(page.locator(':focus')).waitFor({ timeout: 4000 });
    await clear.press('Shift+Tab');
    await input.and(page.locator(':focus')).waitFor({ timeout: 4000 });
  }
  await activateClear(page, clear);
}

async function testDynamicBoolean(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { flags: { type: 'object', additionalProperties: { type: 'boolean' } } },
    },
    uischema: control('flags'),
    data: { flags: { 'use.legacy': true } },
  });
  const row = form.locator('[class$="-additional-properties-item-row"]').first();
  try {
    await row.getByRole('checkbox').focus();
    await activateClear(page, row.getByRole('button', { name: 'Clear value', exact: true }));
    const handle = await form.elementHandle();
    try {
      await page.waitForFunction((el) => el.latestData?.flags?.['use.legacy'] === false, handle);
      assert.deepEqual(await form.evaluate((el) => el.latestData.flags), { 'use.legacy': false });
    } finally {
      await handle?.dispose();
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testVuetifyCheckboxLayout(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { committer: { type: 'boolean' } } },
    uischema: control('committer'),
    data: {},
    mode: 'dark',
  });
  const field = state(form, 'committer');
  const checkbox = field.getByRole('checkbox', { name: 'Committer', exact: true });
  try {
    await checkbox.waitFor();
    await waitForState(checkbox, { checked: false, mixed: true, status: 'Not set' });
    const status = field.getByText('Not set', { exact: true });
    assert.ok((await status.boundingBox()).width <= 1);
    await checkbox.press('Space');
    await waitForState(checkbox, { checked: true, status: '' });
    const clear = field.getByRole('button', { name: 'Clear value', exact: true });
    await waitForClearVisibility(page, clear, true);
    assert.ok(await clear.evaluate((element) => element.matches('.v-btn')));
    const label = await field.locator('label').boundingBox();
    const button = await clear.boundingBox();
    assert.ok(Math.abs(label.y + label.height / 2 - (button.y + button.height / 2)) <= 2);
    await activateClear(page, clear);
    await waitForState(checkbox, { checked: false, mixed: true, status: 'Not set' });
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testNativePrimitivePermissions(page, tag) {
  const data = { committer: true, active: true };
  const ui = fields(
    control('committer', {
      antdv: { Checkbox: { disabled: true } },
      shadcn: { CheckboxRoot: { disabled: true } },
      vuetify: { 'v-checkbox': { disabled: true } },
    }),
    control('active', {
      toggle: true,
      antdv: { Switch: { readonly: true } },
      shadcn: { SwitchRoot: { readonly: true } },
      vuetify: { 'v-switch': { readonly: true } },
    }),
  );
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { committer: { type: 'boolean' }, active: { type: 'boolean' } },
    },
    uischema: ui,
    data,
  });
  try {
    const checkbox = form.getByRole('checkbox', { name: 'Committer', exact: true });
    const toggle = form.getByRole('switch', { name: 'Active', exact: true });
    await checkbox.waitFor();
    assert.equal(await checkbox.isDisabled(), true);
    await attemptReadonlyToggle(toggle);
    assert.deepEqual(await form.evaluate((element) => element.latestData), data);
    assert.equal(await form.getByRole('button', { name: 'Clear value' }).count(), 0);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testRequiredCheckboxAllowsFalse(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { active: { type: 'boolean' } },
      required: ['active'],
    },
    uischema: control('active', {
      antdv: { Checkbox: { required: true } },
      shadcn: { CheckboxRoot: { required: true } },
      vuetify: { 'v-checkbox': { required: true } },
    }),
    data: { active: true },
  });
  const handle = await form.elementHandle();
  try {
    const field = state(form, 'active');
    const checkbox = field.getByRole('checkbox', { name: 'Active', exact: true });
    await checkbox.waitFor();
    assert.equal(await checkbox.getAttribute('aria-required'), 'true');
    await checkbox.press('Space');
    await page.waitForFunction(
      (element) => element.latestData?.active === false && element.latestErrors.length === 0,
      handle,
    );
    assert.equal(await field.locator('input[required], [role="checkbox"][required]').count(), 0);
  } finally {
    await handle.dispose();
    await form.evaluate((element) => element.remove());
  }
}

async function testLiteralStringData(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'string' },
    uischema: { type: 'Control', scope: '#', label: 'Value' },
    data: 'plain text',
  });
  const text = form.getByRole('textbox', { name: 'Value', exact: true });
  const host = await form.elementHandle();
  try {
    assert.equal(await text.inputValue(), 'plain text');
    for (const source of ['attribute', 'property']) {
      const value = source === 'attribute' ? 'null' : 'false';
      await host.evaluate(
        (element, { source, value }) => {
          const encoded = JSON.stringify(value);
          if (source === 'attribute') element.setAttribute('data', encoded);
          else element.data = encoded;
        },
        { source, value },
      );
      await page.waitForFunction(({ element, value }) => element.latestData === value, {
        element: host,
        value,
      });
      assert.equal(await text.inputValue(), value);
    }
    await host.evaluate((element) => (element.data = null));
    await page.waitForFunction((element) => element.latestData === null, host);
    assert.equal(await text.inputValue(), '');
  } finally {
    await host.dispose();
    await form.evaluate((element) => element.remove());
  }
}

export async function testPrimitivePresence(page, tag) {
  await testLiteralStringData(page, tag);
  await testSwitch(page, tag);
  await testNativePrimitivePermissions(page, tag);
  await testRequiredCheckboxAllowsFalse(page, tag);
  await testNull(page, tag);
  await testCells(page, tag);
  await testDynamicBoolean(page, tag);
  await testCells(page, tag, true);
  if (tag.endsWith('vuetify')) {
    await testVuetifyCheckboxLayout(page, tag);
  }
}

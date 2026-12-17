import assert from 'node:assert/strict';
import data from '@chobantonov/jsonforms-extended-spec/examples/cron-control/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/cron-control/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/cron-control/uischema.json' with { type: 'json' };
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { openSelect, selectOneOf, waitForOneOfLabel } from './oneof-select.mjs';
import { mountTemplateForm } from './template-composition.mjs';
import { finishComposition, startComposition, watchReadAction } from './text.mjs';

const pickerLabel = 'Choose a schedule';
const libraryButton = '.ant-btn, [data-slot="button"], .v-btn';
const libraryInput = '.ant-input, [data-slot="input"], .v-text-field input';
const expectedErrors = [
  ['/rejected/unixFiveField', 'format'],
  ['/rejected/quartzSevenField', 'format'],
];
const controls = uischema.elements[1].elements.flatMap((category) => category.elements[0].elements);
const locateField = (form, property) => form.locator(`input[id$="${property}-input"]`);
const fieldRow = (form, property) =>
  form.locator(
    `:is(.jsonforms-input-adornment-frame, .v-input):has(input[id$="${property}-input"])`,
  );
const pickerOf = (form) => form.getByRole('group', { name: pickerLabel, exact: true });
const pickerClear = (picker, label) => picker.getByRole('button', { name: label, exact: true });

export async function clearPickerField(picker, field, label) {
  const clear = pickerClear(picker, label);
  await field.focus();
  await waitForClearVisibility(picker.page(), clear, true);
  await activateClear(picker.page(), clear);
  await clear.waitFor({ state: 'detached' });
}

async function open(picker, row) {
  await row.getByRole('button', { name: pickerLabel, exact: true }).click();
  await picker.waitFor();
  const panel = await picker.elementHandle();
  try {
    // The popup can become visible before the native overlay finishes positioning it.
    await picker.page().waitForFunction((element) => {
      const { left, right, width } = element.getBoundingClientRect();
      return width > 0 && left >= 0 && right <= window.innerWidth + 1;
    }, panel);
  } finally {
    await panel.dispose();
  }
}

async function close(picker, label) {
  await picker
    .getByRole('button', { name: label, exact: true })
    .and(picker.locator(libraryButton))
    .click();
  await picker.waitFor({ state: 'hidden' });
}

export async function chooseHour(picker, hours) {
  const hour = picker.getByRole('combobox', { name: 'Hour', exact: true });
  const page = picker.page();
  const trigger = await hour.elementHandle();
  try {
    const option = await openSelect(page, hour);
    // When the native select portals its options, its trigger can briefly
    // fall outside the active accessibility tree.
    await page.waitForFunction((node) => node.getAttribute('aria-expanded') === 'true', trigger);
    const search = hour.and(picker.locator('input:not([readonly])'));
    const searchable = (await search.count()) > 0;
    for (const value of hours) {
      if (searchable) await search.fill(value);
      await option(value).click({ timeout: 4000 });
    }
    await page.keyboard.press('Escape');
    await hour.and(picker.locator('[aria-expanded="false"]')).waitFor({ timeout: 4000 });
  } finally {
    await trigger.dispose();
  }
}

async function testPublishedExample(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    data,
    config: { separateReadonlyFromDisabled: true },
    uischema: {
      type: 'VerticalLayout',
      elements: controls.map((element) =>
        element.scope?.endsWith('/stockSync')
          ? {
              ...element,
              options: {
                ...element.options,
                antdv: { Input: { disabled: false, readonly: false } },
                shadcn: { input: { disabled: false, readonly: false } },
                vuetify: { 'v-text-field': { disabled: false, readonly: false } },
              },
            }
          : element,
      ),
    },
  });
  const picker = pickerOf(form);
  const stock = locateField(form, 'stockSync');
  const unset = locateField(form, 'unset');
  const monthEnd = locateField(form, 'monthEndReport');
  const handle = await form.elementHandle();
  try {
    await stock.waitFor();
    await page.waitForFunction((element) => element.latestErrors?.length === 2, handle);
    assert.deepEqual(
      await form.evaluate((element) =>
        element.latestErrors.map(({ instancePath, keyword }) => [instancePath, keyword]),
      ),
      expectedErrors,
    );
    assert.equal(
      await form.evaluate((element) => element.latestValidity.additionalErrors.length),
      0,
    );

    await open(picker, fieldRow(form, 'stockSync'));
    await waitForOneOfLabel(picker, 'Hourly');
    const expression = picker.getByRole('textbox', { name: 'Expression' });
    const clearExpression = pickerClear(picker, 'Clear value: Expression');
    await page.mouse.move(0, 0);
    await waitForClearVisibility(page, clearExpression, false);
    await clearPickerField(
      picker,
      picker.getByRole('combobox', { name: 'Minute', exact: true }),
      'Every: Minute',
    );
    assert.equal(await expression.inputValue(), '0 * * * * *');
    await clearPickerField(picker, expression, 'Clear value: Expression');
    assert.equal(await expression.inputValue(), '');
    assert.equal(await stock.inputValue(), '0 0/15 * * * *');
    await close(picker, 'Cancel');
    await open(picker, fieldRow(form, 'stockSync'));
    assert.equal(await expression.inputValue(), '0 0/15 * * * *');
    await close(picker, 'Apply');
    assert.equal(await stock.inputValue(), '0 0/15 * * * *');
    await open(picker, fieldRow(form, 'monthEndReport'));
    const advanced = picker.getByRole('textbox', { name: 'Day of month' });
    assert.equal(await advanced.inputValue(), 'L');
    await clearPickerField(picker, advanced, 'Clear value: Day of month');
    assert.equal(await expression.inputValue(), '0 0 23 * * ?');
    await picker
      .getByRole('combobox', { name: 'Day of month' })
      .and(page.locator(':focus'))
      .waitFor({ timeout: 4000 });
    await close(picker, 'Cancel');
    assert.equal(await monthEnd.inputValue(), '0 0 23 L * ?');

    const row = fieldRow(form, 'unset');
    await open(picker, row);
    const repeats = picker.getByRole('combobox', { name: 'Repeats' });
    await repeats.waitFor();
    assert.equal(await clearExpression.count(), 0);
    assert.equal(await picker.getByRole('combobox', { name: 'Hour', exact: true }).count(), 0);
    await selectOneOf(page, repeats, 'Yearly');
    assert.equal(await expression.inputValue(), '');
    await close(picker, 'Apply');
    assert.equal(await unset.inputValue(), '');

    await open(picker, row);
    await selectOneOf(page, repeats, 'Daily');
    await chooseHour(picker, ['9', '17']);
    assert.equal(await expression.inputValue(), '0 0 9,17 * * *');
    assert.equal(await unset.inputValue(), '');
    await chooseHour(picker, ['9', '17']);
    assert.equal(await expression.inputValue(), '0 0 * * * *');
    await close(picker, 'Cancel');
    assert.equal(await unset.inputValue(), '');

    await open(picker, row);
    await selectOneOf(page, repeats, 'Daily');
    await chooseHour(picker, ['9']);
    assert.equal(await expression.inputValue(), '0 0 9 * * *');
    await close(picker, 'Apply');
    assert.equal(await unset.inputValue(), '0 0 9 * * *');
    const clear = row.getByRole('button', { name: 'Clear value', exact: true });
    await page.mouse.move(0, 0);
    await form.locator('input').first().focus();
    await waitForClearVisibility(page, clear, false);
    await unset.focus();
    await activateClear(page, clear);
    await unset.and(page.locator(':focus')).waitFor();
    await page.waitForFunction(
      (element) => !Object.hasOwn(element.latestData.selectedByUiSchema, 'unset'),
      handle,
    );
    assert.equal(await unset.inputValue(), '');
    await unset.fill('@reboot');
    await unset.press('Tab');
    await form.getByText('Enter six fields:', { exact: false }).first().waitFor();
    await page.waitForFunction(
      (element) => element.latestData.selectedByUiSchema.unset === '@reboot',
      handle,
    );
    assert.equal(
      await form.evaluate((element) => element.latestErrors.length),
      expectedErrors.length,
    );
    await inspectReadonlyCron(form, picker, stock);
    await open(picker, fieldRow(form, 'stockSync'));
    await clearPickerField(picker, expression, 'Clear value: Expression');
    await close(picker, 'Apply');
    assert.equal(await stock.inputValue(), '');
  } finally {
    await handle?.dispose();
    await form.evaluate((element) => element.remove());
  }
}

async function inspectReadonlyCron(form, picker, field) {
  const row = fieldRow(form, 'stockSync');
  const stored = await field.inputValue();
  const storedData = await form.evaluate((el) => el.latestData);
  const expression = picker.getByRole('textbox', { name: 'Expression' });
  await open(picker, row);
  await expression.fill('0 0 9 * * *');
  assert.notEqual(await expression.inputValue(), stored);
  await form.evaluate((el) => (el.readonly = true));
  await picker.waitFor({ state: 'hidden', timeout: 5000 });
  await field.and(form.page().locator(':focus')).waitFor({ timeout: 5000 });
  assert.equal(await field.isEnabled(), true);
  assert.equal(await field.isEditable(), false);
  await field.press('Backspace');
  await field.press('9');
  assert.equal(await field.inputValue(), stored);
  assert.deepEqual(await form.evaluate((el) => el.latestData), storedData);
  assert.ok(await row.getByRole('button', { name: pickerLabel, exact: true }).isDisabled());
  assert.equal(await row.getByRole('button', { name: 'Clear value', exact: true }).count(), 0);
  await form.evaluate((el) => (el.readonly = false));
  await open(picker, row);
  assert.equal(await expression.inputValue(), stored);
  await close(picker, 'Cancel');

  await form.evaluate((el) => {
    function revokeOnPending({ detail }) {
      if (!(Array.isArray(detail) ? detail[0] : detail).pending) return;
      el.removeEventListener('validity-change', revokeOnPending);
      el.readonly = true;
    }
    el.addEventListener('validity-change', revokeOnPending);
  });
  await field.fill('0 0 9 * * *');
  await field.and(row.locator('[readonly]')).waitFor();
  assert.equal(await field.inputValue(), stored);
  assert.deepEqual(await form.evaluate((el) => el.latestData), storedData);
  assert.equal(await form.evaluate((el) => el.latestValidity.pending), false);
  await form.evaluate((el) => (el.readonly = false));
  await field.and(row.locator('input:not([readonly])')).waitFor();
}

async function testTextAndLivePicker(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { schedule: { type: 'string', format: 'cron' } } },
    uischema: {
      type: 'Control',
      scope: '#/properties/schedule',
      options: { showActions: false, startAdornment: 'Run', endAdornment: 'UTC' },
    },
    data: { schedule: '@daily' },
  });
  const field = locateField(form, 'schedule');
  const picker = pickerOf(form);
  const row = fieldRow(form, 'schedule');
  const handle = await form.elementHandle();
  try {
    assert.equal(await field.inputValue(), '@daily');
    await form.getByText('Run', { exact: true }).waitFor();
    await form.getByText('UTC', { exact: true }).waitFor();
    await open(picker, row);
    assert.equal(await picker.getByRole('textbox', { name: 'Expression' }).inputValue(), '@daily');
    assert.equal(await picker.getByRole('button', { name: 'Apply', exact: true }).count(), 0);
    await chooseHour(picker, ['9']);
    await page.waitForFunction(
      (element) => element.latestData?.schedule === '0 0 0,9 * * *',
      handle,
    );
    const expression = picker.getByRole('textbox', { name: 'Expression' });
    await clearPickerField(picker, expression, 'Clear value: Expression');
    await page.waitForFunction((element) => !Object.hasOwn(element.latestData, 'schedule'), handle);
    assert.equal(await expression.inputValue(), '');

    await form.evaluate((element) => {
      element.data = { schedule: '@weekly' };
    });
    await picker.waitFor({ state: 'hidden' });
    assert.equal(await field.inputValue(), '@weekly');
    await field.fill('0 9 * * *');
    await field.press('Tab');
    await page.waitForFunction(
      (element) => element.latestErrors?.[0]?.params.format === 'cron',
      handle,
    );
    assert.equal(await form.evaluate((element) => element.latestData.schedule), '0 9 * * *');
    assert.equal(await field.inputValue(), '0 9 * * *');
    await form.evaluate((element) => {
      element.readonly = true;
    });
    const trigger = row.getByRole('button', { name: pickerLabel, exact: true });
    await trigger.waitFor();
    assert.equal(await trigger.isDisabled(), true);
    assert.equal(await field.isDisabled(), true);
    assert.equal(await row.getByRole('button', { name: 'Clear value', exact: true }).count(), 0);
  } finally {
    await handle?.dispose();
    await form.evaluate((element) => element.remove());
  }
}

export async function testCronControl(page, tag) {
  const viewport = page.viewportSize();
  try {
    await page.setViewportSize({ width: 420, height: 880 });
    await testPublishedExample(page, tag);
    await testTextAndLivePicker(page, tag);
    await testCronComposition(page, tag);
    await testAdvancedCronComposition(page, tag);
  } finally {
    await page.setViewportSize(viewport);
  }
}

function mountCronWithReadAction(page, tag, initial) {
  return mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { schedule: { type: 'string', format: 'cron' } } },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/schedule' },
        { type: 'Button', action: 'readCron', label: 'Read current data' },
      ],
    },
    data: { schedule: initial },
  });
}

async function testAdvancedCronComposition(page, tag) {
  const initial = '0 0 23 L * ?';
  const form = await mountCronWithReadAction(page, tag, initial);
  const row = fieldRow(form, 'schedule');
  const picker = pickerOf(form);
  const read = await watchReadAction(form);
  const advanced = picker.getByRole('textbox', { name: 'Day of month' });
  const apply = picker.getByRole('button', { name: 'Apply', exact: true });
  try {
    await open(picker, row);
    await advanced.and(picker.locator(libraryInput)).waitFor();
    assert.equal(await advanced.inputValue(), 'L');
    await startComposition(advanced, '10');
    assert.equal(await advanced.count(), 1);
    assert.equal(await advanced.inputValue(), '10');
    assert.equal(await apply.isDisabled(), true);
    assert.equal(await picker.getByRole('textbox', { name: 'Expression' }).inputValue(), initial);
    await read.expectBlocked();

    await finishComposition(advanced, '15W');
    assert.equal(await advanced.inputValue(), '15W');
    assert.deepEqual(await form.evaluate((el) => el.latestData), { schedule: initial });
    await close(picker, 'Apply');
    await read.expectData({ schedule: '0 0 23 15W * ?' });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testCronComposition(page, tag) {
  const form = await mountCronWithReadAction(page, tag, '@daily');
  const field = locateField(form, 'schedule');
  const row = fieldRow(form, 'schedule');
  const picker = pickerOf(form);
  const read = await watchReadAction(form);
  const readWithoutBlur = () =>
    read.button.evaluate(async (button) => {
      button.click();
      await new Promise(requestAnimationFrame);
    });
  try {
    await startComposition(field, '@weekly');
    await readWithoutBlur();
    assert.equal(await read.received(), undefined);
    await finishComposition(field, '@monthly');
    await readWithoutBlur();
    assert.deepEqual(await read.received(), { schedule: '@monthly' });

    await open(picker, row);
    const expression = picker.getByRole('textbox', { name: 'Expression' });
    await expression.and(picker.locator(libraryInput)).waitFor();
    const apply = picker.getByRole('button', { name: 'Apply', exact: true });
    await expression.fill('@broken');
    const error = picker.getByRole('alert');
    await error.waitFor();
    assert.equal(await expression.getAttribute('aria-invalid'), 'true');
    assert.equal(await expression.getAttribute('aria-describedby'), await error.getAttribute('id'));
    assert.ok(await apply.isDisabled());
    await expression.fill('@monthly');
    await error.waitFor({ state: 'hidden' });
    await startComposition(expression, '@daily');
    assert.equal(await apply.isDisabled(), true);
    await finishComposition(expression, '@weekly');
    await readWithoutBlur();
    assert.deepEqual(await read.received(), { schedule: '@monthly' });
    await close(picker, 'Apply');
    await read.expectData({ schedule: '@weekly' });

    await open(picker, row);
    await startComposition(expression, '@hourly');
    await pickerClear(picker, 'Clear value: Expression').click();
    await finishComposition(expression, '@daily');
    assert.equal(await expression.inputValue(), '');
    await close(picker, 'Cancel');
    await read.expectData({ schedule: '@weekly' });

    await startComposition(field, '@hourly');
    await row.getByRole('button', { name: 'Clear value', exact: true }).click();
    await finishComposition(field, '@daily');
    assert.equal(await field.inputValue(), '');
    await read.expectData({});
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

import assert from 'node:assert/strict';
import data from '@chobantonov/jsonforms-extended-spec/examples/cron-control/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/cron-control/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/cron-control/uischema.json' with { type: 'json' };
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const pickerLabel = 'Choose a schedule';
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
  await picker.getByRole('button', { name: label, exact: true }).click();
  await picker.waitFor({ state: 'hidden' });
}

async function chooseHour(picker, hours) {
  const hour = picker.locator('details:has(> summary[aria-label="Hour"])');
  await hour.locator('summary').click();
  for (const value of hours) await hour.getByRole('checkbox', { name: value, exact: true }).check();
  await hour.locator('summary').click();
}

async function testPublishedExample(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    data,
    uischema: { type: 'VerticalLayout', elements: controls },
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
    assert.equal(await picker.getByRole('combobox', { name: 'Repeats' }).inputValue(), 'hour');
    await close(picker, 'Apply');
    assert.equal(await stock.inputValue(), '0 0/15 * * * *');

    await open(picker, fieldRow(form, 'monthEndReport'));
    assert.equal(await picker.getByRole('textbox', { name: 'Day of month' }).inputValue(), 'L');
    await close(picker, 'Cancel');
    assert.equal(await monthEnd.inputValue(), '0 0 23 L * ?');

    const row = fieldRow(form, 'unset');
    await open(picker, row);
    const repeats = picker.getByRole('combobox', { name: 'Repeats' });
    const expression = picker.getByRole('textbox', { name: 'Expression' });
    assert.equal(await repeats.inputValue(), '');
    assert.equal(await picker.locator('details').count(), 0);
    await repeats.selectOption('year');
    assert.equal(await expression.inputValue(), '');
    await close(picker, 'Apply');
    assert.equal(await unset.inputValue(), '');

    await open(picker, row);
    await repeats.selectOption('day');
    await chooseHour(picker, ['9', '17']);
    assert.equal(await expression.inputValue(), '0 0 9,17 * * *');
    assert.equal(await unset.inputValue(), '');
    await close(picker, 'Cancel');
    assert.equal(await unset.inputValue(), '');

    await open(picker, row);
    await repeats.selectOption('day');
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
  } finally {
    await handle?.dispose();
    await form.evaluate((element) => element.remove());
  }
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
  } finally {
    await page.setViewportSize(viewport);
  }
}

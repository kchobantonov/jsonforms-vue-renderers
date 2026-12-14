import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { activateClear } from './clear-button.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const outerEdges = behavior.find((vector) => vector.id === 'adornment-outer-edge-native-controls');
const textLike = behavior.find((vector) => vector.id === 'adornment-text-like-variant-coverage');

const cases = [
  ['date', '2026-10-21', '2026-10-22', { dateFormat: 'YYYY-MM-DD' }],
  [
    'date-time',
    '2026-10-21T09:30:00Z',
    '2026-10-21T11:20:00Z',
    {
      dateTimeFormat: 'YYYY-MM-DD HH:mm:ss',
      dateTimeSaveFormat: 'YYYY-MM-DDTHH:mm:ss[Z]',
      showActions: true,
      okLabel: 'Apply date and time',
    },
    '2026-10-21 11:20:00',
  ],
  [
    'time',
    '09:30:00Z',
    '11:20:00Z',
    { timeFormat: 'HH:mm:ss', timeSaveFormat: 'HH:mm:ss[Z]' },
    '11:20:00',
  ],
  ['duration', 'PT1H', 'PT2H', { showActions: true }],
  ['color', '#123456', '#223344', { colorSaveFormat: 'hex' }],
];

const temporalLabel = {
  date: 'Choose date',
  'date-time': 'Choose date and time',
  time: 'Choose time',
};
const temporalPanel = {
  antdv: '.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)',
  shadcn: '.jsonforms-shadcn-temporal-popover',
  vuetify: '.v-overlay--active',
};

function pickerTrigger(form, family, format) {
  if (format === 'duration')
    return form.getByRole('button', { name: 'Choose duration', exact: true });
  if (format === 'color') return form.locator('.jsonforms-color-trigger');
  if (family === 'antdv') return form.locator('.ant-picker-suffix');
  if (family === 'vuetify') return form.locator('.v-field__prepend-inner .v-icon');
  return form.getByRole('button', { name: temporalLabel[format], exact: true });
}

async function openAndClosePicker(form, field, trigger, family, format) {
  if (family === 'antdv' && format in temporalLabel) await field.click();
  else await trigger.click();
  if (format === 'duration') {
    const picker = form.getByRole('group', { name: 'Choose duration', exact: true });
    await picker.waitFor();
    await picker.getByRole('button', { name: 'Cancel', exact: true }).click();
    await picker.waitFor({ state: 'hidden' });
  } else if (format === 'color') {
    const picker = form.getByRole('dialog', { name: 'Choose a color' });
    await picker.waitFor();
    await picker.getByRole('button', { name: 'Close', exact: true }).click();
    await picker.waitFor({ state: 'hidden' });
  } else {
    const picker = form.locator(temporalPanel[family]).first();
    await picker.waitFor();
    await field.press('Escape');
    // A click outside also closes native menus that do not retain input focus.
    await form.getByText('Click outside the picker', { exact: true }).click();
    await picker.waitFor({ state: 'hidden' });
  }
}

async function verifyPicker(page, tag, [format, initial, saved, options, typed = saved]) {
  const family = tag.split('-').at(-1);
  const adornments = format === 'date-time' ? outerEdges.input.options : textLike.input.options;
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { value: { type: 'string', format } } },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        {
          type: 'Control',
          scope: '#/properties/value',
          options: { ...options, ...adornments, placeholder: 'Enter a value' },
        },
        { type: 'Label', text: 'Click outside the picker' },
      ],
    },
    data: { value: initial },
  });
  const field = form.getByPlaceholder('Enter a value');
  const start = form.locator('[data-adornment-group="start"]');
  const end = form.getByRole('img', { name: 'Help', exact: true });
  const trigger = pickerTrigger(form, family, format);
  const handle = await form.elementHandle();
  try {
    await end.waitFor();
    assert.ok(await end.evaluate((el) => el.checkVisibility({ opacityProperty: true })));
    const resting = await field.boundingBox();
    await field.focus();
    const boxes = await Promise.all([start, field, trigger, end].map((item) => item.boundingBox()));
    assert.ok(Math.abs(resting.x - boxes[1].x) <= 1);
    assertLayout(boxes, format, family);
    await openAndClosePicker(form, field, trigger, family, format);
    assert.deepEqual(await form.evaluate((el) => el.latestData), { value: initial });

    await field.fill(typed);
    await form.getByText('Click outside the picker', { exact: true }).click();
    await page.waitForFunction(({ element, value }) => element.latestData?.value === value, {
      element: handle,
      value: saved,
    });

    await field.focus();
    if (format === 'color') {
      await trigger.click();
      await form.getByRole('button', { name: 'Clear color', exact: true }).click();
    } else {
      const clear = form.getByRole('button', {
        name: format === 'duration' ? 'Clear duration' : 'Clear value',
        exact: true,
      });
      const clearBox = await clear.boundingBox();
      assert.ok(clearBox.x + clearBox.width <= boxes[3].x + 1);
      await activateClear(page, clear);
      assert.equal(await field.inputValue(), '');
      await end.waitFor();
    }
    await page.waitForFunction((element) => element.latestData?.value === undefined, handle);
  } catch (cause) {
    throw new Error(`${tag}: ${format} adornment interaction`, { cause });
  } finally {
    await handle?.dispose();
    await form.evaluate((el) => el.remove());
  }
}

function assertLayout([start, input, trigger, end], format, family) {
  assert.ok(start.x + start.width <= Math.min(input.x, trigger.x) + 1);
  assert.ok(trigger.x + trigger.width <= end.x + 1);
  // Ant Design date and time keep their native trailing picker icon.
  if (family === 'antdv' && format in temporalLabel) assert.ok(trigger.x > input.x);
  else assert.ok(trigger.x < input.x + input.width / 2);
}

export async function testPickerAdornments(page, tag) {
  const viewport = page.viewportSize();
  try {
    await page.setViewportSize({ width: 420, height: 875 });
    for (const fixture of cases) await verifyPicker(page, tag, fixture);
  } finally {
    await page.setViewportSize(viewport);
  }
}

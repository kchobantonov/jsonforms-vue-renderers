import assert from 'node:assert/strict';
import { finishComposition, startComposition } from './text.mjs';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { assertValidFormData, mountTemplateForm } from './template-composition.mjs';

const originalText = behavior.find(({ id }) => id === 'native-input-original-text');

export async function testTemporalFormatApplicability(page, tag) {
  const formats = ['date', 'date-time', 'time'];
  const fields = ['a', 'b', 'c'];
  const quantity = { $ref: '#/definitions/quantity' };
  const properties = Object.fromEntries(fields.map((key) => [key, quantity]));
  const conflicts = [
    ['day', 'date', 'date-time', '2026-10-21'],
    ['moment', 'date-time', 'time', '2026-10-21T09:30:00Z'],
    ['clock', 'time', 'color', '09:30:00Z'],
    ['secret', 'date', 'password', '2026-10-21'],
  ];
  const stringData = Object.fromEntries(conflicts.map(([key, , , value]) => [key, value]));
  const data = { ...stringData, a: 17, b: 18, c: 19, rows: [{ a: 20, b: 21, c: 22 }] };
  const options = (format, placeholder) => ({ format, placeholder });
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      definitions: { quantity: { type: 'integer' } },
      properties: {
        ...properties,
        ...Object.fromEntries(conflicts.map(([key, format]) => [key, { type: 'string', format }])),
        rows: { type: 'array', items: { type: 'object', properties } },
      },
    },
    data,
    uischema: {
      type: 'VerticalLayout',
      elements: [
        ...fields.map((key, index) => ({
          type: 'Control',
          scope: `#/properties/${key}`,
          options: options(formats[index], `Quantity ${key}`),
        })),
        ...conflicts.map(([key, , format]) => ({
          type: 'Control',
          scope: `#/properties/${key}`,
          options: {
            ...options(format, `Format conflict ${key}`),
            dateFormat: 'YYYY-MM-DD',
            dateTimeFormat: 'YYYY-MM-DD HH:mm',
            timeFormat: 'HH:mm',
          },
        })),
        {
          type: 'Control',
          scope: '#/properties/rows',
          options: {
            table: true,
            cells: Object.fromEntries(
              fields.map((key, index) => [key, options(formats[index], `Cell ${key}`)]),
            ),
          },
        },
      ],
    },
  });
  try {
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);
    for (const [index, key] of fields.entries()) {
      for (const [prefix, current, updated] of [
        ['Quantity', data[key], 31 + index],
        ['Cell', data.rows[0][key], 41 + index],
      ]) {
        const input = form.getByPlaceholder(`${prefix} ${key}`, { exact: true });
        assert.equal(await input.inputValue(), String(current));
        await input.fill(String(updated));
        await input.press('Tab');
      }
    }
    const conflict = (key) => form.getByPlaceholder(`Format conflict ${key}`, { exact: true });
    assert.equal(await conflict('day').inputValue(), stringData.day);
    assert.match(await conflict('moment').inputValue(), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    assert.match(await conflict('clock').inputValue(), /^\d{2}:\d{2}$/);
    assert.equal(await conflict('secret').getAttribute('type'), 'password');
    await assertValidFormData(form, {
      ...stringData,
      a: 31,
      b: 32,
      c: 33,
      rows: [{ a: 41, b: 42, c: 43 }],
    });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testTemporalSaveFormats(page, tag) {
  const data = {
    date: '2026-10-21',
    time: '09:30:00Z',
    timestamp: '2026-10-21T09:30:00Z',
    month: '2026-10',
  };
  const schema = {
    type: 'object',
    properties: {
      date: { type: 'string', format: 'date' },
      time: { type: 'string', format: 'time' },
      timestamp: { type: 'string', format: 'date-time' },
      month: { type: 'string' },
    },
  };
  const control = (key, options) => ({ type: 'Control', scope: `#/properties/${key}`, options });
  const month = control('month', {
    format: 'date',
    dateFormat: 'YYYY-MM',
    dateSaveFormat: 'YYYY-MM',
    placeholder: 'Billing month',
  });
  const uischema = {
    type: 'VerticalLayout',
    elements: [
      control('date', { dateSaveFormat: 'YYYY-MM' }),
      control('time', { timeSaveFormat: 'HH:mm' }),
      control('timestamp', { dateTimeSaveFormat: 'YYYY-MM-DDTHH:mm:ss' }),
      month,
    ],
  };
  const form = await mountTemplateForm(page, tag, { schema, uischema, data });
  try {
    const field = form.getByPlaceholder('Billing month');
    await field.waitFor();
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1)?.diagnostics.length === 3,
      tag,
      { timeout: 3000 },
    );
    const warnings = await form.evaluate((el) => el.diagnostics);
    assert.deepEqual(warnings, Array(3).fill('temporal.saveFormatInvalid'));
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);

    if (tag.endsWith('-antdv')) await field.click();
    await field.fill('2026-11', { timeout: 3000 });
    await field.press('Tab');
    assert.deepEqual(await form.evaluate((el) => el.latestData), { ...data, month: '2026-11' });
    assert.deepEqual(await form.evaluate((el) => el.diagnostics), warnings);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testVariableWidthMonths(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'string', format: 'date' },
    data: '2026-01-05',
    uischema: {
      type: 'Control',
      scope: '#',
      options: { dateFormat: 'M/D/YYYY', placeholder: 'Month and date', mask: true },
    },
  });
  const field = form.getByPlaceholder('Month and date');
  try {
    await field.waitFor();
    for (let month = 2; month <= 12; month++) {
      const authored = `${month}/5/2026`;
      if (tag.endsWith('-antdv')) await field.click();
      if (month === 2 || month === 9) {
        await field.press('ControlOrMeta+a');
        await field.pressSequentially(authored);
      } else {
        await field.fill(authored);
      }
      await field.press('Tab');
      const displayed = await field.inputValue();
      assert.equal(
        displayed === authored,
        originalText.expected.validMonthDigitsRetained,
        `Typed ${authored}, saw ${displayed}`,
      );
      assert.equal(
        await form.evaluate((el) => el.latestData),
        `2026-${String(month).padStart(2, '0')}-05`,
      );
    }
    if (tag.endsWith('-antdv')) await field.click();
    await field.fill('2/31/2026');
    await field.press('Tab');
    const displayed = await field.inputValue();
    assert.equal(
      displayed === '2/31/2026',
      originalText.expected.impossibleDateNotNormalized,
      `Typed 2/31/2026, saw ${displayed}`,
    );
    assert.equal(await form.evaluate((el) => el.latestData), '2026-12-05');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function mountDate(page, tag, restrict, table = false, mask = false, views, showActions) {
  await page.evaluate(
    ({ tag, restrict, table, mask, views, showActions }) => {
      const form = document.createElement(tag);
      form.schema = {
        type: 'object',
        properties: {
          booking: {
            type: 'object',
            properties: {
              from: { type: 'string', format: 'date' },
              to: {
                type: 'string',
                format: 'date',
                formatMinimum: { $data: '1/from' },
                formatExclusiveMinimum: '2026-10-19',
                formatMaximum: '2026-10-23',
              },
            },
          },
        },
      };
      form.uischema = {
        type: 'VerticalLayout',
        elements: [
          {
            type: 'Control',
            scope: '#/properties/booking/properties/to',
            options: {
              dateFormat: 'YYYY-MM-DD',
              placeholder: 'Booking date',
              mask,
              restrict,
              views,
              showActions,
              okLabel: 'Apply date',
              cancelLabel: 'Discard date',
            },
          },
          { type: 'Button', label: 'Read booking date', action: 'readBookingDate' },
        ],
      };
      form.data = { booking: { from: '2026-10-18', to: '2026-10-21' } };
      if (table) {
        form.schema = { type: 'array', items: form.schema.properties.booking };
        form.uischema = {
          type: 'Control',
          scope: '#',
          options: {
            table: true,
            ...(tag.endsWith('vuetify') && table !== 'plain'
              ? { variant: 'ag-grid', agGridOptions: { animateRows: false } }
              : {}),
            cells: { to: form.uischema.elements[0].options },
          },
        };
        form.data = [form.data.booking];
      }
      form.dateActions = [];
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        form.dateChange = change;
      });
      form.addEventListener('handle-action', ({ detail }) => {
        const [action] = Array.isArray(detail) ? detail : [detail];
        form.dateActions.push(action.context.data.booking.to);
      });
      document.body.append(form);
    },
    { tag, restrict, table, mask, views, showActions },
  );
  const form = page.locator(tag).last();
  const field = form.getByPlaceholder('Booking date');
  await field.waitFor();
  return { form, field };
}

function calendarDate(form, tag, date) {
  if (tag.endsWith('antdv')) return form.locator(`td[title="${date}"]`);
  if (tag.endsWith('shadcn'))
    return form.locator(`[data-reka-calendar-cell-trigger][data-value="${date}"]`);
  return form.locator(`button[id$="-day-${date}"]`);
}

async function openCalendar(form, field, tag) {
  if (tag.endsWith('vuetify')) {
    await vuetifyCalendarTrigger(field).click();
  } else if (tag.endsWith('antdv')) {
    await field.click();
  } else {
    await form.getByRole('button', { name: 'Choose date' }).click();
  }
}

function vuetifyCalendarTrigger(field) {
  return field
    .locator(
      'xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " v-input ")][1]',
    )
    .getByRole('button', { name: 'Choose date', exact: true });
}

async function isDateDisabled(locator) {
  await locator.waitFor({ timeout: 5000 });
  return (
    (await locator.isDisabled()) ||
    locator.evaluate((cell) => cell.classList.contains('ant-picker-cell-disabled'))
  );
}

export async function testLiteralDateBounds(page, tag) {
  await testEncodedTemporalReference(page, tag);
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        limit: { type: 'string', format: 'date' },
        limitEnd: { type: 'string', format: 'date' },
      },
      definitions: {
        'booking minimum/~': { format: 'date', formatMinimum: { $data: '1/limit' } },
      },
      patternProperties: {
        '^booking\\.date$': {
          allOf: [
            { type: 'string', format: 'date' },
            { $ref: '#/definitions/booking%20minimum~1~0' },
            { format: 'date', formatMaximum: { $data: '/limitEnd' } },
          ],
        },
      },
      additionalProperties: true,
    },
    uischema: { type: 'Control', scope: '#', options: { restrict: true } },
    data: { limit: '2026-10-20', limitEnd: '2026-10-23', 'booking.date': '2026-10-21' },
  });
  try {
    const row = form.locator('[class$="-additional-properties-item-row"]').filter({
      has: page.getByRole('textbox', { name: 'booking.date', exact: true }),
    });
    const field = row.getByRole('textbox', { name: 'booking.date', exact: true });
    await field.waitFor({ timeout: 5000 });
    await openCalendar(row, field, tag);
    const day = (suffix) => calendarDate(form, tag, '2026-10-' + suffix);
    assert.equal(await isDateDisabled(day('19')), true);
    assert.equal(await isDateDisabled(day('23')), false);
    assert.equal(await isDateDisabled(day('24')), true);
    await form.evaluate((el) => {
      el.data = { ...el.data, limit: '2026-10-22', limitEnd: '2026-10-22' };
    });
    assert.equal(await isDateDisabled(day('21')), true);
    assert.equal(await isDateDisabled(day('23')), true);
    await day('22').click();
    await assertValidFormData(form, {
      limit: '2026-10-22',
      limitEnd: '2026-10-22',
      'booking.date': '2026-10-22',
    });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testEncodedTemporalReference(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { from: { type: 'string', format: 'date' } },
      definitions: {
        'date bound/~': { type: 'string', format: 'date', formatMinimum: { $data: '2/from' } },
      },
      patternProperties: {
        '^booking\\.period$': {
          type: 'object',
          properties: { end: { $ref: '#/definitions/date%20bound~1~0' } },
        },
      },
    },
    uischema: { type: 'Control', scope: '#', options: { restrict: true } },
    data: { from: '2026-10-20', 'booking.period': { end: '2026-10-21' } },
  });
  const endInput = page.getByRole('textbox', { name: 'End', exact: true });
  const row = form.locator('[class$="-additional-properties-item-row"]').filter({ has: endInput });
  const field = row.getByRole('textbox', { name: 'End', exact: true });
  try {
    await field.waitFor({ timeout: 5000 });
    await openCalendar(row, field, tag);
    assert.equal(await isDateDisabled(calendarDate(form, tag, '2026-10-19')), true);
    await form.evaluate((el) => (el.data = { ...el.data, from: '2026-10-23' }));
    assert.equal(await isDateDisabled(calendarDate(form, tag, '2026-10-22')), true);
    await calendarDate(form, tag, '2026-10-23').click();
    const result = await form.evaluate((el) => ({
      end: el.latestData['booking.period'].end,
      errors: el.latestErrors,
    }));
    assert.deepEqual(result, { end: '2026-10-23', errors: [] });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testDateDraft(form, field) {
  const action = form.getByRole('button', { name: 'Read booking date' });
  await assertInvalidDateDraft(field);
  await form.getByText('Enter a valid date.', { exact: true }).waitFor();
  assert.equal(await form.evaluate((el) => el.dateChange.data.booking.to), '2026-10-22');
  await action.evaluate(async (el) => {
    el.click();
    await new Promise(requestAnimationFrame);
  });
  assert.deepEqual(await form.evaluate((el) => el.dateActions), []);
  await field.fill('2026-10-20');
  assert.equal(await form.evaluate((el) => el.dateChange.data.booking.to), '2026-10-20');
  assert.ok(
    await form.evaluate((el) =>
      el.dateChange.errors.some(({ keyword }) => keyword === 'formatMinimum'),
    ),
  );
}

async function testDateComposition(page, form, field) {
  await startComposition(field, '未完成');
  const action = form.getByRole('button', { name: 'Read booking date' });
  await action.evaluate(async (el) => {
    el.click();
    await new Promise(requestAnimationFrame);
  });
  assert.equal(await field.inputValue(), '未完成');
  assert.notEqual(await field.getAttribute('aria-invalid'), 'true');
  assert.equal(await form.evaluate((el) => el.dateChange.data.booking.to), '2026-10-22');
  assert.deepEqual(await form.evaluate((el) => el.dateActions), []);

  await finishComposition(field, '2026-10-23');
  await page.waitForFunction(
    (element) => element.dateChange?.data.booking.to === '2026-10-23',
    await form.elementHandle(),
  );
  await startComposition(field, '未完成');
  await form.evaluate((element) => {
    element.data = { booking: { from: '2026-10-22', to: '2026-10-22' } };
  });
  await page.waitForFunction(
    (element) => element.dateChange?.data.booking.to === '2026-10-22',
    await form.elementHandle(),
  );
  await finishComposition(field, '2026-10-23');
  assert.equal(await field.inputValue(), '2026-10-22');
  assert.equal(await form.evaluate((el) => el.dateChange.data.booking.to), '2026-10-22');
}

export async function testTemporalDate(page, tag) {
  await testLiteralDateBounds(page, tag);
  await testComposedTemporalDate(page, tag);
  await testVariableWidthMonths(page, tag);
  const { form, field } = await mountDate(page, tag, true);
  const day = (suffix) => calendarDate(form, tag, `2026-10-${suffix}`);
  await openCalendar(form, field, tag);
  assert.ok(await isDateDisabled(day('19')), `${tag}: blocks the exclusive lower bound`);
  assert.equal(await isDateDisabled(day('20')), false);
  assert.ok(await isDateDisabled(day('24')), `${tag}: blocks above the upper bound`);
  await form.evaluate((el) => {
    el.data = { booking: { from: '2026-10-22', to: '2026-10-21' } };
  });
  assert.ok(await isDateDisabled(day('21')), `${tag}: updates the relative lower bound`);
  await day('22').click();
  assert.equal(await field.inputValue(), '2026-10-22');
  assert.equal(await form.evaluate((el) => el.dateChange.data.booking.to), '2026-10-22');
  await testDateComposition(page, form, field);
  await testDateDraft(form, field);

  const unrestricted = await mountDate(page, tag, false);
  await openCalendar(unrestricted.form, unrestricted.field, tag);
  const outside = calendarDate(unrestricted.form, tag, '2026-10-19');
  assert.equal(await isDateDisabled(outside), false, `${tag}: restrict=false permits selection`);
  await outside.click();
  assert.equal(await unrestricted.field.inputValue(), '2026-10-19');
  assert.ok(
    await unrestricted.form.evaluate((el) =>
      el.dateChange.errors.some(({ keyword }) => keyword === 'formatExclusiveMinimum'),
    ),
  );

  await testDateCell(page, tag);
  await testVuetifyStagedDateCell(page, tag);
  if (tag.endsWith('antdv')) {
    await testAntdvStagedDate(page, tag, false);
    await testAntdvStagedDate(page, tag, true);
  }
  const year = await mountDate(page, tag, false, false, false, ['year']);
  await openCalendar(year.form, year.field, tag);
  const yearChoice = tag.endsWith('antdv')
    ? year.form.locator('.ant-picker-year-panel td[title="2027"]')
    : year.form.getByRole('button', { name: '2027', exact: true });
  await yearChoice.click();
  assert.match(await year.form.evaluate((el) => el.dateChange.data.booking.to), /^2027-\d\d-\d\d$/);
  await year.form.evaluate((el) => el.remove());
  if (tag.endsWith('vuetify')) {
    await testVuetifyAllowedDates(page, tag, 'month');
    await testVuetifyAllowedDates(page, tag, 'year');
    const masked = await mountDate(page, tag, true, false, true);
    await masked.form.evaluate((el) => {
      el.data = { booking: { from: '2026-10-22', to: '2026-10-22' } };
    });
    await page.waitForFunction(
      (el) => el.dateChange?.data.booking.to === '2026-10-22',
      await masked.form.elementHandle(),
    );
    await testDateComposition(page, masked.form, masked.field);
    await testDateDraft(masked.form, masked.field);
    await masked.form.evaluate((el) => el.remove());
  }
}

async function testComposedTemporalDate(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        from: { type: 'string', format: 'date' },
        to: {
          allOf: [
            { type: 'string', format: 'date', formatMinimum: '2026-10-20' },
            { format: 'date', formatMinimum: { $data: '1/from' } },
            { format: 'date', formatExclusiveMaximum: '2026-10-24' },
          ],
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/to',
      options: { dateFormat: 'YYYY-MM-DD', placeholder: 'Combined date', restrict: true },
    },
    data: { from: '2026-10-19', to: '2026-10-21' },
  });
  try {
    const field = form.getByPlaceholder('Combined date');
    await field.waitFor();
    assert.equal(await form.getByRole('textbox').count(), 1);
    await openCalendar(form, field, tag);
    const day = (suffix) => calendarDate(form, tag, `2026-10-${suffix}`);
    assert.equal(await isDateDisabled(day('19')), true);
    assert.equal(await isDateDisabled(day('20')), false);
    assert.equal(await isDateDisabled(day('24')), true);
    await form.evaluate((el) => {
      el.data = { from: '2026-10-22', to: '2026-10-21' };
    });
    assert.equal(await isDateDisabled(day('21')), true);
    await day('22').click();
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      from: '2026-10-22',
      to: '2026-10-22',
    });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testAntdvStagedDate(page, tag, table) {
  const { form, field } = await mountDate(page, tag, true, table, false, undefined, true);
  const apply = form.getByRole('button', { name: 'Apply date', exact: true });
  const read = () =>
    form.evaluate((el, cell) => {
      const data = el.dateChange?.data ?? el.data;
      return cell ? data[0].to : data.booking.to;
    }, table);
  await openCalendar(form, field, tag);
  assert.ok(await apply.isDisabled());
  await calendarDate(form, tag, '2026-10-22').click();
  assert.equal(await read(), '2026-10-21');
  await form.getByRole('button', { name: 'Discard date', exact: true }).click();
  await apply.waitFor({ state: 'hidden' });
  assert.equal(await read(), '2026-10-21');
  await openCalendar(form, field, tag);
  await calendarDate(form, tag, '2026-10-22').click();
  await apply.click();
  await apply.waitFor({ state: 'hidden' });
  assert.equal(await read(), '2026-10-22');
  await form.evaluate((el) => el.remove());
}

export async function testVuetifyStagedDateCell(page, tag) {
  if (!tag.endsWith('vuetify')) return;
  await checkVuetifyMovingDateBounds(page, tag, false);
  await checkVuetifyMovingDateBounds(page, tag, true);
  await testVuetifyDateModeChange(page, tag);
}

export async function testVuetifyDateModeChange(page, tag) {
  if (!tag.endsWith('vuetify')) return;
  for (const table of [false, 'plain', true]) {
    await testDateModeChange(page, tag, table);
  }
}

async function testDateModeChange(page, tag, table) {
  const { form, field } = await mountDate(page, tag, true, table, false, undefined, true);
  const apply = form.getByRole('button', { name: 'Apply date', exact: true });
  const stored = () => storedBookingDate(form, table);
  const setMode = (showActions) =>
    form.evaluate(
      (el, { table, showActions }) => {
        const ui = structuredClone(el.uischema);
        const options = table ? ui.options.cells.to : ui.elements[0].options;
        options.showActions = showActions;
        el.uischema = ui;
      },
      { table, showActions },
    );
  try {
    await openCalendar(form, field, tag);
    await calendarDate(form, tag, '2026-10-22').click();
    await apply.and(form.locator(':enabled')).waitFor();
    assert.equal(await stored(), '2026-10-21');
    await setMode(false);
    await apply.waitFor({ state: 'hidden' });
    assert.equal(await stored(), '2026-10-21');

    await setMode(true);
    if (!(await calendarDate(form, tag, '2026-10-22').isVisible())) {
      await openCalendar(form, field, tag);
    }
    await apply.waitFor();
    assert.equal(await apply.isDisabled(), true, `date ${table || 'field'} reused a draft`);
    await calendarDate(form, tag, '2026-10-23').click();
    await apply.click();
    await apply.waitFor({ state: 'hidden' });
    assert.equal(await stored(), '2026-10-23');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

function storedBookingDate(form, table) {
  return form.evaluate((el, table) => {
    const data = el.dateChange.data;
    return table ? data[0].to : data.booking.to;
  }, table);
}

async function checkVuetifyMovingDateBounds(page, tag, table) {
  const { form, field } = await mountDate(page, tag, true, table, false, undefined, true);
  const trigger = vuetifyCalendarTrigger(field.first());
  const apply = form.getByRole('button', { name: 'Apply date', exact: true });
  const rangeFeedback = form.getByText('Select a date within the allowed range.', { exact: true });
  const stored = () => storedBookingDate(form, table);
  const setLowerBound = (from) =>
    form.evaluate(
      (el, { from, table }) => {
        el.data = table ? [el.data[0], { from }] : { booking: { ...el.data.booking, from } };
      },
      { from, table },
    );
  const setAllowedDates = (allowDraft) =>
    form.evaluate(
      (el, { allowDraft, table }) => {
        const ui = JSON.parse(JSON.stringify(el.uischema));
        const options = table ? ui.options.cells.to : ui.elements[0].options;
        options.vuetify = {
          'v-date-picker': {
            allowedDates: allowDraft
              ? (date) => date instanceof Date && date.getDate() === 22
              : ['2026-10-21', '2026-10-23'],
          },
        };
        el.uischema = ui;
      },
      { allowDraft, table },
    );
  try {
    if (table) {
      await form.evaluate((el) => {
        const schema = JSON.parse(JSON.stringify(el.schema));
        schema.items.properties.to.formatMinimum = { $data: '/1/from' };
        el.schema = schema;
        el.data = [...el.data, { from: '2026-10-20' }];
      });
    }
    await trigger.click();
    await calendarDate(form, tag, '2026-10-22').click();
    await apply.waitFor({ timeout: 5000 });
    assert.equal(await stored(), '2026-10-21');
    await form.getByRole('button', { name: 'Discard date', exact: true }).click();
    await form.locator('.v-overlay__content:visible').waitFor({ state: 'hidden' });
    assert.equal(await stored(), '2026-10-21');

    await trigger.press('ArrowDown');
    await calendarDate(form, tag, '2026-10-22').click();
    await setLowerBound('2026-10-23');
    await rangeFeedback.waitFor({ timeout: 5000 });
    assert.equal(await apply.isDisabled(), true);
    assert.equal(await stored(), '2026-10-21');
    await setLowerBound('2026-10-20');
    await rangeFeedback.waitFor({ state: 'hidden', timeout: 5000 });
    await setAllowedDates(false);
    await rangeFeedback.waitFor({ timeout: 5000 });
    assert.equal(await apply.isDisabled(), true);
    assert.equal(await stored(), '2026-10-21');
    await setAllowedDates(true);
    await rangeFeedback.waitFor({ state: 'hidden', timeout: 5000 });
    await apply.click();
    assert.equal(await stored(), '2026-10-22');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testVuetifyAllowedDates(page, tag, view) {
  const { form, field } = await mountDate(page, tag, view === 'month', false, false, [view]);
  await form.evaluate((el, activeView) => {
    const uischema = structuredClone(el.uischema);
    const allowedDates =
      activeView === 'month'
        ? ['invalid', '2026-10-18', '2026-10-22', '2026-11-20']
        : (date) =>
            date instanceof Date &&
            date.getFullYear() === 2027 &&
            date.getMonth() === 2 &&
            date.getDate() === 3;
    uischema.elements[0].options.vuetify = { 'v-date-picker': { allowedDates } };
    el.uischema = uischema;
  }, view);
  await openCalendar(form, field, tag);
  const calendar = form.getByRole('region', {
    name: view === 'month' ? 'Choose month' : 'Choose year',
  });
  const unavailable = view === 'month' ? 'Nov' : '2026';
  const available = view === 'month' ? 'Oct' : '2027';
  assert.ok(await calendar.getByRole('button', { name: unavailable, exact: true }).isDisabled());
  await calendar.getByRole('button', { name: available, exact: true }).click();
  const expected = view === 'month' ? '2026-10-22' : '2027-03-03';
  await page.waitForFunction(
    ([el, value]) => el.dateChange?.data.booking.to === value,
    [await form.elementHandle(), expected],
  );
  assert.equal(await field.inputValue(), expected);
  await form.evaluate((el) => el.remove());
}

async function testDateCell(page, tag) {
  const { form, field } = await mountDate(page, tag, true, true);
  await form.evaluate((el) => {
    el.data = [{ from: '2026-10-22', to: '2026-10-22' }];
  });
  if (tag.endsWith('shadcn'))
    await field
      .locator('xpath=ancestor::*[self::td or @role="cell"][1]')
      .getByRole('button', { name: 'Choose date' })
      .click();
  else if (tag.endsWith('vuetify')) {
    // A grid can also render the sibling date column. Activate only the target cell.
    await field
      .locator('xpath=ancestor::*[@role="gridcell"][1]')
      .getByRole('button', { name: 'Choose date', exact: true })
      .click();
  } else await field.click();
  const day = (suffix) => calendarDate(form, tag, `2026-10-${suffix}`);
  assert.ok(await isDateDisabled(day('21')), `${tag}: resolves sibling limits inside a table row`);
  await day('23').click();
  assert.deepEqual(await form.evaluate((el) => el.dateChange.data), [
    { from: '2026-10-22', to: '2026-10-23' },
  ]);
  if (tag.endsWith('vuetify')) {
    // The grid may refresh or replace the editor while the calendar closes.
    await day('23').waitFor({ state: 'hidden' });
    await page.waitForFunction(
      async (el) => {
        const selector = 'input[placeholder="Booking date"]';
        const current = el.shadowRoot.querySelector(selector);
        if (current?.value !== '2026-10-23') return false;
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        return current === el.shadowRoot.querySelector(selector) && current.value === '2026-10-23';
      },
      await form.elementHandle(),
    );
  }
  await startComposition(field, '未完成');
  assert.equal(await field.inputValue(), '未完成');
  assert.equal(await form.evaluate((el) => el.dateChange.data[0].to), '2026-10-23');
  await finishComposition(field, '2026-10-23');
  assert.equal(await field.inputValue(), '2026-10-23');
  await assertInvalidDateDraft(field);
  assert.equal(await form.evaluate((el) => el.dateChange.data[0].to), '2026-10-23');
}

async function assertInvalidDateDraft(field) {
  await field.fill('2026-02-31');
  await field.press('Tab');
  assert.equal(await field.inputValue(), '2026-02-31');
  assert.equal(await field.getAttribute('aria-invalid'), 'true');
}

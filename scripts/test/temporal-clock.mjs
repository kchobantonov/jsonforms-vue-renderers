import assert from 'node:assert/strict';
import { downloadDemoForm, importDemoForm } from './form-document.mjs';
import { finishComposition, startComposition } from './text.mjs';
import { mountTemplateForm } from './template-composition.mjs';

export async function testTemporalPickerPeriod(page, tag) {
  const presentations = tag.endsWith('vuetify') ? [true, false, 'ag-grid'] : [true, false];
  for (const table of presentations) {
    await testClockPeriod(page, tag, 'time', 'Choose time', table);
    await testClockPeriod(page, tag, 'date-time', 'Choose date and time', table);
  }
}

async function testClockPeriod(page, tag, format, trigger, table) {
  const value = format === 'time' ? '15:30:00Z' : '2026-06-15T15:30:00Z';
  const schema = {
    type: 'object',
    properties: { clock24: { type: 'string', format }, clock12: { type: 'string', format } },
  };
  const options = {
    clock24: {
      ampm: false,
      placeholder: '24-hour picker',
      showActions: true,
      timeFormat: 'h:mm A',
      dateTimeFormat: 'YYYY-MM-DD h:mm A',
    },
    clock12: {
      ampm: true,
      placeholder: '12-hour picker',
      showActions: true,
      timeFormat: 'HH:mm',
      dateTimeFormat: 'YYYY-MM-DD HH:mm',
    },
  };
  const data = { clock24: value, clock12: value };
  const form = await mountTemplateForm(page, tag, {
    schema: table ? { type: 'array', items: schema } : schema,
    data: table ? [data] : data,
    uischema: table
      ? {
          type: 'Control',
          scope: '#',
          options: {
            table: true,
            cells: options,
            variant: table === 'ag-grid' ? table : undefined,
          },
        }
      : {
          type: 'VerticalLayout',
          elements: Object.entries(options).map(([property, options]) => ({
            type: 'Control',
            scope: `#/properties/${property}`,
            options,
          })),
        },
  });
  try {
    if (tag.endsWith('antdv')) {
      await assertAntdvClockPeriods(form);
      return;
    }
    if (tag.endsWith('vuetify')) {
      await assertVuetifyClockPeriods(form, trigger);
      return;
    }
    const buttons = form.getByRole('button', { name: trigger, exact: true });
    const hours = form.getByRole('spinbutton', { name: 'Hours', exact: true });
    const am = form.getByRole('button', { name: 'AM', exact: true });
    const pm = form.getByRole('button', { name: 'PM', exact: true });
    const cancel = form.getByRole('button', { name: 'Cancel', exact: true });
    await buttons.first().click();
    await hours.waitFor();
    assert.equal(await hours.getAttribute('max'), '23');
    assert.equal(await am.count(), 0);
    await cancel.click();
    await hours.waitFor({ state: 'hidden' });
    await buttons.last().click();
    await hours.waitFor();
    assert.equal(await hours.getAttribute('max'), '12');
    await am.waitFor();
    assert.equal(await pm.getAttribute('aria-pressed'), 'true');
    await am.click();
    assert.equal(await am.getAttribute('aria-pressed'), 'true');
    assert.equal(await pm.getAttribute('aria-pressed'), 'false');
    await cancel.click();
    await hours.waitFor({ state: 'hidden' });

    await form.evaluate((element) => {
      element.locale = 'en';
      element.translations = {
        en: {
          'temporal.hours': 'Appointment hours',
          'temporal.increaseHours': 'Advance appointment hour',
        },
      };
    });
    await buttons.last().click();
    await form.getByRole('spinbutton', { name: 'Appointment hours', exact: true }).waitFor();
    await form.getByRole('button', { name: 'Advance appointment hour', exact: true }).waitFor();
    assert.equal(await pm.getAttribute('aria-pressed'), 'true');
    await cancel.click();
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function assertVuetifyClockPeriods(form, keyboardLabel) {
  const clock = form.locator('.v-time-picker-clock:visible');
  const am = form.getByRole('button', { name: 'AM', exact: true });
  async function openPicker(placeholder) {
    const input = form
      .locator('.v-input')
      .filter({ has: form.page().getByPlaceholder(placeholder) });
    const button = input.getByRole('button', { name: keyboardLabel, exact: true });
    await button.waitFor();
    assert.equal(await button.evaluate((element) => element.tabIndex), 0);
    await button.press('Enter');
  }

  await openPicker('24-hour picker');
  await clock.waitFor();
  await clock.getByText('23', { exact: true }).waitFor();
  assert.equal(await am.count(), 0);
  await form.page().keyboard.press('Escape');
  await clock.waitFor({ state: 'hidden' });

  await openPicker('12-hour picker');
  await clock.waitFor();
  await am.waitFor();
  assert.equal(await clock.getByText('23', { exact: true }).count(), 0);
}

async function assertAntdvClockPeriods(form) {
  const hours = form.locator('.ant-picker-time-panel-column:visible').first();
  const am = form.getByText(/^am$/i).filter({ visible: true });
  await form.getByPlaceholder('24-hour picker').click();
  await hours.waitFor();
  assert.equal(await hours.getByText('23', { exact: true }).count(), 1);
  assert.equal(await am.count(), 0);

  // The picker popup is controlled by the renderer's open-change event.
  await form.getByPlaceholder('24-hour picker').press('Escape');
  await hours.waitFor({ state: 'hidden' });
  await form.getByPlaceholder('12-hour picker').click();
  await hours.waitFor();
  assert.equal(await hours.getByText('23', { exact: true }).count(), 0);
  await am.waitFor();
}

async function mountClock(
  page,
  tag,
  mode,
  restrict = true,
  mask = false,
  table,
  views,
  showActions = true,
) {
  await page.evaluate(
    ({ tag, mode, restrict, mask, table, views, showActions }) => {
      const form = document.createElement(tag);
      const isTime = mode === 'time';
      form.schema = {
        type: 'object',
        properties: {
          from: { type: 'string', format: mode },
          appointment: {
            type: 'string',
            format: mode,
            formatMinimum: { $data: '1/from' },
            formatExclusiveMinimum: isTime ? '09:30:00Z' : '2026-06-15T12:00:00Z',
          },
        },
      };
      const appointment = {
        type: 'Control',
        scope: '#/properties/appointment',
        options: {
          placeholder: 'Appointment value',
          timeFormat: 'HH:mm',
          timeSaveFormat: 'HH:mm:ss[Z]',
          dateTimeFormat: 'YYYY-MM-DD HH:mm',
          dateTimeSaveFormat: 'YYYY-MM-DDTHH:mm:ss[Z]',
          showActions,
          okLabel: tag.endsWith('antdv') ? 'OK' : 'Apply appointment',
          mask,
          restrict,
          views,
        },
      };
      form.uischema = {
        type: 'VerticalLayout',
        elements: [appointment, { type: 'Button', label: 'Read appointment', action: 'read' }],
      };
      form.data = isTime
        ? { from: '09:30:30Z', appointment: '09:30:00Z' }
        : { from: '2026-06-15T12:00:30Z', appointment: '2026-06-16T09:00:00Z' };
      if (views) {
        form.data.appointment = isTime ? '09:45:37Z' : '2026-06-16T09:45:37Z';
      }
      if (table) {
        const row = form.schema;
        row.properties.name = { type: 'string' };
        form.schema = {
          type: 'object',
          properties: { rows: { type: 'array', items: row } },
        };
        form.uischema.elements[0] = {
          type: 'Control',
          scope: '#/properties/rows',
          options: {
            table: true,
            ...(table === 'ag-grid'
              ? { variant: table, agGridOptions: { animateRows: false } }
              : {}),
            cells: { appointment: appointment.options },
          },
        };
        form.data = { rows: [{ ...form.data, name: 'Before replacement' }] };
      }
      form.clockChangeCount = 0;
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        form.clockChange = change;
        form.clockChangeCount++;
      });
      form.clockReads = [];
      form.addEventListener('validity-change', ({ detail }) => {
        form.clockPending = (Array.isArray(detail) ? detail[0] : detail).pending;
      });
      form.addEventListener('handle-action', ({ detail }) => {
        const [action] = Array.isArray(detail) ? detail : [detail];
        const data = action.context.data;
        form.clockReads.push(table ? data.rows[0].appointment : data.appointment);
      });
      document.body.append(form);
    },
    { tag, mode, restrict, mask, table, views, showActions },
  );
  const form = page.locator(tag).last();
  const field = form.getByPlaceholder('Appointment value');
  await field.waitFor();
  return { form, field };
}

async function openClock(form, field, tag, label, useKeyboard = false) {
  const placeholder = form.page().getByPlaceholder('Appointment value');
  if (tag.endsWith('shadcn')) {
    await form
      .locator('.jsonforms-shadcn-temporal-field')
      .filter({ has: placeholder })
      .getByRole('button', { name: label, exact: true })
      .click();
  } else if (tag.endsWith('vuetify')) {
    const trigger = form
      .locator('.v-input')
      .filter({ has: placeholder })
      .getByRole('button', { name: label, exact: true });
    if (useKeyboard) await trigger.press('ArrowDown', { timeout: 5000 });
    else await trigger.click();
  } else await field.click();
}

function antClockOption(form, column, value) {
  return form
    .locator('.ant-picker-time-panel-column')
    .nth(column)
    .getByText(value, { exact: true });
}

function applyButton(form, name) {
  return form.locator('button').and(form.getByRole('button', { name, exact: true }));
}

function setClockConfirmationMode(form, table, showActions) {
  return form.evaluate(
    (el, { table, showActions }) => {
      const ui = structuredClone(el.uischema);
      const { options } = ui.elements[0];
      (table ? options.cells.appointment : options).showActions = showActions;
      el.uischema = ui;
    },
    { table, showActions },
  );
}

async function movesVuetifyClock(form, hourMoves, minuteMoves) {
  const hours = form.getByRole('spinbutton', { name: /hours?/i });
  for (let move = 0; move < hourMoves; move++) await hours.press('ArrowUp');
  await hours.press('Enter');
  const minutes = form.getByRole('spinbutton', { name: /minutes?/i });
  for (let move = 0; move < minuteMoves; move++) await minutes.press('ArrowUp');
  await minutes.press('Enter');
}

export async function testTemporalClock(page, tag) {
  const { form, field } = await mountClock(page, tag, 'time');
  await form.evaluate((el) => {
    const schema = structuredClone(el.schema);
    delete schema.properties.appointment.formatExclusiveMinimum;
    el.schema = schema;
    el.data = { ...el.data, from: '09:30:00.000000000001Z' };
  });
  await openClock(form, field, tag, 'Choose time');
  if (tag.endsWith('antdv')) {
    const changes = await form.evaluate((el) => el.clockChangeCount);
    const disabled = antClockOption(form, 1, '30');
    await disabled.waitFor({ timeout: 5000 });
    assert.ok(
      await disabled.evaluate((el) =>
        el.parentElement.classList.contains('ant-picker-time-panel-cell-disabled'),
      ),
    );
    await antClockOption(form, 1, '31').click();
    assert.equal(await form.evaluate((el) => el.clockChangeCount), changes);
    await form.getByRole('button', { name: 'Cancel', exact: true }).click();
    await applyButton(form, /^ok$/i).waitFor({ state: 'hidden' });
    assert.equal(await field.inputValue(), '09:30');
    await openClock(form, field, tag, 'Choose time');
    await antClockOption(form, 1, '31').click();
  } else if (tag.endsWith('shadcn')) {
    const minutes = form.getByRole('spinbutton', { name: 'Minutes' });
    const hours = form.getByRole('spinbutton', { name: 'Hours', exact: true });
    await minutes.fill('60');
    await form.getByText('Complete the picker selection.', { exact: true }).waitFor();
    assert.equal(await hours.inputValue(), '9');
    assert.equal(await minutes.inputValue(), '60');
    assert.ok(await applyButton(form, 'Apply appointment').isDisabled());
    assert.equal(await field.inputValue(), '09:30');
    await minutes.fill('30');
    await form.getByText('Select a time within the allowed range.', { exact: true }).waitFor();
    assert.ok(await applyButton(form, 'Apply appointment').isDisabled());
    await minutes.fill('31');
  } else {
    await movesVuetifyClock(form, 0, 1);
  }
  await applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment').click();
  assert.equal(await field.inputValue(), '09:31');
  assert.equal(await form.evaluate((el) => el.clockChange.data.appointment), '09:31:00Z');
  await testClockDraft(page, form, field, 'time');
  if (tag.endsWith('vuetify')) await testMaskedClockDraft(page, tag, 'time');
  await testClockCellDrafts(page, tag, 'time');
  if (tag.endsWith('antdv')) {
    await testAntdvImmediateClock(page, tag, 'time');
    await testAntdvImmediateClock(page, tag, 'time', 'table');
  }
  if (tag.endsWith('shadcn')) {
    await testShadcnImmediateClock(page, tag);
    await testShadcnClockHostUpdates(page, tag);
  }
  await testClockViews(page, tag, 'time', 'Minutes');
  await testClockViews(page, tag, 'time', 'Minutes', 'table');
  if (tag.endsWith('vuetify')) await testClockViews(page, tag, 'time', 'Minutes', 'ag-grid');
}

export async function testTimeOffsetBounds(page, tag) {
  await checkTimeOffsetBounds(page, tag, false);
  const local = await page.context().browser().newPage({ timezoneId: 'Pacific/Honolulu' });
  try {
    await local.goto(page.url());
    await local.waitForFunction((tag) => customElements.get(tag), tag);
    await checkTimeOffsetBounds(local, tag, true);
  } finally {
    await local.close();
  }
}

async function checkTimeOffsetBounds(page, tag, local) {
  const { form, field } = await mountClock(page, tag, 'time');
  await form.evaluate((el, local) => {
    const schema = structuredClone(el.schema);
    const bounds = schema.properties.appointment;
    delete bounds.formatExclusiveMinimum;
    bounds.formatExclusiveMaximum = local ? '12:00:00Z' : '12:00:00+02:00';
    el.schema = schema;
    el.data = { from: '11:57:00+02:00', appointment: local ? '11:58:00Z' : '09:58:00Z' };
    if (local) {
      const ui = structuredClone(el.uischema);
      ui.elements[0].options.timeSaveFormat = 'HH:mm:ssZ';
      el.uischema = ui;
    }
  }, local);
  await openClock(form, field, tag, 'Choose time');
  if (tag.endsWith('antdv')) {
    const boundary = antClockOption(form, 1, '59');
    await boundary.waitFor();
    assert.ok(
      await boundary.evaluate(
        (el) => !el.parentElement.classList.contains('ant-picker-time-panel-cell-disabled'),
      ),
      'the final minute is inside the offset-bound interval',
    );
    const nextHour = antClockOption(form, 0, local ? '02' : '10');
    assert.ok(
      await nextHour.evaluate((el) =>
        el.parentElement.classList.contains('ant-picker-time-panel-cell-disabled'),
      ),
    );
    await boundary.click();
  } else if (tag.endsWith('shadcn')) {
    const hours = form.getByRole('spinbutton', { name: 'Hours', exact: true });
    await hours.fill(local ? '2' : '10');
    assert.ok(await applyButton(form, 'Apply appointment').isDisabled());
    await hours.fill(local ? '1' : '9');
    await form.getByRole('spinbutton', { name: 'Minutes', exact: true }).fill('59');
  } else {
    await movesVuetifyClock(form, 0, 1);
  }
  await applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment').click();
  const change = await form.evaluate((el) => el.clockChange);
  assert.equal(change.data.appointment, local ? '01:59:00-10:00' : '09:59:00Z');
  assert.deepEqual(change.errors, []);
}

export async function testShadcnClockHostUpdates(page, tag) {
  if (!tag.endsWith('shadcn')) return;
  const cases = [
    { mode: 'time', trigger: 'Choose time', minute: '30', date: '' },
    { mode: 'time', trigger: 'Choose time', minute: '30', date: '', table: 'table' },
    { mode: 'date-time', trigger: 'Choose date and time', minute: '0', date: '2026-06-17T' },
  ];
  for (const { mode, trigger, minute, date, table } of cases) {
    const { form, field } = await mountClock(page, tag, mode, false, false, table);
    const minutes = form.getByRole('spinbutton', { name: 'Minutes', exact: true });
    const apply = applyButton(form, 'Apply appointment');
    try {
      await openClock(form, field, tag, trigger);
      await minutes.fill('45');
      await apply.and(form.locator(':enabled')).waitFor();
      // Keep the same visible clock time so the picker must observe the committed model.
      const replacement = `${date}09:${minute.padStart(2, '0')}:20Z`;
      await form.evaluate(
        (el, { table, replacement }) => {
          const data = structuredClone(el.data);
          (table ? data.rows[0] : data).appointment = replacement;
          el.data = data;
        },
        { table, replacement },
      );
      if (table) {
        await minutes.waitFor({ state: 'hidden' });
        await openClock(form, field, tag, trigger);
      }
      const input = await minutes.elementHandle({ timeout: 4000 });
      await page.waitForFunction(([input, minute]) => input.value === minute, [input, minute], {
        timeout: 3000,
      });
      await input.dispose();
      await apply.click();
      await readAppointment(form);
      assert.deepEqual(await form.evaluate((el) => el.clockReads), [replacement]);

      await openClock(form, field, tag, trigger);
      await minutes.fill('46');
      await apply.and(form.locator(':enabled')).waitFor();
      await setClockConfirmationMode(form, table, false);
      await minutes.waitFor({ state: 'hidden' });
      await readAppointment(form);
      assert.deepEqual(await form.evaluate((el) => el.clockReads), [replacement, replacement]);

      await openClock(form, field, tag, trigger);
      await minutes.fill('51');
      await readAppointment(form);
      assert.deepEqual(await form.evaluate((el) => el.clockReads), [
        replacement,
        replacement,
        `${date}09:51:00Z`,
      ]);
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

async function testShadcnImmediateClock(page, tag) {
  const { form, field } = await mountClock(
    page,
    tag,
    'time',
    true,
    false,
    undefined,
    undefined,
    false,
  );
  const minutes = form.getByRole('spinbutton', { name: 'Minutes', exact: true });
  try {
    await openClock(form, field, tag, 'Choose time');
    await minutes.fill('');
    await form.getByText('Complete the picker selection.', { exact: true }).waitFor();
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1)?.clockPending === true,
      tag,
    );
    assert.equal(await field.inputValue(), '09:30');
    await minutes.fill('31');
    await page.waitForFunction((tag) => {
      const host = [...document.querySelectorAll(tag)].at(-1);
      return host?.clockPending === false && host.clockChange?.data.appointment === '09:31:00Z';
    }, tag);
    assert.equal(await field.inputValue(), '09:31');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testRestrictedDateTimePicker(page, tag) {
  const { form, field } = await mountClock(page, tag, 'date-time');
  await openClock(form, field, tag, 'Choose date and time');
  const apply = applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment');
  if (tag.endsWith('antdv')) {
    const changes = await form.evaluate((el) => el.clockChangeCount);
    await form.locator('td[title="2026-06-15"]').click();
    await form
      .getByRole('status')
      .getByText('Select a date and time within the allowed range.')
      .waitFor();
    assert.ok(await apply.isDisabled());
    await field.press('Enter');
    assert.equal(await form.evaluate((el) => el.clockChangeCount), changes);
    assert.ok(await apply.isDisabled());
    await field.press('Escape');
    await apply.waitFor({ state: 'hidden' });
    assert.equal(await field.inputValue(), '2026-06-16 09:00');
    await openClock(form, field, tag, 'Choose date and time');
    await form.locator('td[title="2026-06-15"]').click();
    await antClockOption(form, 0, '12').click();
    const disabled = antClockOption(form, 1, '00');
    assert.ok(
      await disabled.evaluate((el) =>
        el.parentElement.classList.contains('ant-picker-time-panel-cell-disabled'),
      ),
    );
    await antClockOption(form, 1, '01').click();
  } else {
    await dateTimeDay(form, tag, '2026-06-15').click();
    await form
      .getByText('Select a date and time within the allowed range.', { exact: true })
      .waitFor({ timeout: 5000 });
    assert.ok(await apply.isDisabled());
    assert.equal(await field.inputValue(), '2026-06-16 09:00');
    if (tag.endsWith('shadcn')) {
      await form.getByRole('spinbutton', { name: 'Hours' }).fill('12');
      await form.getByRole('spinbutton', { name: 'Minutes' }).fill('01');
    } else {
      await movesVuetifyClock(form, 1, 1);
    }
  }
  await apply.click();
  assert.equal(
    await form.evaluate((el) => el.clockChange.data.appointment),
    '2026-06-15T12:01:00Z',
  );

  return { form, field };
}

export async function testTemporalDateTime(page, tag) {
  await testDaylightSavingGap(page, tag);
  await testMovingDateTimeBounds(page, tag);
  const { form, field } = await testRestrictedDateTimePicker(page, tag);
  await testClockDraft(page, form, field, 'date-time');
  if (tag.endsWith('vuetify')) {
    await testMaskedClockDraft(page, tag, 'date-time');
    await testVuetifyImmediateBoundaries(page, tag);
    await testVuetifyClockDrafts(page, tag);
  }
  await testClockCellDrafts(page, tag, 'date-time');
  if (tag.endsWith('antdv')) {
    await testAntdvImmediateClock(page, tag, 'date-time');
    await testAntdvImmediateClock(page, tag, 'date-time', 'table');
  }
  await testClockViews(page, tag, 'date-time', 'Seconds');
  await testClockViews(page, tag, 'date-time', 'Seconds', 'table');
  if (tag.endsWith('vuetify')) await testClockViews(page, tag, 'date-time', 'Seconds', 'ag-grid');
  await testClockViewFallback(page, tag);
  await testDateTimeCalendarViews(page, tag);
  await testDateTimeCalendarViews(page, tag, 'table');
  if (tag.endsWith('vuetify')) await testDateTimeCalendarViews(page, tag, 'ag-grid');
  const viewport = page.viewportSize();
  if (tag.endsWith('shadcn')) await page.setViewportSize({ width: 820, height: 560 });
  try {
    await testUnrestrictedDateTime(page, tag);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

function setClockLowerBound(form, from) {
  return form.evaluate((el, from) => {
    el.data = { ...el.data, from };
  }, from);
}

export async function testMovingDateTimeBounds(page, tag) {
  await checkMovingDateTimeBounds(page, tag);
  await checkMovingDateTimeBounds(page, tag, 'table');
  if (tag.endsWith('vuetify')) await checkMovingDateTimeBounds(page, tag, 'ag-grid');
  await checkImmediateMovingDateTimeBounds(page, tag);
  await testImmediateDateTimePendingAction(page, tag);
}

function dateTimeDay(form, tag, day) {
  if (tag.endsWith('antdv')) return form.locator(`td[title="${day}"]`);
  if (tag.endsWith('shadcn'))
    return form.locator(`[data-reka-calendar-cell-trigger][data-value="${day}"]`);
  return form.locator(`button[id$="-day-${day}"]`);
}

export async function testDaylightSavingGap(page, tag) {
  const local = await page.context().browser().newPage({ timezoneId: 'America/New_York' });
  try {
    await local.goto(page.url());
    const { form, field } = await mountClock(local, tag, 'date-time', false, false, undefined, [
      'day',
      'hours',
      'minutes',
    ]);
    const original = '2026-03-07T02:30:00-05:00';
    await form.evaluate((element, appointment) => {
      element.data = { appointment };
      const uischema = structuredClone(element.uischema);
      uischema.elements[0].options.dateTimeSaveFormat = 'YYYY-MM-DDTHH:mm:ssZ';
      element.uischema = uischema;
    }, original);

    await openClock(form, field, tag, 'Choose date and time');
    const changes = await form.evaluate((element) => element.clockChangeCount);
    await dateTimeDay(form, tag, '2026-03-08').click();
    const apply = applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment');
    const feedback = form.getByText('Select a date and time within the allowed range.', {
      exact: true,
    });
    await feedback.waitFor({ timeout: 5000 });
    assert.ok(await apply.isDisabled());
    assert.equal(await field.inputValue(), '2026-03-07 02:30');
    assert.equal(await form.evaluate((element) => element.clockChangeCount), changes);

    if (tag.endsWith('antdv')) {
      await antClockOption(form, 0, '04').click();
    } else {
      const hours = form.getByRole('spinbutton', { name: 'Hours', exact: true });
      assert.equal(await hours.inputValue(), '2');
      await hours.fill('4');
      if (tag.endsWith('vuetify')) await hours.dispatchEvent('change');
    }
    await feedback.waitFor({ state: 'hidden', timeout: 5000 });
    await apply.click();
    await local.waitForFunction(
      (tag) =>
        document.querySelector(tag)?.clockChange?.data.appointment === '2026-03-08T04:30:00-04:00',
      tag,
      { timeout: 5000 },
    );
    await form.evaluate((element) => {
      const uischema = structuredClone(element.uischema);
      uischema.elements[0].options.dateTimeFormat = 'YYYY-MM-DD HH:mm Z';
      element.uischema = uischema;
    });
    await field.fill('2026-03-08 02:30 +01:00');
    await field.press('Tab');
    await local.waitForFunction(
      (tag) =>
        document.querySelector(tag)?.clockChange?.data.appointment === '2026-03-08T02:30:00+01:00',
      tag,
      { timeout: 5000 },
    );
    assert.equal(await field.inputValue(), '2026-03-08 02:30 +01:00');
    await form.evaluate((element) => element.remove());
    await checkRepeatedHour(local, tag);
    await checkExplicitClockOffset(local, tag, false);
    await checkExplicitClockOffset(local, tag, true);
    for (const mode of ['time', 'date-time']) {
      await checkPickerClockPrecision(local, tag, mode, false);
      await checkPickerClockPrecision(local, tag, mode, true);
    }
  } finally {
    await local.close();
  }
}

export async function testPickerExplicitOffsets(page, tag) {
  return checkPickerOffsets(page, tag, 'stored');
}

export async function testPickerLiteralOffsets(page, tag) {
  return checkPickerOffsets(page, tag, 'literal');
}

export async function testDemoPickerLiteralOffsets(page, url, tag, webcomponent) {
  await page.goto(`${url}#/examples/main?drawer=false&use-webcomponent=${webcomponent}`);
  await importDemoForm(page, 'literal-offset.form.json', {
    schema: {
      type: 'object',
      properties: {
        appointment: {
          type: 'string',
          format: 'date-time',
          formatMinimum: '2026-03-07T21:00:35Z',
          formatMaximum: '2026-03-07T21:00:39Z',
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/appointment',
      options: {
        dateTimeFormat: 'YYYY-MM-DD HH:mm:ss.SSS',
        dateTimeSaveFormat: 'YYYY-MM-DDTHH:mm:ss.SSS[+05:45]',
        placeholder: 'Appointment value',
        showActions: true,
        okLabel: 'Apply appointment',
        views: ['day', 'hours', 'minutes', 'seconds'],
      },
    },
    data: { appointment: '2026-03-08T02:45:37.123+05:45' },
  });
  const field = page.getByPlaceholder('Appointment value');
  assert.equal(await field.inputValue(), '2026-03-08 02:45:37.123');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  const scope = page.locator(webcomponent ? tag : 'body');
  await openClock(scope, field, tag, 'Choose date and time');
  await editClockSeconds(scope, tag);
  await applyButton(scope, 'Apply appointment').click();
  const { document } = await downloadDemoForm(page);
  assert.equal(document.data.appointment, '2026-03-08T02:45:38.123+05:45');
}

async function checkPickerOffsets(page, tag, offset) {
  const local = await page.context().browser().newPage({ timezoneId: 'America/New_York' });
  const errors = [];
  local.on('pageerror', (error) => errors.push(error.message));
  try {
    await local.goto(page.url());
    const presentations = tag.endsWith('vuetify') ? [false, true, 'ag-grid'] : [false, true];
    for (const mode of ['time', 'date-time']) {
      for (const table of presentations) {
        await checkPickerClockPrecision(local, tag, mode, table, offset);
      }
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    if (errors.length) throw new Error(errors.join('\n'), { cause: error });
    throw error;
  } finally {
    await local.close();
  }
}

async function checkPickerClockPrecision(page, tag, mode, table, offset) {
  const { form, field } = await mountClock(page, tag, mode, !!offset, false, table, [
    'day',
    'hours',
    'minutes',
    'seconds',
  ]);
  const isTime = mode === 'time';
  const original = await clockPrecisionExample(page, isTime, offset);
  try {
    await form.evaluate(
      (el, { original, table, offset, isTime }) => {
        const ui = structuredClone(el.uischema);
        const options = ui.elements[0].options;
        const clock = table ? options.cells.appointment : options;
        const saveZone = offset === 'literal' ? '[+05:45]' : 'Z';
        clock.timeSaveFormat = `HH:mm:ss.SSS${saveZone}`;
        clock.dateTimeSaveFormat = `YYYY-MM-DDTHH:mm:ss.SSS${saveZone}`;
        if (offset) {
          const displayZone = offset === 'stored' ? ' ZZ' : '';
          clock.timeFormat = `HH:mm:ss.SSS${displayZone}`;
          clock.dateTimeFormat = `YYYY-MM-DD HH:mm:ss.SSS${displayZone}`;
          const schema = structuredClone(el.schema);
          const row = table ? schema.properties.rows.items : schema;
          const appointment = row.properties.appointment;
          delete appointment.formatExclusiveMinimum;
          appointment.formatMinimum = isTime ? '00:15:35+03:15' : '2026-03-07T21:00:35Z';
          appointment.formatMaximum = isTime ? '00:15:39+03:15' : '2026-03-07T21:00:39Z';
          el.schema = schema;
        }
        el.uischema = ui;
        el.data = table ? { rows: [{ appointment: original }] } : { appointment: original };
      },
      { original, table, offset, isTime },
    );
    await openClock(form, field, tag, isTime ? 'Choose time' : 'Choose date and time');
    await editClockSeconds(form, tag);
    await applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment').click();
    const stored = await form.evaluate(
      (el, table) =>
        table ? el.clockChange.data.rows[0].appointment : el.clockChange.data.appointment,
      table,
    );
    assert.equal(stored, original.replace(':37.123', ':38.123'));
    if (offset === 'literal') await checkTypedLiteralOffset(form, field, original, table);
  } catch (error) {
    const details = await form.evaluate((element) =>
      Array.from(
        element.shadowRoot.querySelectorAll('input, button'),
        (node) => node.value || node.textContent.trim() || node.getAttribute('aria-label'),
      )
        .filter(Boolean)
        .slice(0, 30)
        .join(' | '),
    );
    throw new Error(
      `${tag} ${mode} ${table || 'control'} ${offset ?? 'local'} clock:\n${details}`,
      { cause: error },
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function editClockSeconds(form, tag) {
  if (tag.endsWith('antdv')) {
    await antClockOption(form, 2, '38').click({ timeout: 5000 });
    return;
  }
  const seconds = form.getByRole('spinbutton', { name: 'Seconds', exact: true });
  await seconds.fill('38');
  if (tag.endsWith('vuetify')) await seconds.dispatchEvent('change');
}

async function checkTypedLiteralOffset(form, field, original, table) {
  const display = original.replace('T', ' ').replace('+05:45', '');
  assert.equal(await field.inputValue(), display.replace(':37.123', ':38.123'));
  await field.fill(display.replace(':37.123', ':36.123'));
  await field.press('Tab');
  const stored = await form.evaluate((el, table) => {
    const data = el.clockChange.data;
    return table ? data.rows[0].appointment : data.appointment;
  }, table);
  assert.equal(stored, original.replace(':37.123', ':36.123'));
}

async function clockPrecisionExample(page, isTime, explicitOffset) {
  if (explicitOffset) return `${isTime ? '' : '2026-03-08T'}02:45:37.123+05:45`;
  if (!isTime) return '2026-06-16T12:45:37.123-04:00';
  const offset = await page.evaluate(() => {
    const minutes = -new Date().getTimezoneOffset();
    const sign = minutes < 0 ? '-' : '+';
    const hours = String(Math.floor(Math.abs(minutes) / 60)).padStart(2, '0');
    return sign + hours + ':' + String(Math.abs(minutes) % 60).padStart(2, '0');
  });
  return `12:45:37.123${offset}`;
}

async function checkExplicitClockOffset(page, tag, table) {
  const { form, field } = await mountClock(
    page,
    tag,
    'time',
    false,
    false,
    table ? 'table' : undefined,
  );
  try {
    await form.evaluate((el, table) => {
      const ui = structuredClone(el.uischema);
      const options = ui.elements[0].options;
      const clock = table ? options.cells.appointment : options;
      clock.timeFormat = 'HH:mm:ss.SSS ZZ';
      clock.timeSaveFormat = 'HH:mm:ss.SSSZ';
      el.uischema = ui;
    }, table);
    await field.click();
    await field.fill('03:04:05.123 -0330');
    await field.press('Tab');
    await page.waitForFunction(
      ({ tag, table }) => {
        const { data } = [...document.querySelectorAll(tag)].at(-1)?.clockChange ?? {};
        return (table ? data?.rows[0].appointment : data?.appointment) === '03:04:05.123-03:30';
      },
      { tag, table },
      { timeout: 5000 },
    );
    assert.equal(await field.inputValue(), '03:04:05.123 -0330');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function checkRepeatedHour(page, tag) {
  const { form, field } = await mountClock(page, tag, 'date-time', true, false, undefined, [
    'day',
    'hours',
    'minutes',
  ]);
  await form.evaluate((element) => {
    const ui = structuredClone(element.uischema);
    ui.elements[0].options.dateTimeSaveFormat = 'YYYY-MM-DDTHH:mm:ssZ';
    element.uischema = ui;
    element.data = {
      from: '2026-11-01T01:40:00-05:00',
      appointment: '2026-11-01T01:30:00-05:00',
    };
  });
  await openClock(form, field, tag, 'Choose date and time');
  if (tag.endsWith('antdv')) {
    await antClockOption(form, 1, '45').click();
  } else {
    const minutes = form.getByRole('spinbutton', { name: 'Minutes', exact: true });
    await minutes.fill('45');
    if (tag.endsWith('vuetify')) await minutes.dispatchEvent('change');
  }
  await applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment').click();
  await page.waitForFunction(
    (tag) =>
      document.querySelector(tag)?.clockChange?.data.appointment?.startsWith('2026-11-01T01:45:00'),
    tag,
    { timeout: 5000 },
  );
  assert.equal(
    await form.evaluate((element) => element.clockChange.data.appointment),
    '2026-11-01T01:45:00-05:00',
    `${tag} must retain the stored occurrence of the repeated hour`,
  );
}

async function testImmediateDateTimePendingAction(page, tag) {
  const { form, field } = await mountClock(
    page,
    tag,
    'date-time',
    true,
    false,
    undefined,
    undefined,
    false,
  );
  const message = form.getByText('Select a date and time within the allowed range.', {
    exact: true,
  });
  try {
    await form.evaluate((el) => {
      const schema = JSON.parse(JSON.stringify(el.schema));
      delete schema.properties.appointment.formatExclusiveMinimum;
      el.schema = schema;
    });
    await openClock(form, field, tag, 'Choose date and time');
    await dateTimeDay(form, tag, '2026-06-15').click();
    await message.waitFor({ timeout: 5000 });
    await readAppointment(form);
    const unresolved = await form.evaluate((el) => ({
      pending: el.clockPending,
      errors: el.clockChange.errors,
      reads: el.clockReads,
    }));
    assert.deepEqual(unresolved, { pending: true, errors: [], reads: [] }, tag);
    await setClockLowerBound(form, '2026-06-15T08:00:00Z');
    await message.waitFor({ state: 'hidden', timeout: 5000 });
    assert.equal(
      await form.evaluate((el) => el.clockChange.data.appointment),
      '2026-06-16T09:00:00Z',
      tag,
    );
    assert.equal(await form.evaluate((el) => el.clockPending), true, tag);
    await readAppointment(form);
    assert.deepEqual(await form.evaluate((el) => el.clockReads), ['2026-06-15T09:00:00Z'], tag);
    assert.equal(await form.evaluate((el) => el.clockPending), false);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function checkImmediateMovingDateTimeBounds(page, tag) {
  const { form, field } = await mountClock(
    page,
    tag,
    'date-time',
    true,
    false,
    undefined,
    undefined,
    false,
  );
  const message = form.getByText('Select a date and time within the allowed range.', {
    exact: true,
  });
  try {
    await openClock(form, field, tag, 'Choose date and time');
    await setClockLowerBound(form, '2026-06-17T12:00:00Z');
    await message.waitFor({ timeout: 5000 });
    assert.equal(await form.evaluate((el) => el.clockPending), false);
    await setClockLowerBound(form, '2026-06-15T12:00:30Z');
    await message.waitFor({ state: 'hidden', timeout: 5000 });
    assert.equal(await field.inputValue(), '2026-06-16 09:00');
    const appointment = await form.evaluate((el) => el.clockChange.data.appointment);
    assert.equal(appointment, '2026-06-16T09:00:00Z');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function checkMovingDateTimeBounds(page, tag, table) {
  const { form, field } = await mountClock(page, tag, 'date-time', true, false, table);
  const apply = applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment');
  const message = form.getByText('Select a date and time within the allowed range.', {
    exact: true,
  });
  const storedValue = () =>
    form.evaluate((el, table) => {
      const data = el.clockChange.data;
      return table ? data.rows[0].appointment : data.appointment;
    }, table);
  try {
    if (table) {
      await form.evaluate((el) => {
        const schema = JSON.parse(JSON.stringify(el.schema));
        schema.properties.rows.items.properties.appointment.formatMinimum = { $data: '/from' };
        el.schema = schema;
        el.data = { ...el.data, from: el.data.rows[0].from };
      });
    }
    await openClock(form, field, tag, 'Choose date and time');
    await apply.waitFor();
    await setClockLowerBound(form, '2026-06-17T12:00:00Z');
    await message.waitFor({ timeout: 5000 });
    assert.equal(await apply.isDisabled(), true);
    assert.equal(await field.inputValue(), '2026-06-16 09:00');
    assert.equal(await storedValue(), '2026-06-16T09:00:00Z');
    await setClockLowerBound(form, '2026-06-15T12:00:30Z');
    await message.waitFor({ state: 'hidden', timeout: 5000 });
    await dateTimeDay(form, tag, '2026-06-17').click();
    await setClockLowerBound(form, '2026-06-18T12:00:00Z');
    await message.waitFor({ timeout: 5000 });
    assert.equal(await apply.isDisabled(), true);
    await setClockLowerBound(form, '2026-06-15T12:00:30Z');
    await message.waitFor({ state: 'hidden', timeout: 5000 });
    if (tag.endsWith('vuetify')) {
      await setAppointmentAllowedDates(form, table, false);
      await message.waitFor({ timeout: 5000 });
      assert.equal(await apply.isDisabled(), true);
      assert.equal(await storedValue(), '2026-06-16T09:00:00Z');
      await setAppointmentAllowedDates(form, table, true);
      await message.waitFor({ state: 'hidden', timeout: 5000 });
      for (const rule of ['minimum', 'minutes']) {
        await setAppointmentClockRule(form, table, rule);
        await message.waitFor({ timeout: 5000 });
        assert.equal(await apply.isDisabled(), true);
        assert.equal(await storedValue(), '2026-06-16T09:00:00Z');
        await setAppointmentClockRule(form, table, 'allowed');
        await message.waitFor({ state: 'hidden', timeout: 5000 });
      }
    }
    await apply.click({ timeout: 5000 });
    assert.equal(await storedValue(), '2026-06-17T09:00:00Z', `${tag} ${table ?? 'form'}`);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

function setAppointmentAllowedDates(form, table, allowDraft) {
  return form.evaluate(
    (el, { table, allowDraft }) => {
      const ui = JSON.parse(JSON.stringify(el.uischema));
      const options = table ? ui.elements[0].options.cells.appointment : ui.elements[0].options;
      options.vuetify = {
        'v-date-picker': {
          allowedDates: allowDraft
            ? (date) => date instanceof Date && date.getDate() === 17
            : ['2026-06-16', '2026-06-18'],
        },
      };
      el.uischema = ui;
    },
    { table, allowDraft },
  );
}

function setAppointmentClockRule(form, table, rule) {
  return form.evaluate(
    (el, { table, rule }) => {
      const ui = JSON.parse(JSON.stringify(el.uischema));
      const options = table ? ui.elements[0].options.cells.appointment : ui.elements[0].options;
      const clock =
        rule === 'minimum'
          ? { min: '10:00' }
          : { allowedMinutes: rule === 'minutes' ? [1] : (minute) => minute === 0 };
      options.vuetify = { ...options.vuetify, 'v-time-picker': clock };
      el.uischema = ui;
    },
    { table, rule },
  );
}

async function testVuetifyImmediateBoundaries(page, tag) {
  const ordinary = await mountClock(
    page,
    tag,
    'date-time',
    true,
    false,
    undefined,
    undefined,
    false,
  );
  await setVuetifyUpperBound(ordinary.form, false);
  await openClock(ordinary.form, ordinary.field, tag, 'Choose date and time');
  const lowerDay = ordinary.form.locator('button[id$="-day-2026-06-15"]');
  await lowerDay.click();
  const message = 'Select a date and time within the allowed range.';
  await ordinary.form.getByText(message, { exact: true }).waitFor();
  assert.equal(await ordinary.field.inputValue(), '2026-06-16 09:00');
  await readAppointment(ordinary.form);
  assert.deepEqual(await ordinary.form.evaluate((el) => el.clockReads), []);
  await movesVuetifyClock(ordinary.form, 1, 1);
  await page.waitForFunction(
    (el) => el.clockChange?.data.appointment === '2026-06-15T12:01:00Z',
    await ordinary.form.elementHandle(),
  );
  await lowerDay.waitFor({ state: 'hidden' });
  const activator = ordinary.form.getByRole('button', {
    name: 'Choose date and time',
    exact: true,
  });
  await ordinary.form.locator('.v-overlay--active').waitFor({ state: 'hidden' });
  await activator.press('ArrowDown');
  await ordinary.form.locator('button[id$="-day-2026-06-17"]').click();
  await ordinary.form.getByText(message, { exact: true }).waitFor();
  assert.equal(await ordinary.field.inputValue(), '2026-06-15 12:01');
  const hours = ordinary.form.getByRole('spinbutton', { name: /hours?/i });
  await hours.press('ArrowDown');
  await hours.press('Enter');
  await page.waitForFunction(
    (el) => el.clockChange?.data.appointment === '2026-06-17T08:01:00Z',
    await ordinary.form.elementHandle(),
  );
  await ordinary.form.evaluate((el) => el.remove());

  await testVuetifyUpperBoundary(page, tag, 'ag-grid');
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 540, height: 760 });
  try {
    await testVuetifyUpperBoundary(page, tag);
    for (const table of [false, 'table', 'ag-grid']) {
      await verifyVuetifyMobileTabs(page, tag, table);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

async function verifyVuetifyMobileTabs(page, tag, table) {
  const { form, field } = await mountClock(page, tag, 'date-time', true, false, table, ['minutes']);
  try {
    await form.evaluate((el) => {
      el.locale = 'en';
      el.translations = {
        en: {
          'dateTime.choose': 'Open appointment picker',
          'dateTime.dateTab': 'Appointment date',
          'dateTime.timeTab': 'Appointment time',
        },
      };
    });
    const trigger = form
      .locator('.v-input')
      .filter({ has: page.getByPlaceholder('Appointment value') })
      .getByRole('button', { name: 'Open appointment picker', exact: true });
    await trigger.press('Enter');
    const date = form.getByRole('tab', { name: 'Appointment date', exact: true });
    const time = form.getByRole('tab', { name: 'Appointment time', exact: true });
    await date.waitFor();
    assert.equal(await date.getAttribute('aria-selected'), 'true');
    await date.press('ArrowRight');
    assert.ok(await time.evaluate((element) => element.matches(':focus')));
    await page.keyboard.press('Enter');
    await form.getByRole('spinbutton', { name: 'Minutes', exact: true }).waitFor();
    assert.equal(await time.getAttribute('aria-selected'), 'true');
    await page.keyboard.press('Escape');
    await date.waitFor({ state: 'hidden' });
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
    assert.ok(await trigger.evaluate((element) => element.matches(':focus')));
    assert.equal(await field.inputValue(), '2026-06-16 09:45');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testVuetifyUpperBoundary(page, tag, table) {
  const { form, field } = await mountClock(
    page,
    tag,
    'date-time',
    true,
    false,
    table,
    ['hours', 'minutes'],
    false,
  );
  await setVuetifyUpperBound(form, !!table);
  await openClock(form, field, tag, 'Choose date and time');
  await form.locator('button[id$="-day-2026-06-17"]').click();
  await form
    .getByText('Select a date and time within the allowed range.', { exact: true })
    .waitFor();
  assert.equal(await field.inputValue(), '2026-06-16 09:45');
  for (const [label, value] of [
    ['Hours', '8'],
    ['Minutes', '29'],
  ]) {
    const part = form.getByRole('spinbutton', { name: label, exact: true });
    await part.fill(value);
    await part.dispatchEvent('change');
  }
  await page.waitForFunction(
    ([el, cell]) => {
      const data = el.clockChange?.data;
      return (cell ? data?.rows[0]?.appointment : data?.appointment) === '2026-06-17T08:29:37Z';
    },
    [await form.elementHandle(), !!table],
  );
  await form.evaluate((el) => el.remove());
}

async function setVuetifyUpperBound(form, table) {
  await form.evaluate((el, isTable) => {
    const schema = structuredClone(el.schema);
    const fields = isTable ? schema.properties.rows.items.properties : schema.properties;
    fields.appointment.formatMaximum = '2026-06-17T08:30:00Z';
    el.schema = schema;
  }, table);
}

async function testAntdvImmediateClock(page, tag, mode, table) {
  const { form, field } = await mountClock(page, tag, mode, true, false, table, undefined, false);
  const isTime = mode === 'time';
  await openClock(form, field, tag, isTime ? 'Choose time' : 'Choose date and time');
  if (!isTime) {
    const changes = await form.evaluate((el) => el.clockChangeCount);
    await form.locator('td[title="2026-06-15"]').click();
    await form
      .getByText('Select a date and time within the allowed range.', { exact: true })
      .waitFor();
    assert.equal(await form.evaluate((el) => el.clockChangeCount), changes);
    await antClockOption(form, 0, '12').click();
  }
  await antClockOption(form, 1, isTime ? '31' : '01').click();
  assert.equal(await applyButton(form, /^ok$/i).count(), 0);
  const expected = isTime ? '09:31:00Z' : '2026-06-15T12:01:00Z';
  await waitForAppointment(page, form, expected, table);
  await form.evaluate((el) => el.remove());
}

async function testClockViews(page, tag, mode, label, table) {
  const checkBounds = tag.endsWith('vuetify') && mode === 'time' && !table;
  const { form, field } = await mountClock(page, tag, mode, checkBounds, false, table, [
    label.toLowerCase(),
  ]);
  await openClock(form, field, tag, mode === 'time' ? 'Choose time' : 'Choose date and time');
  if (tag.endsWith('antdv')) {
    const columns = form.locator('.ant-picker-time-panel-column');
    await columns.first().waitFor();
    assert.equal(await columns.count(), 1);
    await antClockOption(form, 0, '51').click();
  } else {
    const part = form.getByRole('spinbutton', { name: label, exact: true });
    await part.waitFor();
    assert.equal(await form.getByRole('spinbutton').count(), 1);
    if (checkBounds) {
      await part.fill('29');
      await part.dispatchEvent('change');
      await form.getByText('Select a time within the allowed range.', { exact: true }).waitFor();
      assert.equal(await field.inputValue(), '09:45');
      assert.ok(await applyButton(form, 'Apply appointment').isDisabled());
      await readAppointment(form);
      assert.deepEqual(await form.evaluate((el) => el.clockReads), []);
    }
    await part.fill('51');
    if (tag.endsWith('vuetify')) await part.dispatchEvent('change');
  }
  const apply = applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment');
  await apply.click();
  const expected = mode === 'time' ? '09:51:37Z' : '2026-06-16T09:45:51Z';
  await waitForAppointment(page, form, expected, table);
  await form.evaluate((el) => el.remove());
}

export async function testVuetifyClockDrafts(page, tag) {
  if (!tag.endsWith('vuetify')) return;
  await testVuetifyUnresolvedClockPart(page, tag);
  await testVuetifyUnresolvedClockPart(page, tag, 'table');
  await testVuetifyLiveClockBounds(page, tag, ['minutes']);
  await testVuetifyLiveClockBounds(page, tag);
  await testVuetifyLiveClockBounds(page, tag, ['minutes'], 'ag-grid');
  await testVuetifyDateTimeModeChange(page, tag);
  await testVuetifyTimeModeChange(page, tag);
}

export async function testVuetifyDateTimeModeChange(page, tag) {
  if (!tag.endsWith('vuetify')) return;
  for (const table of [undefined, 'table', 'ag-grid']) {
    await testClockModeChange(page, tag, table, {
      format: 'date-time',
      trigger: 'Choose date and time',
      display: '2026-06-16 09:45',
      committed: '2026-06-16T09:45:37Z',
      edited: '2026-06-16T09:53:37Z',
    });
  }
}

export async function testVuetifyTimeModeChange(page, tag) {
  if (!tag.endsWith('vuetify')) return;
  for (const table of [undefined, 'table', 'ag-grid']) {
    await testClockModeChange(page, tag, table, {
      format: 'time',
      trigger: 'Choose time',
      display: '09:45',
      committed: '09:45:37Z',
      edited: '09:53:37Z',
    });
  }
}

async function testClockModeChange(page, tag, table, profile) {
  const { format, trigger, display, committed, edited } = profile;
  const { form, field } = await mountClock(page, tag, format, false, false, table, ['minutes']);
  const apply = applyButton(form, 'Apply appointment');
  const setMode = (showActions) => setClockConfirmationMode(form, table, showActions);
  try {
    await openClock(form, field, tag, trigger);
    const minutes = form.getByRole('spinbutton', { name: /minutes?/i });
    await minutes.fill('51');
    await minutes.dispatchEvent('change');
    await apply.and(form.locator(':enabled')).waitFor();
    await readAppointment(form);
    assert.deepEqual(await form.evaluate((el) => el.clockReads), [committed]);

    await setMode(false);
    await apply.waitFor({ state: 'hidden' });
    await readAppointment(form);
    assert.deepEqual(await form.evaluate((el) => el.clockReads), [committed, committed], table);
    assert.equal(await field.inputValue(), display);
    await setMode(true);
    if (!(await minutes.isVisible())) await openClock(form, field, tag, trigger);
    await apply.waitFor();
    assert.equal(await apply.isDisabled(), true, `${format} ${table ?? 'field'} reused a draft`);

    await setMode(false);
    await apply.waitFor({ state: 'hidden' });
    if (!(await minutes.isVisible())) {
      await openClock(form, field, tag, trigger);
    }
    await minutes.fill('53');
    await minutes.dispatchEvent('change');
    await readAppointment(form);
    assert.deepEqual(
      await form.evaluate((el) => el.clockReads),
      [committed, committed, edited],
      table,
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testVuetifyLiveClockBounds(page, tag, views, table) {
  const { form, field } = await mountClock(page, tag, 'time', true, false, table, views);
  const apply = applyButton(form, 'Apply appointment');
  const minutes = form.getByRole('spinbutton', { name: /minutes?/i });
  const issue = form.getByText('Select a time within the allowed range.', { exact: true });
  try {
    await form.evaluate((el, table) => {
      if (!table) {
        el.data = { ...el.data, appointment: '09:55:37Z' };
        return;
      }
      const schema = JSON.parse(JSON.stringify(el.schema));
      schema.properties.rows.items.properties.appointment.formatMinimum = { $data: '/from' };
      el.schema = schema;
      const [row] = el.data.rows;
      el.data = { from: row.from, rows: [{ ...row, appointment: '09:55:37Z' }] };
    }, table);
    await openClock(form, field, tag, 'Choose time');
    if (views) {
      await minutes.fill('51');
      await minutes.dispatchEvent('change');
    } else {
      await form.getByRole('spinbutton', { name: /hours?/i }).press('Enter');
      for (let step = 0; step < 4; step++) await minutes.press('ArrowDown');
      await minutes.press('Enter');
    }
    await apply.waitFor({ timeout: 5000 });
    assert.ok(await apply.isEnabled());
    assert.equal(await field.inputValue(), '09:55');
    if (table) {
      await readAppointment(form);
      assert.deepEqual(await form.evaluate((el) => el.clockReads), ['09:55:37Z']);
      await form.evaluate((el) => (el.clockReads = []));
      await cancelVuetifyClockDraft(form, apply);
      assert.equal(await field.inputValue(), '09:55');
      await openClock(form, field, tag, 'Choose time', true);
      await minutes.fill('51', { timeout: 5000 });
      await minutes.dispatchEvent('change');
    }
    await setClockLowerBound(form, '09:52:00Z');
    await issue.waitFor({ timeout: 4000 });
    assert.equal(await field.inputValue(), '09:55');
    await verifyClockDraftBlocked(form, apply);

    await setClockLowerBound(form, '09:30:30Z');
    if (views) {
      await issue.waitFor({ state: 'hidden', timeout: 5000 });
      await setTimePickerRule(form, table, false);
      await issue.waitFor({ timeout: 5000 });
      assert.equal(await field.inputValue(), '09:55');
      await verifyClockDraftBlocked(form, apply);
      await setTimePickerRule(form, table, true);
    }
    await applyClockDraft(form, apply, issue, views ? '09:51:37Z' : '09:51:00Z');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

function setTimePickerRule(form, table, allowDraft) {
  return form.evaluate(
    (el, { table, allowDraft }) => {
      const ui = JSON.parse(JSON.stringify(el.uischema));
      const control = ui.elements[0];
      const options = table ? control.options.cells.appointment : control.options;
      options.views = ['minutes', 'seconds'];
      options.vuetify = {
        'v-time-picker': { allowedMinutes: allowDraft ? (minute) => minute === 51 : [52] },
      };
      el.uischema = ui;
    },
    { table, allowDraft },
  );
}

async function testVuetifyUnresolvedClockPart(page, tag, table) {
  const { form, field } = await mountClock(page, tag, 'date-time', true, false, table, ['minutes']);
  const apply = applyButton(form, 'Apply appointment');
  const minutes = form.getByRole('spinbutton', { name: 'Minutes', exact: true });
  const change = async (value) => {
    await minutes.fill(value, { timeout: 5000 });
    await minutes.dispatchEvent('change');
  };
  try {
    await openClock(form, field, tag, 'Choose date and time');
    await change('51');
    assert.ok(await apply.isEnabled());
    await change('99');
    const issue = form
      .getByRole('status')
      .filter({ hasText: 'Enter a whole number within the allowed range.' });
    await issue.waitFor({ timeout: 4000 });
    assert.equal(await minutes.getAttribute('aria-describedby'), await issue.getAttribute('id'));
    await verifyClockDraftBlocked(form, apply);
    await cancelVuetifyClockDraft(form, apply);
    assert.equal(await form.evaluate((el) => el.clockPending), false);
    assert.equal(await field.inputValue(), '2026-06-16 09:45');
    await openClock(form, field, tag, 'Choose date and time', true);
    await change('');
    await issue.waitFor();
    await change('52');
    await applyClockDraft(form, apply, issue, '2026-06-16T09:52:37Z');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function verifyClockDraftBlocked(form, apply) {
  assert.ok(await apply.isDisabled());
  assert.equal(await form.evaluate((el) => el.clockPending), true);
  await readAppointment(form);
  assert.deepEqual(await form.evaluate((el) => el.clockReads), []);
}

async function cancelVuetifyClockDraft(form, apply) {
  await applyButton(form, 'Cancel').click();
  await apply.waitFor({ state: 'hidden' });
  await form.locator('.v-overlay__content:visible').waitFor({ state: 'hidden' });
}

async function applyClockDraft(form, apply, issue, expected) {
  await issue.waitFor({ state: 'hidden' });
  assert.ok(await apply.isEnabled());
  await apply.click();
  await apply.waitFor({ state: 'hidden' });
  await readAppointment(form);
  assert.deepEqual(await form.evaluate((el) => el.clockReads), [expected]);
}

async function testClockViewFallback(page, tag) {
  const { form, field } = await mountClock(page, tag, 'date-time', false, false, undefined, [
    'day',
  ]);
  await openClock(form, field, tag, 'Choose date and time');
  if (tag.endsWith('vuetify')) {
    await movesVuetifyClock(form, 1, 1);
    assert.equal(await form.getByRole('spinbutton', { name: /seconds?/i }).count(), 0);
    await form.evaluate((el) => el.remove());
    return;
  }
  const columns = tag.endsWith('antdv')
    ? form.locator('.ant-picker-time-panel-column')
    : form.getByRole('spinbutton');
  await columns.first().waitFor();
  assert.equal(await columns.count(), 2);
  await form.evaluate((el) => el.remove());
}

async function testDateTimeCalendarViews(page, tag, table) {
  const { form, field } = await mountClock(page, tag, 'date-time', true, false, table, [
    'year',
    'month',
  ]);
  await openClock(form, field, tag, 'Choose date and time');
  const calendar = form.getByRole('region', { name: 'Choose month' });
  assert.ok(await calendar.getByRole('button', { name: 'May', exact: true }).isDisabled());
  const libraryButton = {
    'jsonforms-vue-antdv': '.ant-btn',
    'jsonforms-vue-shadcn': '[data-slot="button"]',
    'jsonforms-vue-vuetify': '.v-btn',
  }[tag];
  await calendar
    .getByRole('button', { name: 'Next period', exact: true })
    .and(calendar.locator(libraryButton))
    .press('Enter');
  await calendar.getByText('2027', { exact: true }).waitFor();
  await calendar.getByRole('button', { name: 'Previous period', exact: true }).press('Enter');
  await calendar.getByText('2026', { exact: true }).waitFor();
  const july = calendar.getByRole('button', { name: 'Jul', exact: true });
  await july.and(calendar.locator(libraryButton)).waitFor();
  await july.click();
  const apply = applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment');
  assert.equal(await field.inputValue(), '2026-06-16 09:45');
  await apply.click();
  await page.waitForFunction(
    ([el, cells]) => {
      const data = el.clockChange?.data;
      return (cells ? data?.rows[0]?.appointment : data?.appointment) === '2026-07-16T09:45:37Z';
    },
    [await form.elementHandle(), table],
  );
  await form.evaluate((el) => el.remove());
}

export async function testCalendarPeriodLocale(page, tag) {
  const { form, field } = await mountClock(page, tag, 'date-time', true, false, false, ['month']);
  try {
    await openClock(form, field, tag, 'Choose date and time');
    const calendar = form.getByRole('region', { name: 'Choose month' });
    const july = calendar.getByRole('button', { name: 'Jul', exact: true });
    await july.focus();
    const active = calendar.locator('button[aria-pressed="true"]');
    await form.evaluate((element) => (element.locale = 'bg-BG'));
    const names = await page.evaluate(() => {
      const months = new Intl.DateTimeFormat('bg-BG', { month: 'short', timeZone: 'UTC' });
      return [5, 6].map((month) => months.format(new Date(Date.UTC(2026, month, 1))));
    });
    const translated = calendar.getByRole('button', { name: names[1], exact: true });
    await translated.and(page.locator(':focus')).waitFor({ timeout: 3500 });
    assert.equal((await active.textContent()).trim(), names[0]);
    assert.equal(await field.inputValue(), '2026-06-16 09:45');
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testMaskedClockDraft(page, tag, mode) {
  const { form, field } = await mountClock(page, tag, mode, true, true);
  await testClockDraft(page, form, field, mode, true);
  await form.evaluate((el) => el.remove());
}

function readAppointment(form) {
  return form.getByRole('button', { name: 'Read appointment' }).evaluate(async (button) => {
    button.click();
    await new Promise(requestAnimationFrame);
  });
}

async function testClockDraft(page, form, field, mode, mask = false, table) {
  const isTime = mode === 'time';
  const stored = () =>
    form.evaluate((el, cell) => {
      const data = el.clockChange.data;
      return cell ? data.rows[0].appointment : data.appointment;
    }, table);
  const committed = await stored();
  const read = () => readAppointment(form);
  await startComposition(field, '未完成');
  await read();
  assert.equal(await field.inputValue(), '未完成');
  assert.equal(await stored(), committed);
  assert.deepEqual(await form.evaluate((el) => el.clockReads), []);

  const invalid = isTime ? '10:75' : '2026-02-30 12:01';
  await finishComposition(field, invalid);
  await field.press('Tab');
  assert.equal(await field.inputValue(), invalid);
  if (table) {
    assert.equal(await field.getAttribute('aria-invalid'), 'true');
  } else {
    await form
      .getByText(isTime ? 'Enter a valid time.' : 'Enter a valid date and time.', { exact: true })
      .waitFor();
  }
  await read();
  assert.deepEqual(await form.evaluate((el) => el.clockReads), []);
  assert.equal(await stored(), committed);

  const valid = isTime ? (mask ? '0950' : '09:50') : '2026-06-15 12:50';
  const expected = isTime ? '09:50:00Z' : '2026-06-15T12:50:00Z';
  await field.fill(valid);
  await waitForAppointment(page, form, expected, table);
  await read();
  assert.deepEqual(await form.evaluate((el) => el.clockReads), [expected]);
  if (mask) {
    await field.fill(isTime ? '095' : '20260615');
    assert.equal(await form.evaluate((el) => el.clockChange.data.appointment), expected);
    await read();
    assert.deepEqual(await form.evaluate((el) => el.clockReads), [expected]);
    await field.fill('');
    await page.waitForFunction(
      (el) => !Object.hasOwn(el.clockChange.data, 'appointment'),
      await form.elementHandle(),
    );
  }
}

async function testClockCellDrafts(page, tag, mode) {
  const tables = tag.endsWith('vuetify') ? ['table', 'ag-grid'] : ['table'];
  for (const table of tables) {
    const { form, field } = await mountClock(page, tag, mode, true, false, table);
    await testClockDraft(page, form, field, mode, false, table);
    const current = await field.inputValue();
    const composingInput = await field.elementHandle();
    await startComposition(field, '未完成');
    await form.evaluate((el) => {
      const [row] = el.clockChange.data.rows;
      el.data = { rows: [{ ...row, name: 'After replacement' }] };
    });
    await page.waitForFunction(
      (el) => el.clockChange?.data.rows[0].name === 'After replacement',
      await form.elementHandle(),
    );
    assert.equal(await field.inputValue(), current);
    await finishComposition(composingInput, mode === 'time' ? '11:45' : '2026-06-15 13:00');
    await composingInput.dispose();
    await readAppointment(form);
    assert.equal(await field.inputValue(), current);
    assert.deepEqual(
      await form.evaluate((el) => el.clockReads),
      Array(2).fill(mode === 'time' ? '09:50:00Z' : '2026-06-15T12:50:00Z'),
    );
    await form.evaluate((el) => el.remove());
  }
}

async function testUnrestrictedDateTime(page, tag) {
  const { form, field } = await mountClock(page, tag, 'date-time', false);
  await openClock(form, field, tag, 'Choose date and time');
  const selectors = {
    antdv: 'td[title="2026-06-15"]',
    shadcn: '[data-reka-calendar-cell-trigger][data-value="2026-06-15"]',
    vuetify: 'button[id$="-day-2026-06-15"]',
  };
  await form.locator(selectors[tag.split('-').at(-1)]).click();
  await applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment').click();
  await page.waitForFunction((el) => !!el.clockChange, await form.elementHandle());
  const result = await form.evaluate((el) => ({
    appointment: el.clockChange.data.appointment,
    invalid: el.clockChange.errors.some(({ keyword }) => keyword === 'formatMinimum'),
  }));
  assert.deepEqual(result, { appointment: '2026-06-15T09:00:00Z', invalid: true });
}

async function waitForAppointment(page, form, value, table) {
  const handle = await form.elementHandle();
  try {
    await page.waitForFunction(
      ({ el, value, table }) => {
        const data = el.clockChange?.data;
        return (table ? data?.rows[0]?.appointment : data?.appointment) === value;
      },
      { el: handle, value, table },
    );
  } finally {
    await handle.dispose();
  }
}

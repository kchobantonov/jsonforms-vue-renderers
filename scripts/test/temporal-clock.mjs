import assert from 'node:assert/strict';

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

async function openClock(form, field, tag, label) {
  const placeholder = form.page().getByPlaceholder('Appointment value');
  if (tag.endsWith('shadcn')) {
    await form
      .locator('.jsonforms-shadcn-temporal-field')
      .filter({ has: placeholder })
      .getByRole('button', { name: label, exact: true })
      .click();
  } else if (tag.endsWith('vuetify')) {
    await form
      .locator('.v-input')
      .filter({ has: placeholder })
      .locator('.v-field__prepend-inner .v-icon')
      .click();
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
    await minutes.fill('29');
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
  await testClockViews(page, tag, 'time', 'Minutes');
  await testClockViews(page, tag, 'time', 'Minutes', 'table');
  if (tag.endsWith('vuetify')) await testClockViews(page, tag, 'time', 'Minutes', 'ag-grid');
}

export async function testTemporalDateTime(page, tag) {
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
    const calendarDay = tag.endsWith('shadcn')
      ? form.locator('[data-reka-calendar-cell-trigger][data-value="2026-06-15"]')
      : form.locator('button[id$="-day-2026-06-15"]');
    await calendarDay.click();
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

  await testClockDraft(page, form, field, 'date-time');
  if (tag.endsWith('vuetify')) await testMaskedClockDraft(page, tag, 'date-time');
  if (tag.endsWith('vuetify')) await testVuetifyImmediateBoundaries(page, tag);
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
  const activator = ordinary.form.locator('.v-field__prepend-inner .v-icon');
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
  } finally {
    if (viewport) await page.setViewportSize(viewport);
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
  await page.waitForFunction(
    ([el, value, cell]) => {
      const data = el.clockChange?.data;
      return (cell ? data?.rows[0]?.appointment : data?.appointment) === value;
    },
    [await form.elementHandle(), expected, table],
  );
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
    }
    await part.fill('51');
    if (tag.endsWith('vuetify')) await part.dispatchEvent('change');
  }
  const apply = applyButton(form, tag.endsWith('antdv') ? /^ok$/i : 'Apply appointment');
  if (table !== 'ag-grid' || (await apply.isVisible())) await apply.click();
  const expected = mode === 'time' ? '09:51:37Z' : '2026-06-16T09:45:51Z';
  await page.waitForFunction(
    ([element, value, cell]) => {
      const data = element.clockChange?.data;
      return (cell ? data?.rows[0]?.appointment : data?.appointment) === value;
    },
    [await form.elementHandle(), expected, table],
  );
  await form.evaluate((el) => el.remove());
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

async function composeAppointment(field) {
  await field.evaluate((input) => {
    input.focus();
    input.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true, composed: true }),
    );
    input.value = '未完成';
    input.dispatchEvent(
      new InputEvent('input', { bubbles: true, composed: true, isComposing: true }),
    );
  });
}

async function finishAppointment(field, value) {
  await field.evaluate((input, text) => {
    input.value = text;
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, composed: true }));
  }, value);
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
  await composeAppointment(field);
  await read();
  assert.equal(await field.inputValue(), '未完成');
  assert.equal(await stored(), committed);
  assert.deepEqual(await form.evaluate((el) => el.clockReads), []);

  const invalid = isTime ? '10:75' : '2026-02-30 12:01';
  await finishAppointment(field, invalid);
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
  await page.waitForFunction(
    ([element, value, cell]) => {
      const data = element.clockChange?.data;
      return (cell ? data?.rows[0]?.appointment : data?.appointment) === value;
    },
    [await form.elementHandle(), expected, table],
  );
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
    await composeAppointment(field);
    await form.evaluate((el) => {
      const [row] = el.clockChange.data.rows;
      el.data = { rows: [{ ...row, name: 'After replacement' }] };
    });
    await page.waitForFunction(
      (el) => el.clockChange?.data.rows[0].name === 'After replacement',
      await form.elementHandle(),
    );
    assert.equal(await field.inputValue(), current);
    await finishAppointment(composingInput, mode === 'time' ? '11:45' : '2026-06-15 13:00');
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

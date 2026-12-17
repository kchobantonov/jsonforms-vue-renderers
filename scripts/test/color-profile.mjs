import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/color-control/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/color-control/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/color-control/schema.json' with { type: 'json' };
import fixture from '@chobantonov/jsonforms-extended-spec/examples/color-control/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';
import { finishComposition, startComposition } from './text.mjs';

export async function testColorProfile(page, tag) {
  await testColorFieldFeedback(page, tag);
  await testColorInitialFocus(page, tag);
  const vuetify = tag.endsWith('-vuetify');
  const opacityLabel = vuetify ? 'Alpha' : 'Opacity';
  const controls = fixture.elements[0].elements
    .flatMap(({ elements }) => elements)
    .filter(({ type }) => type === 'Control');
  const form = await mountTemplateForm(page, tag, {
    schema,
    data,
    config,
    uischema: {
      type: 'VerticalLayout',
      elements: [...controls, { type: 'Button', action: 'readColor', label: 'Read color' }],
    },
  });
  const field = (name) => form.locator(`input[id$="/${name}-input"]`);
  const expectStored = (name, value) =>
    page.waitForFunction(
      ({ tag, name, value }) => {
        const latest = [...document.querySelectorAll(tag)].at(-1)?.latestData;
        return latest && latest[name] === value;
      },
      { tag, name, value },
    );
  async function editText(name, value) {
    await field(name).fill(value);
    await field(name).press('Tab');
  }

  await field('importedTint').waitFor();
  assert.deepEqual(await form.evaluate((el) => el.latestData), data);
  assert.equal(await field('importedTint').inputValue(), data.importedTint);
  assert.ok(
    (await form.evaluate((el) => el.latestErrors)).some(
      (error) => error.instancePath === '/importedTint' && error.keyword === 'format',
    ),
  );

  await editText('accentColor', 'rgba(0,255,0,50%)');
  await expectStored('accentColor', 'rgba(0, 255, 0, 0.5)');
  await form.evaluate((el) => {
    el.addEventListener('handle-action', ({ detail }) => {
      const value = (Array.isArray(detail) ? detail[0] : detail).context.data;
      el.colorAction = value.accentColor;
      el.pickerAction = value.printSpot;
      el.colorActions = (el.colorActions ?? 0) + 1;
    });
  });
  const action = form.getByRole('button', { name: 'Read color' });
  await field('accentColor').fill('rgba(');
  await action.evaluate(async (el) => {
    el.click();
    await new Promise(requestAnimationFrame);
  });
  assert.equal(await form.evaluate((el) => el.colorAction), undefined);
  await expectStored('accentColor', 'rgba(0, 255, 0, 0.5)');
  await field('accentColor').fill('hsl(180,100%,50%)');
  await action.evaluate((el) => el.click());
  await page.waitForFunction(
    (name) => [...document.querySelectorAll(name)].at(-1)?.colorAction === 'rgb(0, 255, 255)',
    tag,
  );
  await verifyColorTextComposition(page, tag, form, field('accentColor'), action);
  await editText('legacyBadge', '#ed505080');
  await form
    .getByText('Three-digit hex cannot store transparency.', { exact: false })
    .filter({ visible: true })
    .first()
    .waitFor();
  await expectStored('legacyBadge', data.legacyBadge);
  assert.equal(await field('legacyBadge').inputValue(), '#ed505080');
  await editText('legacyBadge', '#ed5050');
  await expectStored('legacyBadge', '#e55');
  const legacyTrigger = form.getByRole('button', { name: 'Choose color for Legacy badge' });
  if (vuetify) {
    await form
      .locator('.v-field')
      .filter({ has: page.locator('input[id$="/legacyBadge-input"]') })
      .locator('.v-field__prepend-inner')
      .getByRole('button', { name: 'Choose color for Legacy badge' })
      .waitFor({ timeout: 5000 });
  }
  await legacyTrigger.click();
  const legacyPicker = form.getByRole('dialog', { name: 'Choose a color' });
  await legacyPicker.getByRole('slider', { name: opacityLabel, exact: true }).press('Home');
  await legacyPicker
    .getByText('Three-digit hex cannot store transparency.', { exact: false })
    .waitFor();
  await expectStored('legacyBadge', '#e55');
  await legacyPicker.getByRole('button', { name: 'Close' }).click();
  await legacyPicker.waitFor({ state: 'hidden' });
  await editText('legacyBadge', '#abc');
  await expectStored('legacyBadge', '#abc');

  await editText('statusDot', 'hsl(120,100%,50%)');
  await expectStored('statusDot', 'rgb(0, 255, 0)');
  const printPicker = form.getByRole('button', { name: 'Choose color for Print spot color' });
  assert.equal((await printPicker.textContent()).trim(), data.printSpot);
  assert.ok((await printPicker.getAttribute('aria-description')).includes(data.printSpot));
  await printPicker.click();
  const picker = form.getByRole('dialog', { name: 'Choose a color' });
  await picker.waitFor();
  assert.equal(await field('printSpot').count(), 0);
  const channelView = picker.getByRole('combobox', { name: 'Color channels' });
  await expectHexView(picker, channelView, tag);
  await selectRgb(form, channelView, tag);
  await expectStored('printSpot', data.printSpot);
  const channels = picker.getByRole('textbox', { name: 'Channel value' });
  await channels.fill('rgba(12,34,56,.5)');
  await channels.press('Enter');
  await expectStored('printSpot', '#0c223880');
  await picker.getByRole('slider', { name: opacityLabel, exact: true }).press('Home');
  await expectStored('printSpot', '#0c223800');
  if (tag.endsWith('-shadcn')) {
    const outside = field('importedTint');
    await outside.click();
    await picker.waitFor({ state: 'hidden' });
    await outside.and(page.locator(':focus')).waitFor({ timeout: 5000 });
    await printPicker.click();
    await picker.waitFor();
    await expectStored('printSpot', '#0c223800');
  }
  await verifyPickerDraft(page, tag, form, channels, action);
  await inspectReadonlyColor(form, picker, field('accentColor'));
  await form.locator('button[id$="/printSpot-input"]').click();
  await picker.getByRole('button', { name: 'Clear color' }).click();
  await expectStored('printSpot', undefined);
  assert.equal(await channels.inputValue(), '');
  assert.equal(
    await printPicker.getAttribute('aria-description'),
    schema.properties.printSpot.description,
  );
  await selectRgb(form, channelView, tag);
  assert.equal(await channels.inputValue(), '');
  await expectStored('printSpot', undefined);
  await picker.getByRole('button', { name: 'Close' }).click();
  await picker.waitFor({ state: 'hidden' });
  await printPicker.click();
  await picker.waitFor();
  await expectHexView(picker, channelView, tag);
  if (vuetify) {
    const alpha = picker.getByRole('slider', { name: 'Alpha', exact: true });
    assert.equal(await alpha.count(), 0);
    await picker.locator('.v-color-picker-canvas').click();
    await page.waitForFunction(
      (tag) =>
        /^#[0-9a-f]{6}$/.test([...document.querySelectorAll(tag)].at(-1)?.latestData?.printSpot),
      tag,
    );
    await alpha.waitFor();
  }
  if (!vuetify) {
    await picker.locator('input[type="color"]').fill('#00cc88');
    await expectStored('printSpot', '#00cc88');
  }
  await picker.press('Escape');
  await picker.waitFor({ state: 'hidden' });
  await form.evaluate((el) => {
    el.readonly = true;
  });
  assert.equal(await form.locator('button[id$="/printSpot-input"]').isDisabled(), true);
  assert.equal(await field('accentColor').isEditable(), false);
  await form.evaluate((el) => el.remove());
  await testColorTable(page, tag, false);
  await testColorTable(page, tag, true);
}

async function verifyColorTextComposition(page, tag, form, input, action) {
  const actionsBefore = await form.evaluate((el) => el.colorActions);
  await startComposition(input, '#123456');
  await action.evaluate(async (el) => {
    el.click();
    await new Promise(requestAnimationFrame);
  });
  assert.equal(await form.evaluate((el) => el.colorActions), actionsBefore);
  assert.equal(await form.evaluate((el) => el.latestData.accentColor), 'rgb(0, 255, 255)');
  assert.equal(await input.inputValue(), '#123456');
  await finishComposition(input, '#123456');
  await page.waitForFunction(
    (tag) =>
      [...document.querySelectorAll(tag)].at(-1)?.latestData?.accentColor === 'rgb(18, 52, 86)',
    tag,
  );
  assert.equal(await input.inputValue(), 'rgb(18, 52, 86)');

  await startComposition(input, '#abcdef');
  await form.evaluate((el) => (el.data = { ...el.latestData, accentColor: '#778899' }));
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.accentColor === '#778899',
    tag,
  );
  await finishComposition(input, '#abcdef');
  assert.equal(await input.inputValue(), '#778899');
  await action.evaluate((el) => el.click());
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1)?.colorAction === '#778899',
    tag,
  );
}

async function testColorFieldFeedback(page, tag) {
  const hint = 'Select the ink for the print run.';
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        tint: { title: 'Tint', type: 'string', format: 'color', description: hint },
        ink: { title: 'Ink', type: 'string', format: 'color', description: 'Enter a color.' },
      },
      required: ['tint', 'ink'],
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/tint', options: { colorTextEntry: false } },
        { type: 'Control', scope: '#/properties/ink' },
      ],
    },
    config: { showUnfocusedDescription: true },
    data: { tint: '#123456', ink: '#abcdef' },
    translations: { bg: { 'control.required': 'Задължително поле' } },
  });
  const picker = form.getByRole('button', { name: 'Choose color for Tint', exact: true });
  const text = form.getByRole('textbox', { name: 'Ink', exact: true });
  assert.equal(await picker.getAttribute('aria-description'), `Required field #123456 ${hint}`);
  const label = form.locator('label').filter({ hasText: /\bTint\b/ });
  assert.match(await label.textContent(), /\*/);
  assert.equal(await text.getAttribute('required'), '');
  const describedBy = await text.evaluate((el) =>
    el
      .getAttribute('aria-describedby')
      ?.split(/\s+/)
      .map((id) => el.getRootNode().getElementById(id)?.textContent?.trim())
      .join(' '),
  );
  assert.ok(describedBy?.includes('Enter a color.'));
  await form.evaluate((el) => {
    el.locale = 'bg';
    el.config = { ...el.config, hideRequiredAsterisk: true };
    el.additionalErrors = [
      {
        instancePath: '/tint',
        schemaPath: '',
        keyword: 'server',
        params: {},
        message: 'Ink is unavailable.',
      },
    ];
  });
  await picker.and(form.locator('[aria-invalid="true"]')).waitFor({ timeout: 5000 });
  await form.getByText('Ink is unavailable.', { exact: true }).waitFor({ timeout: 5000 });
  assert.equal(
    await picker.getAttribute('aria-description'),
    'Задължително поле #123456 Ink is unavailable.',
  );
  assert.doesNotMatch(await label.textContent(), /\*/);
  await form.evaluate((el) => el.remove());
}

async function testColorInitialFocus(page, tag) {
  for (const { textEntry, readonly } of [
    { textEntry: false, readonly: false },
    { textEntry: true, readonly: false },
    { textEntry: false, readonly: true },
  ]) {
    const colorControl = {
      type: 'Control',
      scope: '#/properties/ink',
      options: { colorTextEntry: textEntry },
    };
    const ui = {
      type: 'VerticalLayout',
      elements: [
        colorControl,
        { type: 'Control', scope: '#/properties/notes', options: { focus: false } },
      ],
    };
    const form = await mountTemplateForm(page, tag, {
      schema: {
        type: 'object',
        properties: {
          ink: { title: 'Ink', type: 'string', format: 'color' },
          notes: { title: 'Notes', type: 'string' },
        },
      },
      data: { ink: '#123456' },
      uischema: ui,
      config: { focus: true, separateReadonlyFromDisabled: readonly },
      readonly,
    });
    const trigger = form.getByRole('button', { name: 'Choose color for Ink', exact: true });
    if (readonly) {
      const inspection = form.getByRole('group', { name: 'Ink', exact: true });
      await inspection.and(page.locator(':focus')).waitFor({ timeout: 5000 });
      await inspection.press('Enter');
      assert.equal(await form.getByRole('dialog', { name: 'Choose a color' }).count(), 0);
      await form.evaluate((el) => el.remove());
      continue;
    }
    const primary = textEntry ? form.getByRole('textbox', { name: 'Ink', exact: true }) : trigger;
    await primary.and(page.locator(':focus')).waitFor({ timeout: 5000 });
    assert.equal(await form.getByRole('dialog', { name: 'Choose a color' }).count(), 0);

    const notes = form.getByRole('textbox', { name: 'Notes', exact: true });
    await notes.focus();
    await form.evaluate((el) => (el.data = { ink: '#abcdef' }));
    if (textEntry) {
      await page.waitForFunction(
        (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.ink === '#abcdef',
        tag,
      );
      assert.equal(await primary.inputValue(), '#abcdef');
    } else {
      await trigger.and(form.locator('[aria-description="#abcdef"]')).waitFor();
    }
    await form.evaluate((el) => (el.config = { focus: false }));
    await form.evaluate((el) => (el.config = { focus: true }));
    assert.ok(await notes.evaluate((el) => el.getRootNode().activeElement === el));
    assert.equal(await form.getByRole('dialog', { name: 'Choose a color' }).count(), 0);
    await form.evaluate((el) => el.remove());
  }
}

async function verifyPickerDraft(page, tag, form, channels, action) {
  async function act() {
    await action.evaluate(async (el) => {
      el.click();
      await new Promise(requestAnimationFrame);
    });
  }
  const initialActions = await form.evaluate((el) => el.colorActions);
  await channels.fill('rgba(');
  await act();
  assert.equal(await form.evaluate((el) => el.colorActions), initialActions);
  assert.equal(await channels.inputValue(), 'rgba(');

  await channels.fill('#123456');
  await act();
  assert.equal(await form.evaluate((el) => el.latestData?.printSpot), '#123456');
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1)?.pickerAction === '#123456',
    tag,
  );
  assert.equal(await form.evaluate((el) => el.colorActions), initialActions + 1);

  await channels.fill('#abcdef');
  const newData = { ...(await form.evaluate((el) => el.latestData)), printSpot: '#123456FF' };
  await form.evaluate((el, data) => (el.data = data), newData);
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.printSpot === '#123456FF',
    tag,
  );
  assert.notEqual(await channels.inputValue(), '#abcdef');
  await act();
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1)?.pickerAction === '#123456FF',
    tag,
  );

  const actionsBeforeComposition = await form.evaluate((el) => el.colorActions);
  await startComposition(channels, '#987654');
  await act();
  assert.equal(await form.evaluate((el) => el.colorActions), actionsBeforeComposition);
  await form.evaluate((el) => (el.data = { ...el.latestData, printSpot: '#335577' }));
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.printSpot === '#335577',
    tag,
  );
  await finishComposition(channels, '#987654');
  await act();
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1)?.pickerAction === '#335577',
    tag,
  );
}

async function expectHexView(picker, channelView, tag) {
  if (tag.endsWith('-antdv')) {
    const selected = picker.locator('.ant-select-selection-item').getByText('Hex', { exact: true });
    await selected.waitFor();
  } else assert.equal(await channelView.inputValue(), tag.endsWith('-vuetify') ? 'Hex' : 'hex');
}

async function selectRgb(form, channelView, tag) {
  if (tag.endsWith('-antdv')) {
    await channelView.press('ArrowDown');
    await form.locator('.ant-select-dropdown').getByText('RGB', { exact: true }).click();
  } else if (tag.endsWith('-vuetify')) {
    await channelView.press('Enter');
    await form.getByRole('option', { name: 'RGB', exact: true }).click();
  } else await channelView.selectOption('rgb');
}

async function testColorTable(page, tag, agGrid) {
  const table = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              shade: { type: 'string', format: 'color', i18n: 'palette.shade' },
              spot: { type: 'string', format: 'color' },
            },
          },
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/rows',
      options: {
        ...(agGrid ? { variant: 'ag-grid' } : { table: true }),
        columnDefs: [{ field: 'shade' }, { field: 'spot', headerName: 'Print ink' }],
        cells: {
          shade: { colorSaveFormat: 'hsb', placeholder: 'Table shade' },
          spot: { colorTextEntry: false },
        },
      },
    },
    data: { rows: [{ shade: '#fff', spot: '#090' }] },
    config: { separateReadonlyFromDisabled: true },
    locale: 'en',
    translations: { bg: { 'palette.shade.label': 'Цвят' } },
  });
  const cell = table.getByPlaceholder('Table shade', { exact: true });
  await cell
    .and(table.getByRole('textbox', { name: 'Shade', exact: true }))
    .waitFor({ timeout: 8000 });
  if (tag.endsWith('-vuetify')) {
    await table
      .locator('.v-field')
      .filter({ has: page.getByPlaceholder('Table shade', { exact: true }) })
      .locator('.v-field__prepend-inner')
      .getByRole('button', { name: 'Choose color for Shade', exact: true })
      .waitFor({ timeout: 5000 });
  }
  await table
    .getByRole('button', { name: 'Choose color for Print ink', exact: true })
    .waitFor({ timeout: 8000 });
  await table.evaluate((el) => (el.locale = 'bg'));
  await cell
    .and(table.getByRole('textbox', { name: 'Цвят', exact: true }))
    .waitFor({ timeout: 8000 });
  await startComposition(cell, 'rgb(255,0,0)');
  assert.equal(await table.evaluate((el) => el.latestData.rows[0].shade), '#fff');
  await finishComposition(cell, 'rgb(255,0,0)');
  await page.waitForFunction(
    (tag) =>
      [...document.querySelectorAll(tag)].at(-1)?.latestData?.rows[0]?.shade ===
      'hsb(0, 100%, 100%)',
    tag,
  );
  const spot = '#00ff0080';
  const trigger = table.getByRole('button', { name: 'Choose color for Print ink', exact: true });
  await trigger.click();
  const picker = table.getByRole('dialog', { name: 'Choose a color' });
  const channels = picker.getByRole('textbox', { name: 'Channel value' });
  await channels.fill('hsba(120, 100%, 100%, 0.5)');
  await channels.press('Enter');
  await page.waitForFunction(
    ([tag, spot]) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.rows[0]?.spot === spot,
    [tag, spot],
  );
  await picker.getByRole('button', { name: 'Close' }).click();
  await picker.waitFor({ state: 'hidden' });
  await trigger.and(page.locator(':focus')).waitFor({ timeout: 5000 });
  await table.evaluate((el) => (el.readonly = true));
  assert.equal(await cell.isEnabled(), true);
  assert.equal(await cell.isEditable(), false);
  const swatch = table.getByRole('group', { name: 'Print ink', exact: true });
  await swatch.focus();
  assert.equal((await swatch.textContent()).trim(), spot);
  assert.ok(await swatch.evaluate((el) => el.getRootNode().activeElement === el));
  await table.evaluate((el) => el.remove());
}

async function inspectReadonlyColor(form, picker, text) {
  const before = await form.evaluate((el) => el.latestData);
  await form.evaluate((el) => {
    el.config = { ...el.config, separateReadonlyFromDisabled: true };
    el.readonly = true;
  });
  await picker.waitFor({ state: 'hidden', timeout: 5000 });
  const swatch = form.getByRole('group', { name: 'Print spot color', exact: true });
  await swatch.and(form.page().locator(':focus')).waitFor({ timeout: 5000 });
  assert.equal((await swatch.textContent()).trim(), before.printSpot);
  await swatch.press('Enter');
  assert.equal(await picker.isVisible(), false);
  assert.equal(await text.isEnabled(), true);
  assert.equal(await text.isEditable(), false);
  await text.press('Backspace');
  await text.press('x');
  assert.equal(await text.inputValue(), before.accentColor);
  assert.deepEqual(await form.evaluate((el) => el.latestData), before);
  await form.evaluate((el) => {
    el.readonly = false;
    el.config = { ...el.config, separateReadonlyFromDisabled: false };
  });
}

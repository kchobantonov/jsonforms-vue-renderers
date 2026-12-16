import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/color-control/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/color-control/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/color-control/schema.json' with { type: 'json' };
import fixture from '@chobantonov/jsonforms-extended-spec/examples/color-control/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

export async function testColorProfile(page, tag) {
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
      el.colorAction = (Array.isArray(detail) ? detail[0] : detail).context.data.accentColor;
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

  await editText('statusDot', 'hsl(120,100%,50%)');
  await expectStored('statusDot', 'rgb(0, 255, 0)');
  await form.locator('button[id$="/printSpot-input"]').click();
  const picker = form.getByRole('dialog', { name: 'Choose a color' });
  await picker.waitFor();
  assert.equal(await field('printSpot').count(), 0);
  const channelView = picker.getByRole('combobox', { name: 'Color channels' });
  assert.equal(await channelView.inputValue(), 'hex');
  await channelView.selectOption('rgb');
  await expectStored('printSpot', data.printSpot);
  const channels = picker.getByRole('textbox', { name: 'Channel value' });
  await channels.fill('rgba(12,34,56,.5)');
  await channels.press('Enter');
  await expectStored('printSpot', '#0c223880');
  await inspectReadonlyColor(form, picker, field('accentColor'));
  await form.locator('button[id$="/printSpot-input"]').click();
  await picker.getByRole('button', { name: 'Clear color' }).click();
  await expectStored('printSpot', undefined);
  await picker.getByRole('button', { name: 'Close' }).click();
  await picker.waitFor({ state: 'hidden' });
  const printPicker = form.getByRole('button', { name: 'Choose color for Print spot color' });
  await printPicker.click();
  await picker.waitFor();
  assert.equal(await channelView.inputValue(), 'hex');
  await picker.press('Escape');
  await picker.waitFor({ state: 'hidden' });
  await form.evaluate((el) => {
    el.readonly = true;
  });
  assert.equal(await form.locator('button[id$="/printSpot-input"]').isDisabled(), true);
  assert.equal(await field('accentColor').isEditable(), false);
  await form.evaluate((el) => el.remove());
  await testColorTable(page, tag, false);
  if (tag.endsWith('vuetify')) await testColorTable(page, tag, true);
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
              shade: { type: 'string', format: 'color' },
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
        cells: {
          shade: { colorSaveFormat: 'hsb', placeholder: 'Table shade' },
          spot: { colorTextEntry: false },
        },
      },
    },
    data: { rows: [{ shade: '#fff', spot: '#090' }] },
    config: { separateReadonlyFromDisabled: true },
  });
  const cell = table.getByPlaceholder('Table shade', { exact: true });
  await cell.fill('rgb(255,0,0)');
  await cell.press('Tab');
  await page.waitForFunction(
    (tag) =>
      [...document.querySelectorAll(tag)].at(-1)?.latestData?.rows[0]?.shade ===
      'hsb(0, 100%, 100%)',
    tag,
  );
  await table.evaluate((el) => (el.readonly = true));
  assert.equal(await cell.isEnabled(), true);
  assert.equal(await cell.isEditable(), false);
  const swatch = table.locator('.jsonforms-color-inspection');
  await swatch.focus();
  assert.equal((await swatch.textContent()).trim(), '#090');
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

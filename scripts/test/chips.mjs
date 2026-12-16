import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';
import schema from '@chobantonov/jsonforms-extended-spec/examples/array-choices/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/array-choices/uischema.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/array-choices/data.json' with { type: 'json' };
import config from '@chobantonov/jsonforms-extended-spec/examples/array-choices/config.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/array-choices/translations.json' with { type: 'json' };

export function nativeChoiceButton(button, tag) {
  const selector = {
    'jsonforms-vue-antdv': 'button.ant-btn',
    'jsonforms-vue-shadcn': 'button[data-slot="button"]',
    'jsonforms-vue-vuetify': 'button.v-btn',
  }[tag];
  return button.and(button.page().locator(selector));
}

export async function testChips(page, tag) {
  const published = uischema.elements[0].elements[1].elements.filter(
    (element) => element.type === 'Control',
  );
  const properties = Object.fromEntries(
    ['tags', 'scans', 'labels', 'bonded'].map((field) => [field, schema.properties[field]]),
  );
  await page.evaluate(
    ({ tag, properties, published, data, config, translations }) => {
      const form = document.createElement(tag);
      form.schema = { type: 'object', properties };
      form.uischema = {
        type: 'VerticalLayout',
        elements: [
          ...published,
          { type: 'Control', scope: '#/properties/bonded', options: { variant: 'chips' } },
        ],
      };
      form.data = { ...data, labels: [...data.labels, 'Legacy label'] };
      form.config = config;
      form.translations = translations;
      form.addEventListener('change', ({ detail }) => {
        const [event] = Array.isArray(detail) ? detail : [detail];
        form.chipChanges = event.data;
      });
      document.body.append(form);
    },
    { tag, properties, published, data, config, translations },
  );
  const form = page.locator(tag).last();
  const tags = form.getByRole('textbox', { name: properties.tags.title });
  const scans = form.getByRole('textbox', { name: properties.scans.title });
  const labels = finiteChipEntry(form, tag, 'labels', properties.labels.title);
  const bounded = finiteChipEntry(form, tag, 'bonded', properties.bonded.title);

  await scans.fill('A-117');
  assert.deepEqual(await form.evaluate((el) => el.chipChanges?.scans ?? el.data.scans), data.scans);
  await scans.press('Enter');
  await assertChips(form, 'scans', [...data.scans, 'A-117']);
  const removeScan = form.getByRole('button', { name: 'Remove A-117', exact: true }).last();
  await nativeChoiceButton(removeScan, tag).press('Enter');
  await assertChips(form, 'scans', data.scans);
  assert.ok(await scans.evaluate((el) => el.getRootNode().activeElement === el));

  await scans.fill('C-311');
  const add = form
    .locator('.jsonforms-chips')
    .filter({
      has: page.getByRole('textbox', { name: properties.scans.title }),
    })
    .getByRole('button', { name: 'Add' });
  await nativeChoiceButton(add, tag).click();
  await assertChips(form, 'scans', [...data.scans, 'C-311']);

  await tags.fill('oversize');
  await tags.press('Enter');
  assert.deepEqual(await form.evaluate((el) => el.chipChanges.tags), data.tags);
  assert.equal(await tags.inputValue(), 'oversize');
  await tags.fill('x');
  await tags.press('Enter');
  await assertChips(form, 'tags', [...data.tags, 'x']);
  const invalid = form.getByRole('button', { name: 'Remove x', exact: true });
  const errorId = await invalid.getAttribute('aria-describedby');
  assert.ok(errorId, 'the invalid token has associated validation feedback');
  assert.match(await form.locator('[id=' + JSON.stringify(errorId) + ']').textContent(), /2/);
  await invalid.click();
  await assertChips(form, 'tags', data.tags);

  await chooseChip(page, labels, tag, 'Heavy');
  await assertChips(form, 'labels', ['Fragile', 'Legacy label', 'Heavy']);
  await labels.press('ArrowDown');
  const duplicate = chipOption(page, tag, 'Fragile');
  await duplicate.waitFor();
  assert.equal(await duplicate.getAttribute('aria-disabled'), 'true');
  await page.keyboard.press('Escape');
  await form.getByRole('button', { name: 'Remove Legacy label', exact: true }).click();
  await assertChips(form, 'labels', ['Fragile', 'Heavy']);
  await labels.press('ArrowDown');
  await chipOption(page, tag, 'Fragile').waitFor();
  assert.equal(await chipOption(page, tag, 'Legacy label').count(), 0);
  await page.keyboard.press('Escape');

  assert.ok(await form.getByRole('button', { name: 'Remove Dover', exact: true }).isDisabled());
  await chooseChip(page, bounded, tag, 'Hull');
  await chooseChip(page, bounded, tag, 'Tilbury');
  await assertChips(form, 'bonded', ['Dover', 'Hull', 'Tilbury']);
  assert.ok(await bounded.isDisabled());
  await form.evaluate((el) => {
    el.locale = 'bg';
  });
  await form.getByPlaceholder(translations.bg['chips.addPlaceholder']).first().waitFor();

  await form.evaluate((el) => {
    el.readonly = true;
  });
  for (const field of ['tags', 'scans', 'labels', 'bonded']) {
    const entry = form.locator(`[id="#/properties/${field}-input"]`);
    await entry.and(form.locator(':disabled, [aria-disabled="true"]')).waitFor();
  }
  assert.equal(await form.getByRole('button', { name: /^Remove / }).count(), 0);
  await verifyReadonlyChips(form);
  await form.evaluate((el) => el.remove());
  await testChipsInBrowserDialog(page, tag);
}

async function verifyReadonlyChips(form) {
  const scans = form.locator('input[id="#/properties/scans-input"]');
  await form.evaluate((el) => {
    el.config = { ...el.config, separateReadonlyFromDisabled: true };
    el.readonly = false;
    el.data = { ...el.chipChanges, tags: [], labels: [...el.chipChanges.labels, 'Legacy label'] };
  });
  const data = await form.evaluate((el) => el.data);
  await scans.fill('Do not commit this draft');
  await form.evaluate((el) => (el.readonly = true));
  const group = (field) => form.locator(`[role="group"][id="#/properties/${field}-input"]`);
  await group('scans').and(form.page().locator(':focus')).waitFor({ timeout: 5000 });
  for (const field of ['tags', 'scans', 'labels', 'bonded']) {
    const fieldGroup = group(field);
    assert.equal(await fieldGroup.getAttribute('tabindex'), '0');
    assert.ok(await fieldGroup.getAttribute('aria-label'));
    await fieldGroup.focus();
    for (const key of ['Backspace', 'Delete', 'Enter', 'x']) await fieldGroup.press(key);
  }
  assert.equal(await group('tags').getByRole('listitem').count(), 0);
  await group('labels').getByText('Legacy label', { exact: true }).waitFor();
  assert.equal(await group('labels').getByRole('status').count(), 1);
  assert.equal(await form.locator('.jsonforms-chip-entry').count(), 0);
  assert.deepEqual(await form.evaluate((el) => el.chipChanges), data);
  await group('scans').focus();
  await form.evaluate((el) => (el.readonly = false));
  await scans.and(form.page().locator(':focus')).waitFor({ timeout: 5000 });
  assert.equal(await scans.inputValue(), '');
}

async function testChipsInBrowserDialog(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          codes: {
            type: 'array',
            title: 'Codes',
            items: { type: 'string', enum: ['A', 'B'] },
          },
        },
      },
    },
    data: [{ codes: ['A'] }],
    uischema: {
      type: 'Control',
      scope: '#',
      options: {
        table: true,
        columnDefs: [{ field: 'codes' }],
        cells: {
          codes: {
            summary: { type: 'Label', text: 'Codes' },
            detail: { type: 'Control', scope: '#', options: { variant: 'chips' } },
          },
        },
      },
    },
  });
  try {
    await form.getByRole('button', { name: 'Edit Codes' }).press('Enter');
    const dialog = form.getByRole('dialog', { name: 'Edit Codes' });
    await dialog.locator('.jsonforms-chip-editor select').selectOption({ label: 'B' });
    await dialog.getByRole('button', { name: 'Apply', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), [{ codes: ['A', 'B'] }]);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

function finiteChipEntry(form, tag, field, label) {
  return tag.endsWith('vuetify')
    ? form.locator(`input[id="#/properties/${field}-input"][role="combobox"]`)
    : form.getByRole('combobox', { name: label });
}

function chipOption(page, tag, label) {
  if (tag.endsWith('antdv')) {
    return page
      .locator('.ant-select-dropdown:visible .ant-select-item-option')
      .filter({ hasText: new RegExp(`^${label}$`) });
  }
  return page.getByRole('option', { name: label, exact: true });
}

async function chooseChip(page, field, tag, label) {
  await field.press('ArrowDown');
  await chipOption(page, tag, label).click();
}

async function assertChips(form, field, expected) {
  await form
    .page()
    .waitForFunction(
      ([el, field, expected]) =>
        JSON.stringify(el.chipChanges?.[field]) === JSON.stringify(expected),
      [await form.elementHandle(), field, expected],
    );
}

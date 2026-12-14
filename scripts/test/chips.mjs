import assert from 'node:assert/strict';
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
  const labels = form.getByRole('combobox', { name: properties.labels.title });
  const bounded = form.getByRole('combobox', { name: properties.bonded.title });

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

  await labels.selectOption({ label: 'Heavy' });
  await assertChips(form, 'labels', ['Fragile', 'Legacy label', 'Heavy']);
  assert.ok(await labels.getByRole('option', { name: 'Fragile', exact: true }).isDisabled());
  await form.getByRole('button', { name: 'Remove Legacy label', exact: true }).click();
  await assertChips(form, 'labels', ['Fragile', 'Heavy']);
  assert.equal(await labels.getByRole('option', { name: 'Legacy label' }).count(), 0);

  assert.ok(await form.getByRole('button', { name: 'Remove Dover', exact: true }).isDisabled());
  await bounded.selectOption({ label: 'Hull' });
  await bounded.selectOption({ label: 'Tilbury' });
  await assertChips(form, 'bonded', ['Dover', 'Hull', 'Tilbury']);
  assert.ok(await bounded.isDisabled());
  await form.evaluate((el) => {
    el.locale = 'bg';
  });
  await form.getByPlaceholder(translations.bg['chips.addPlaceholder']).first().waitFor();

  await form.evaluate((el) => {
    el.readonly = true;
  });
  await page.waitForFunction(
    (el) => {
      const fields = [
        ...el.shadowRoot.querySelectorAll(
          '.jsonforms-chip-entry input, .jsonforms-chip-entry select',
        ),
      ];
      return fields.length === 4 && fields.every((field) => field.disabled);
    },
    await form.elementHandle(),
  );
  assert.equal(await form.getByRole('button', { name: /^Remove / }).count(), 0);
  await form.evaluate((el) => el.remove());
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

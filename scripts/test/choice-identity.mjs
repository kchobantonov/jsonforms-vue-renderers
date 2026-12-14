import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };

import searchSchema from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/schema.json' with { type: 'json' };
import searchTranslations from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/translations.json' with { type: 'json' };

const { input, expected } = behavior.find(({ id }) => id === 'port-choice-reload');

async function mountChoice(page, tag, choices, mode, initial = input.data) {
  await page.evaluate(
    ({ tag, schema, initial, mode }) => {
      const form = document.createElement(tag);
      const choice = { type: 'Control', scope: '#/properties/choice', label: 'Choice' };
      let formSchema = { type: 'object', properties: { choice: schema } };
      let data = { choice: initial };
      if (mode === 'radio') choice.options = { format: 'radio', vertical: true };
      if (mode === 'table') {
        formSchema = { type: 'array', items: formSchema };
        data = [data];
        form.uischema = { type: 'Control', scope: '#', options: { table: true } };
      } else {
        form.uischema = choice;
      }
      form.schema = formSchema;
      form.data = data;
      form.choiceChanges = [];
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        form.choiceChange = change.data;
        form.choiceChanges.push(change);
      });
      document.body.append(form);
    },
    { tag, schema: choices, initial, mode },
  );
  return page.locator(tag).last();
}

async function assertChoiceSelection(form, mode, label) {
  if (mode === 'radio') {
    assert.ok(await form.getByRole('radio', { name: label, exact: true }).isChecked());
  } else if (mode === 'table' && (await form.locator('select').count())) {
    const selected = await form.locator('select').evaluate((el) => el.selectedOptions[0]?.text);
    assert.equal(selected?.trim(), label);
  } else {
    const tag = await form.evaluate((el) => el.localName);
    if (tag.endsWith('vuetify')) {
      await form.locator('input[role="combobox"]').blur();
      await form
        .page()
        .waitForFunction(
          ([el, text]) =>
            [
              ...el.shadowRoot.querySelectorAll(
                'input[role="combobox"], .v-select__selection-text, .v-autocomplete__selection-text',
              ),
            ].some((node) => (node.value ?? node.textContent).trim() === text),
          [await form.elementHandle(), label],
        );
      return;
    }
    const selected = {
      antdv: '.ant-select-selection-item',
      shadcn: '[role="combobox"]',
    };
    await form.locator(selected[tag.split('-').at(-1)]).filter({ hasText: label }).waitFor();
  }
}

async function choose(form, mode, label) {
  if (mode === 'radio') {
    await form.getByRole('radio', { name: label, exact: true }).click();
    return;
  }
  if (mode === 'table' && (await form.locator('select').count())) {
    await form.locator('select').selectOption({ label });
    return;
  }
  const tag = await form.evaluate((el) => el.localName);
  if (tag.endsWith('antdv')) {
    await form.locator('.ant-select').click();
    await form.locator('.ant-select-item-option').getByText(label, { exact: true }).click();
  } else {
    const trigger = tag.endsWith('vuetify')
      ? form.locator('.v-select .v-field').last()
      : form.getByRole('combobox').last();
    await trigger.click();
    await form.getByRole('option').filter({ hasText: label }).click();
  }
}

async function assertStoredChoice(page, form, mode, value) {
  await page.waitForFunction(
    ([el, mode, expected]) => {
      const data = el.choiceChange ?? el.data;
      const actual = mode === 'table' ? data[0]?.choice : data?.choice;
      return JSON.stringify(actual) === JSON.stringify(expected);
    },
    [await form.elementHandle(), mode, value],
  );
}

export async function testChoiceIdentity(page, tag) {
  await testOutsideEnum(page, tag);
  const schema = { enum: [...input.schema.enum, null, false, 0] };
  const initialLabel = JSON.stringify(input.schema.enum[expected.selectedChoiceIndex]);
  for (const mode of ['dropdown', 'radio', 'table']) {
    const form = await mountChoice(page, tag, schema, mode);
    await form
      .getByRole(mode === 'radio' ? 'radio' : 'combobox')
      .first()
      .waitFor();
    if (mode === 'radio') {
      assert.equal(await form.locator('[aria-orientation="vertical"]').count(), 1);
    }
    await choose(form, mode, JSON.stringify(schema.enum[1]));
    await assertStoredChoice(page, form, mode, schema.enum[1]);
    await form.evaluate(
      (el, { original, table }) => {
        const choice = JSON.parse(JSON.stringify(original));
        el.data = table ? [{ choice }] : { choice };
      },
      { original: input.data, table: mode === 'table' },
    );
    await assertChoiceSelection(form, mode, initialLabel);
    assert.equal(
      await form.evaluate((el, table) => {
        const data = el.choiceChange ?? el.data;
        return typeof (table ? data[0].choice : data.choice);
      }, mode === 'table'),
      expected.storedValueType,
    );
    await choose(form, mode, 'null');
    await assertStoredChoice(page, form, mode, null);
    await choose(form, mode, 'false');
    await assertStoredChoice(page, form, mode, false);
    if (mode === 'radio') {
      await form.evaluate((el) => {
        el.data = { choice: 'unknown choice' };
      });
      await form.getByRole('radio', { checked: true }).waitFor({ state: 'hidden' });
      await assertStoredChoice(page, form, mode, 'unknown choice');
    }
    await form.evaluate((el) => el.remove());
  }

  const oneOf = {
    oneOf: input.schema.enum.map((value, index) => ({
      const: value,
      title: `Option ${index + 1}`,
    })),
  };
  for (const mode of ['dropdown', 'radio']) {
    const form = await mountChoice(page, tag, oneOf, mode);
    await form
      .getByRole(mode === 'radio' ? 'radio' : 'combobox')
      .first()
      .waitFor();
    await assertChoiceSelection(form, mode, 'Option 1');
    await choose(form, mode, 'Option 2');
    await assertStoredChoice(page, form, mode, input.schema.enum[1]);
    await form.evaluate((el) => el.remove());
  }
}

async function testOutsideEnum(page, tag) {
  const { input, expected } = behavior.find(({ id }) => id === 'outside-enum');
  for (const mode of ['dropdown', 'radio', 'table']) {
    const form = await mountChoice(page, tag, input.schema, mode, input.data);
    try {
      await form
        .getByRole(mode === 'radio' ? 'radio' : 'combobox')
        .first()
        .waitFor();
      const handle = await form.elementHandle();
      try {
        await page.waitForFunction((el) => el.choiceChanges.length > 0, handle);
      } finally {
        await handle.dispose();
      }
      const events = await form.evaluate((el) => el.choiceChanges);
      const values = events.map(({ data }) => (mode === 'table' ? data[0].choice : data.choice));
      const transitions = values.filter(
        (value, index) => value !== (values[index - 1] ?? input.data),
      );
      assert.equal(values.at(-1), expected.data);
      assert.equal(transitions.length, expected.changes);
      assert.ok(events.at(-1).errors.some(({ keyword }) => keyword === 'enum'));
      // An explicit choice still repairs the imported value through the normal editor.
      await choose(form, mode, input.schema.enum[0]);
      await assertStoredChoice(page, form, mode, input.schema.enum[0]);
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

export async function testChoiceSearch(page, tag) {
  const handler = searchSchema.properties.handler;
  const origin = searchSchema.properties.origin;
  const selection = { origin: 'Portland', handler: 'ops' };
  await page.evaluate(
    ({ tag, handler, origin, translations, selection }) => {
      const form = document.createElement(tag);
      const control = (key, label, autocomplete) => ({
        type: 'Control',
        scope: '#/properties/' + key,
        label,
        options: { autocomplete },
        ...(key === 'handler' ? { i18n: 'handler' } : {}),
      });
      form.schema = { type: 'object', properties: { origin, handler } };
      form.uischema = {
        type: 'VerticalLayout',
        elements: [
          control('origin', 'Searchable office', true),
          control('handler', 'Searchable team', true),
          control('origin', 'Plain office', false),
          control('handler', 'Default team'),
        ],
      };
      form.locale = 'bg';
      form.translations = translations;
      form.data = selection;
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        form.choiceChange = change.data;
      });
      document.body.append(form);
    },
    { tag, handler, origin, translations: searchTranslations, selection },
  );
  const form = page.locator(tag).last();
  const options = tag.endsWith('antdv')
    ? form.locator('.ant-select-item-option')
    : form.getByRole('option');
  const dropdowns = form.getByRole('combobox');
  const selector = tag.endsWith('vuetify')
    ? '.v-autocomplete input[role="combobox"]'
    : 'input[role="combobox"]:not([readonly])';
  const queryInputs = form.locator(selector);
  await page.waitForFunction(
    (el) => el.shadowRoot.querySelectorAll('[role="combobox"]').length >= 4,
    await form.elementHandle(),
  );
  assert.equal(await queryInputs.count(), 2, 'search must be opt-in');

  const office = queryInputs.nth(0);
  await office.fill('AcRa');
  await options.filter({ hasText: 'Sacramento' }).waitFor();
  await options.filter({ hasText: 'Portland' }).waitFor({ state: 'hidden' });
  assert.equal(await form.evaluate((el) => (el.choiceChange ?? el.data).origin), 'Portland');
  await options.filter({ hasText: 'Sacramento' }).click();
  await assertChoiceField(form, 'origin', 'Sacramento');

  const team = queryInputs.nth(1);
  await team.fill('eng');
  await form.getByText(searchTranslations.bg['enum.noMatches'], { exact: true }).waitFor();
  await team.press('Enter');
  assert.equal(await form.evaluate((el) => (el.choiceChange ?? el.data).handler), 'ops');
  await team.fill('ЖЕН');
  await options.filter({ hasText: searchTranslations.bg['handler.eng'] }).waitFor();
  await options
    .filter({ hasText: searchTranslations.bg['handler.fin'] })
    .waitFor({ state: 'hidden' });
  await team.press('ArrowDown');
  await page.keyboard.press('Enter');
  await assertChoiceField(form, 'handler', 'eng');

  await form.evaluate((el) => {
    el.config = { autocomplete: true };
  });
  await page.waitForFunction(
    ([el, selector]) => el.shadowRoot.querySelectorAll(selector).length === 3,
    [await form.elementHandle(), selector],
  );
  assert.ok(
    await dropdowns.nth(2).evaluate((el, selector) => !el.matches(selector), selector),
    'local false overrides config',
  );
  await form.evaluate((el) => el.remove());

  const table = await mountChoice(page, tag, handler, 'table');
  await table.evaluate((el) => {
    el.config = { autocomplete: true };
    el.data = [{ choice: 'ops' }];
  });
  const cell = table.locator(selector).first();
  await cell.fill('inan');
  const finance = tag.endsWith('antdv')
    ? table.locator('.ant-select-item-option')
    : table.getByRole('option');
  await finance.filter({ hasText: 'Finance' }).click();
  await assertStoredChoice(page, table, 'table', 'fin');
  await table.evaluate((el) => el.remove());
}

async function assertChoiceField(form, name, value) {
  await form
    .page()
    .waitForFunction(
      ([el, name, value]) => (el.choiceChange ?? el.data)[name] === value,
      [await form.elementHandle(), name, value],
    );
}

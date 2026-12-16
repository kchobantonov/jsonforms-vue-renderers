import assert from 'node:assert/strict';
import sample from '@chobantonov/jsonforms-extended-spec/examples/array-choices/schema.json' with { type: 'json' };

async function inspectReadonlyChoices(form, tag, original) {
  await form.evaluate((el) => (el.readonly = true));
  const vuetify = tag.endsWith('vuetify');
  const input = vuetify
    ? form.locator('.v-autocomplete input[role="combobox"]')
    : form.getByRole('textbox', { name: 'Team choices' });
  await input.waitFor({ timeout: 5000 });
  assert.equal(await input.isEnabled(), true);
  assert.equal(await input.evaluate((el) => el.readOnly), true);
  assert.equal(await input.getAttribute('aria-invalid'), 'true');
  const trigger = vuetify ? form.locator('.v-autocomplete .v-field') : input;
  await trigger.click({ timeout: 5000 });
  await input.focus();
  assert.ok(await input.evaluate((el) => el.getRootNode().activeElement === el));
  for (const key of ['Backspace', 'Delete', 'ArrowDown', 'Enter', 'x']) await input.press(key);

  const expected = ['legacy', 'Object choice', 'String one', 'legacy'];
  if (vuetify) {
    const labels = await form.locator('.v-chip__content').allTextContents();
    assert.deepEqual(
      labels.map((label) => label.trim()),
      expected,
    );
    assert.equal(await input.getAttribute('aria-expanded'), 'false');
  } else {
    assert.equal(await input.inputValue(), expected.join(', '));
  }
  await form.getByRole('listbox').waitFor({ state: 'hidden', timeout: 3000 });
  assert.equal(await form.getByRole('button', { name: 'Clear value', exact: true }).count(), 0);
  assert.deepEqual(await form.evaluate((el) => el.multiChoice), original);
  await input.blur();
  await form.evaluate((el) => (el.readonly = false));
}

export async function testMultiChoice(page, tag) {
  const original = ['legacy', { b: 2, a: 1 }, '1', 'legacy'];
  const schema = {
    ...sample.properties.teams,
    title: 'Team choices',
    minItems: 2,
    maxItems: 5,
    items: {
      oneOf: [
        { title: 'Object choice', const: { a: 1, b: 2 } },
        { title: 'String one', const: '1' },
        { title: 'Numeric one', const: 1 },
        { title: 'False choice', const: false },
      ],
    },
  };
  await page.evaluate(
    ({ tag, schema, original }) => {
      const form = document.createElement(tag);
      form.schema = { type: 'object', properties: { teams: schema } };
      form.data = { teams: original };
      form.config = { restrict: true, separateReadonlyFromDisabled: true };
      form.uischema = {
        type: 'Control',
        scope: '#/properties/teams',
        options: { variant: 'multi-select', autocomplete: true },
      };
      form.addEventListener('change', ({ detail }) => {
        const [event] = Array.isArray(detail) ? detail : [detail];
        form.multiChoice = event.data.teams;
      });
      document.body.append(form);
    },
    { tag, schema, original },
  );
  const form = page.locator(tag).last();
  const combo = form.getByRole('combobox').first();
  const shadcn = tag.endsWith('shadcn');
  const antdv = tag.endsWith('antdv');
  await combo.waitFor();
  const search = shadcn
    ? form.getByPlaceholder('Search choices')
    : antdv
      ? combo
      : form.locator('.v-autocomplete input[role=combobox]');
  const menuItems = antdv ? form.locator('.ant-select-item-option') : form.getByRole('option');
  const option = (label) => menuItems.filter({ hasText: label });

  async function open() {
    if ((await combo.getAttribute('aria-expanded')) === 'true') return;
    if (shadcn) {
      await combo.press('Enter');
    } else if (antdv) {
      await form.locator('.ant-select-selector').click();
    } else {
      await form.locator('.v-autocomplete .v-field').click();
    }
    await search.waitFor();
    await menuItems.first().waitFor({ timeout: 5000 });
  }

  async function change(expected) {
    try {
      await page.waitForFunction(
        ([el, expected]) => JSON.stringify(el.multiChoice) === JSON.stringify(expected),
        [await form.elementHandle(), expected],
        { timeout: 8000 },
      );
    } catch {
      assert.deepEqual(await form.evaluate((el) => el.multiChoice), expected);
    }
  }

  await open();
  await inspectReadonlyChoices(form, tag, original);
  await open();
  await search.fill('MeRiC');
  await option('Numeric one').waitFor();
  await option('String one').waitFor({ state: 'hidden' });
  await option('Numeric one').click();
  await change([...original, 1]);

  await open();
  await search.fill('');
  const falseChoice = option('False choice');
  await falseChoice.waitFor();
  if (antdv) {
    assert.match(await falseChoice.getAttribute('class'), /option-disabled/);
  } else {
    assert.equal(await falseChoice.getAttribute('aria-disabled'), 'true');
  }
  await option('legacy').last().click();
  await change([...original.slice(0, -1), 1]);

  await open();
  await search.fill('');
  await option('Object choice').click();
  await change(['legacy', '1', 1]);
  await open();
  await search.fill('');
  await option('String one').click();
  await change(['legacy', 1]);

  await open();
  await search.fill('');
  const minimumChoice = option('Numeric one');
  await minimumChoice.waitFor();
  if (antdv) {
    assert.match(await minimumChoice.getAttribute('class'), /option-disabled/);
  } else {
    assert.equal(await minimumChoice.getAttribute('aria-disabled'), 'true');
  }
  await form.evaluate((el) => el.remove());
}

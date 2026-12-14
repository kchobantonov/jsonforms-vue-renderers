import assert from 'node:assert/strict';
import sample from '@chobantonov/jsonforms-extended-spec/examples/array-choices/schema.json' with { type: 'json' };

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
      form.config = { restrict: true };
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

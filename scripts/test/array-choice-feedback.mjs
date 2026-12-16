import assert from 'node:assert/strict';
import { nativeChoiceButton } from './chips.mjs';
import example from '@chobantonov/jsonforms-extended-spec/examples/array-choices/schema.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/array-choices/data.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/array-choices/translations.json' with { type: 'json' };

export async function testArrayChoiceFeedback(page, tag) {
  const schema = example.properties.imported;
  await page.evaluate(
    ({ tag, schema, data, translations }) => {
      const form = document.createElement(tag);
      form.schema = {
        type: 'object',
        properties: {
          multi: { ...schema, title: 'Multi choice' },
          checks: { ...schema, title: 'Checkbox choices' },
        },
      };
      form.uischema = {
        type: 'VerticalLayout',
        elements: [
          { type: 'Control', scope: '#/properties/checks' },
          { type: 'Control', scope: '#/properties/multi', options: { variant: 'multi-select' } },
        ],
      };
      form.data = { checks: data, multi: data };
      form.config = { separateReadonlyFromDisabled: true };
      form.translations = translations;
      form.addEventListener('change', ({ detail }) => {
        const [event] = Array.isArray(detail) ? detail : [detail];
        form.choiceFeedbackData = event.data;
      });
      document.body.append(form);
    },
    { tag, schema, data: data.imported, translations },
  );

  const form = page.locator(tag).last();
  const checkGroup = form.getByRole('group', { name: 'Checkbox choices' });
  const combo = form.getByRole('combobox', { name: 'Multi choice' }).last();
  const message = translations.en['error.enum'];
  const email = checkGroup.getByRole('checkbox', { name: 'Email', exact: true });
  await email.waitFor();
  await combo.waitFor();
  await assertFeedback(form, checkGroup, message);
  await assertFeedback(form, combo, message);
  const feedbackId = (await combo.getAttribute('aria-describedby'))
    ?.split(' ')
    .find((id) => id.endsWith('-choice-feedback'));
  assert.ok(feedbackId);
  assert.deepEqual(await form.evaluate((el) => el.choiceFeedbackData ?? el.data), {
    checks: data.imported,
    multi: data.imported,
  });

  const remove = form.getByRole('button', { name: 'Remove Fax', exact: true }).first();
  await form.evaluate((el) => {
    el.readonly = true;
  });
  await remove.waitFor({ state: 'detached' });
  await assertFeedback(form, checkGroup, message);
  await inspectReadonlyOptions(checkGroup);
  await assertValue(form, 'checks', data.imported);
  await form.evaluate((el) => {
    el.readonly = false;
  });
  await remove.waitFor();
  await nativeChoiceButton(remove, tag).press('Enter');
  await assertValue(form, 'checks', ['Email']);
  assert.ok(await email.isChecked());

  if (tag.endsWith('shadcn')) {
    await combo.press('Enter');
    await form.getByRole('option', { name: 'Fax', exact: true }).click();
  } else if (tag.endsWith('antdv')) {
    await form.locator('.ant-select-selector').click();
    await form.locator('.ant-select-item-option').getByText('Fax', { exact: true }).click();
  } else {
    await form.locator('.v-select .v-field').click();
    await form.getByRole('option', { name: 'Fax', exact: true }).click();
  }
  await assertValue(form, 'multi', ['Email']);
  await form.locator('.jsonforms-choice-feedback').first().waitFor({ state: 'detached' });
  assert.ok(!(await combo.getAttribute('aria-describedby'))?.split(' ').includes(feedbackId));
  await form.evaluate((el) => el.remove());
}

async function inspectReadonlyOptions(group) {
  const checkboxes = await group.getByRole('checkbox').all();
  for (const input of checkboxes) {
    const checked = await input.isChecked();
    assert.ok(await input.isEnabled());
    assert.equal(await input.getAttribute('aria-readonly'), 'true');
    await input.focus();
    assert.ok(await input.evaluate((el) => el.getRootNode().activeElement === el));
    await input.click({ timeout: 5000 });
    assert.equal(await input.isChecked(), checked);
    for (const key of ['Space', 'Enter']) {
      await input.press(key);
      assert.equal(await input.isChecked(), checked);
    }
  }
}

async function assertFeedback(form, input, expected) {
  await form.page().waitForFunction(
    ([element, message]) => {
      const ids = element.getAttribute('aria-describedby')?.split(' ') ?? [];
      return ids.some((id) => {
        const target = element.getRootNode().getElementById(id);
        return target?.textContent.includes('Fax') && target.textContent.includes(message);
      });
    },
    [await input.elementHandle(), expected],
    { timeout: 8000 },
  );
}

async function assertValue(form, field, expected) {
  await form
    .page()
    .waitForFunction(
      ([el, field, expected]) =>
        JSON.stringify(el.choiceFeedbackData?.[field]) === JSON.stringify(expected),
      [await form.elementHandle(), field, expected],
    );
}

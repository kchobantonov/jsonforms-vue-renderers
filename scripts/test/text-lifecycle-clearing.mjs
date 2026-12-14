import assert from 'node:assert/strict';
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const suggestionLabel = 'Изчисти предложението';
const durationLabel = 'Изчисти продължителността';
const suggestionSchema = {
  type: 'string',
  anyOf: [{ type: 'string', enum: ['Alpha', 'Beta'] }, { type: 'string' }],
};
const durationSchema = { type: 'string', format: 'duration' };

function formInputs(schema, value, table = false) {
  const row = { type: 'object', properties: { value: schema }, required: ['value'] };
  return {
    schema: table ? { type: 'array', items: row } : row,
    data: table ? [{ value }] : { value },
    uischema: table
      ? {
          type: 'Control',
          scope: '#',
          options: {
            table: true,
            cells: { value: { placeholder: 'Editable value', showActions: true } },
          },
        }
      : {
          type: 'Control',
          scope: '#/properties/value',
          options: { placeholder: 'Editable value' },
        },
    locale: 'bg',
    translations: {
      bg: { 'control.clearValue': suggestionLabel, 'duration.clear': durationLabel },
    },
  };
}

async function waitForRequired(page, form, table = false) {
  const handle = await form.elementHandle();
  try {
    await page.waitForFunction(
      ({ element, path }) =>
        element.latestErrors?.some(
          (error) =>
            error.keyword === 'required' &&
            error.instancePath === path &&
            error.params.missingProperty === 'value',
        ),
      { element: handle, path: table ? '/0' : '' },
    );
  } finally {
    await handle.dispose();
  }
  assert.deepEqual(await form.evaluate((element) => element.latestData), table ? [{}] : {});
}

async function testSuggestionClear(page, tag) {
  const form = await mountTemplateForm(page, tag, formInputs(suggestionSchema, 'Alpha'));
  const field = form.locator('input[id$="-input"]').first();
  const clear = form.getByRole('button', { name: suggestionLabel, exact: true });
  try {
    assert.equal(await field.inputValue(), 'Alpha');
    await page.mouse.move(0, 0);
    await waitForClearVisibility(page, clear, false);
    await field.focus();
    await waitForClearVisibility(page, clear, true);

    await field.fill('Queued free text');
    await activateClear(page, clear);
    await clear.waitFor({ state: 'detached' });
    await field.and(page.locator(':focus')).waitFor();
    await waitForRequired(page, form);
    assert.equal(await field.inputValue(), '');

    await field.evaluate((input) => {
      input.dispatchEvent(
        new CompositionEvent('compositionstart', { bubbles: true, composed: true }),
      );
      input.value = 'Composing';
      input.dispatchEvent(
        new InputEvent('input', { bubbles: true, composed: true, isComposing: true }),
      );
    });
    assert.equal(await field.inputValue(), 'Composing');
    assert.deepEqual(await form.evaluate((element) => element.latestData), {});
    await clear.click();
    await clear.waitFor({ state: 'detached' });
    await field.evaluate((input) => {
      input.value = 'Stale completion';
      input.dispatchEvent(
        new CompositionEvent('compositionend', { bubbles: true, composed: true }),
      );
    });
    await waitForRequired(page, form);
    assert.equal(await field.inputValue(), '');
    await field.and(page.locator(':focus')).waitFor();
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testDurationClear(page, tag, table) {
  const form = await mountTemplateForm(page, tag, formInputs(durationSchema, 'PT1H', table));
  const field = form.locator('input[id$="-input"]').first();
  const clear = form.getByRole('button', { name: durationLabel, exact: true });
  try {
    assert.equal(await field.inputValue(), 'PT1H');
    await page.mouse.move(0, 0);
    await waitForClearVisibility(page, clear, false);
    await field.fill('PT2');
    assert.equal(await field.getAttribute('aria-invalid'), 'true');
    await activateClear(page, clear, 'Space');
    await field.and(page.locator(':focus')).waitFor();
    await waitForRequired(page, form, table);

    await field.fill('PT3H');
    await form.getByRole('button', { name: 'Choose duration', exact: true }).click();
    const picker = form.getByRole('group', { name: 'Choose duration', exact: true });
    const hours = picker.getByRole('textbox', { name: 'Hours', exact: true });
    await hours.fill('9007199254740992');
    const apply = picker.getByRole('button', { name: 'OK', exact: true });
    assert.ok(await apply.isDisabled());
    await clear.evaluate((button) => button.click());
    await picker.waitFor({ state: 'hidden' });
    await field.and(page.locator(':focus')).waitFor();
    await waitForRequired(page, form, table);
    await clear.waitFor({ state: 'detached' });
    assert.equal(await field.inputValue(), '');
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testTextLifecycleClearing(page, tag) {
  await testSuggestionClear(page, tag);
  await testDurationClear(page, tag, false);
  await testDurationClear(page, tag, true);
}

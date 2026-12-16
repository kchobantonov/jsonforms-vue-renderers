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

export async function testReferencedSuggestions(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      definitions: {
        suggestions: { enum: ['Alpha', 'Beta'] },
        custom: { type: 'string', maxLength: 8 },
      },
      properties: {
        value: {
          anyOf: [{ $ref: '#/definitions/suggestions' }, { $ref: '#/definitions/custom' }],
        },
      },
    },
    uischema: { type: 'Control', scope: '#/properties/value' },
    data: {},
  });
  const field = form.locator('input[id$="-input"]').first();
  async function waitForValue(value) {
    await page.waitForFunction(
      ([tag, value]) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.value === value,
      [tag, value],
    );
  }
  try {
    await field.waitFor();
    if (tag.endsWith('shadcn')) {
      assert.deepEqual(
        await form
          .locator('datalist option')
          .evaluateAll((items) => items.map(({ value }) => value)),
        ['Alpha', 'Beta'],
      );
      await field.fill('Alpha');
      await field.press('Tab');
    } else {
      await field.fill('Al');
      const options = tag.endsWith('antdv')
        ? form.locator('.ant-select-item-option')
        : form.getByRole('option');
      await options.filter({ hasText: 'Alpha' }).click();
    }
    await waitForValue('Alpha');
    await field.fill('Custom');
    await field.press('Tab');
    await waitForValue('Custom');
    await field.fill('Custom text');
    await field.press('Tab');
    await waitForValue('Custom text');
    assert.ok(
      await form.evaluate((el) => el.latestErrors.some(({ keyword }) => keyword === 'maxLength')),
    );

    await form.evaluate((el) => {
      el.schema = {
        type: 'object',
        properties: {
          value: {
            anyOf: [
              { enum: ['Alpha', 2], title: 'Fixed values' },
              { type: 'string', title: 'Text' },
            ],
          },
        },
      };
      el.data = { value: 2 };
    });
    const fixedValues = form.getByRole('tab', { name: 'Fixed values', exact: true });
    await fixedValues.waitFor();
    assert.equal(await fixedValues.getAttribute('aria-selected'), 'true');
    await waitForValue(2);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testSuggestionCells(page, tag) {
  // Vuetify's object columns use control dispatch. A primitive row uses its cell registry.
  const primitive = tag.endsWith('vuetify');
  const valueSchema = {
    anyOf: [{ $ref: '#/definitions/suggestions' }, { $ref: '#/definitions/custom' }],
  };
  const items = primitive
    ? { type: 'string', ...valueSchema }
    : { type: 'object', properties: { value: valueSchema } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      definitions: {
        suggestions: { enum: ['Alpha', 'Beta'] },
        custom: { type: 'string', maxLength: 8 },
      },
      items,
    },
    uischema: { type: 'Control', scope: '#', options: { table: true } },
    data: primitive ? ['Alpha', 'Second'] : [{ value: 'Alpha' }, { value: 'Second' }],
  });
  const first = form.locator('tbody [data-array-table-row="0"]');
  const field = first.locator('input[id$="-input"]');
  async function waitForValue(value) {
    await page.waitForFunction(
      ([tag, value, primitive]) => {
        const row = [...document.querySelectorAll(tag)].at(-1)?.latestData?.[0];
        return (primitive ? row : row?.value) === value;
      },
      [tag, value, primitive],
      { timeout: 5000 },
    );
  }
  try {
    assert.equal(await field.inputValue({ timeout: 5000 }), 'Alpha');
    if (tag.endsWith('shadcn')) {
      assert.deepEqual(
        await first
          .locator('datalist option')
          .evaluateAll((items) => items.map(({ value }) => value)),
        ['Alpha', 'Beta'],
      );
      await field.fill('Beta', { timeout: 5000 });
      await field.press('Tab');
    } else {
      await field.fill('Be', { timeout: 5000 });
      const options = tag.endsWith('antdv')
        ? form.locator('.ant-select-item-option')
        : form.getByRole('option');
      await options.filter({ hasText: 'Beta' }).click({ timeout: 5000 });
    }
    await waitForValue('Beta');
    await field.fill('Custom text', { timeout: 5000 });
    await field.press('Tab');
    await waitForValue('Custom text');
    const { latestData, latestErrors } = await form.evaluate((el) => ({
      latestData: el.latestData,
      latestErrors: el.latestErrors,
    }));
    assert.equal(primitive ? latestData[1] : latestData[1].value, 'Second');
    const path = primitive ? '/0' : '/0/value';
    assert.ok(
      latestErrors.some(
        ({ keyword, instancePath }) => keyword === 'maxLength' && instancePath === path,
      ),
    );
    await form.evaluate((el) => {
      el.config = { separateReadonlyFromDisabled: true };
      el.readonly = true;
    });
    assert.equal(await field.isEditable(), false);
    assert.equal(await field.isEnabled(), true);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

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

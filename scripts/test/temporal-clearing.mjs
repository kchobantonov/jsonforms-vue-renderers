import assert from 'node:assert/strict';
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const label = 'Изчисти стойността';
const samples = {
  date: '2026-12-12',
  time: '10:30:00Z',
  'date-time': '2026-12-12T10:30:00Z',
};

function temporalClearFixture(format, value, presentation) {
  const table = presentation !== 'control';
  const grid = presentation === 'grid';
  const item = {
    type: 'object',
    required: ['value'],
    properties: {
      value: { type: 'string', format },
      locked: { type: 'string', format },
    },
  };
  const editable = { placeholder: editablePlaceholder };
  const locked = { placeholder: 'Locked temporal value', clearable: false };
  const data = { value, locked: value };
  return {
    schema: table ? { type: 'array', items: item } : item,
    data: table ? [data] : data,
    uischema: table
      ? {
          type: 'Control',
          scope: '#',
          options: {
            table: true,
            cells: { value: editable, locked },
            ...(grid ? { variant: 'ag-grid', agGridOptions: { animateRows: false } } : {}),
          },
        }
      : {
          type: 'VerticalLayout',
          elements: [
            { type: 'Control', scope: '#/properties/value', options: editable },
            { type: 'Control', scope: '#/properties/locked', options: locked },
          ],
        },
    locale: 'bg',
    translations: { bg: { 'control.clearValue': label } },
  };
}

const editablePlaceholder = 'Editable temporal value';

async function verifyClear(page, tag, format, value, presentation) {
  const form = await mountTemplateForm(
    page,
    tag,
    temporalClearFixture(format, value, presentation),
  );
  const field = form.getByPlaceholder(editablePlaceholder);
  const clear = form.getByRole('button', { name: label, exact: true });
  try {
    await field.waitFor();
    await page.mouse.move(0, 0);
    await clear.waitFor();
    assert.equal(await clear.count(), 1);
    await waitForClearVisibility(page, clear, false);
    await field.hover();
    await waitForClearVisibility(page, clear, true);
    await page.mouse.move(0, 0);
    if (presentation === 'control') {
      await form.evaluate((element) => (element.readonly = true));
      await clear.waitFor({ state: 'detached' });
      await form.evaluate((element) => (element.readonly = false));
      await clear.waitFor();
    }
    await field.focus();
    await waitForClearVisibility(page, clear, true);
    await activateClear(page, clear);
    await field.and(page.locator(':focus')).waitFor();
    assert.equal(await field.inputValue(), '');
    await clear.waitFor({ state: 'detached' });

    await verifyClearOutcome(form, format, value, presentation);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function verifyClearOutcome(form, format, value, presentation) {
  const page = form.page();
  const table = presentation !== 'control';
  const retainsEmptyString = presentation === 'grid' && format !== 'date';
  const expectedError = retainsEmptyString
    ? { keyword: 'format', instancePath: '/0/value', params: { format } }
    : {
        keyword: 'required',
        instancePath: table ? '/0' : '',
        params: { missingProperty: 'value' },
      };
  const handle = await form.elementHandle();
  try {
    await page.waitForFunction(
      ({ element, expected }) =>
        element.latestErrors?.some(
          (error) =>
            error.keyword === expected.keyword &&
            error.instancePath === expected.instancePath &&
            Object.entries(expected.params).every(([key, value]) => error.params[key] === value),
        ),
      { element: handle, expected: expectedError },
    );
  } finally {
    await handle.dispose();
  }
  const after = retainsEmptyString ? { value: '', locked: value } : { locked: value };
  assert.deepEqual(await form.evaluate((element) => element.latestData), table ? [after] : after);
}

export async function testTemporalClearing(page, tag) {
  const presentations = tag.endsWith('vuetify')
    ? ['control', 'table', 'grid']
    : ['control', 'table'];
  for (const [format, value] of Object.entries(samples)) {
    for (const presentation of presentations)
      await verifyClear(page, tag, format, value, presentation);
  }
}

export async function testReadonlyTemporal(page, tag) {
  const vuetify = tag.endsWith('vuetify');
  const shadcn = tag.endsWith('shadcn');
  const fields = Object.keys(samples);
  const item = {
    type: 'object',
    properties: Object.fromEntries(fields.map((format) => [format, { type: 'string', format }])),
  };
  const options = (format) => ({
    placeholder: `Inspect ${format}`,
    showActions: true,
    okLabel: 'Apply temporal draft',
  });
  for (const presentation of ['control', 'table', 'grid']) {
    const table = presentation !== 'control';
    const data = table ? [samples] : samples;
    const form = await mountTemplateForm(page, tag, {
      schema: table ? { type: 'array', items: item } : item,
      data,
      config: { separateReadonlyFromDisabled: true },
      uischema: table
        ? {
            type: 'Control',
            scope: '#',
            options: {
              table: true,
              cells: Object.fromEntries(fields.map((format) => [format, options(format)])),
              ...(presentation === 'grid' ? { variant: 'ag-grid' } : {}),
            },
          }
        : {
            type: 'VerticalLayout',
            elements: fields.map((format) => ({
              type: 'Control',
              scope: `#/properties/${format}`,
              options: options(format),
            })),
          },
    });
    const apply = form.getByRole('button', { name: 'Apply temporal draft', exact: true });
    const openDate = async () => {
      if (vuetify) return;
      const trigger = shadcn
        ? form.getByRole('button', { name: 'Choose date', exact: true })
        : form.getByPlaceholder('Inspect date', { exact: true });
      await trigger.click();
      await apply.waitFor({ timeout: 5000 }).catch((error) => {
        throw new Error(`Failed to open the ${tag} ${presentation} date picker`, { cause: error });
      });
    };
    try {
      await openDate();
      await form.evaluate((el) => (el.readonly = true));
      await apply.waitFor({ state: 'hidden', timeout: 5000 });
      for (const format of fields) {
        const field = form.getByPlaceholder(`Inspect ${format}`, { exact: true });
        await inspectReadonlyField(field, `${tag} ${presentation} ${format}`);
      }
      if (vuetify && presentation === 'grid') {
        assert.ok(
          await form.getByRole('button', { name: 'Choose date', exact: true }).isDisabled(),
        );
      }
      assert.equal(await apply.isVisible(), false);
      await form.getByRole('button', { name: 'Clear value' }).waitFor({ state: 'detached' });
      assert.deepEqual(await form.evaluate((el) => el.latestData), data);

      await form.evaluate((el) => (el.readonly = false));
      await openDate();
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

async function inspectReadonlyField(field, context) {
  const displayed = await field.inputValue();
  assert.ok(displayed, context);
  assert.equal(await field.isEnabled(), true, context);
  await field.click();
  const inputState = await field.evaluate((input) => ({
    readonly: input.readOnly,
    focused: input.getRootNode().activeElement === input,
  }));
  assert.deepEqual(inputState, { readonly: true, focused: true }, context);
  await field.press('ArrowDown');
  await field.press('Enter');
  await field.press('Backspace');
  await field.press('9');
  assert.equal(await field.inputValue(), displayed, context);
}

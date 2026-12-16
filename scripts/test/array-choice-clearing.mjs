import assert from 'node:assert/strict';
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { nativeChoiceButton } from './chips.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const clearLabel = 'Изчисти избраните стойности';
const initial = ['Email', 'Imported', 'Imported'];

function arrayChoiceControl(presentation) {
  const free = presentation === 'free chips';
  const variant = free ? 'chips' : presentation === 'checkboxes' ? undefined : presentation;
  return {
    schema: {
      type: 'object',
      properties: {
        lock: { type: 'boolean' },
        channels: {
          type: 'array',
          title: 'Delivery channels',
          uniqueItems: !free,
          minItems: 1,
          maxItems: 4,
          items: free ? { type: 'string' } : { type: 'string', enum: ['Email', 'SMS'] },
        },
      },
    },
    data: { channels: initial, lock: false },
    uischema: {
      type: 'Control',
      scope: '#/properties/channels',
      options: { variant, restrict: true, autocomplete: presentation === 'multi-select' },
      rule: {
        effect: 'DISABLE',
        condition: { scope: '#/properties/lock', schema: { const: true } },
      },
    },
    locale: 'bg',
    translations: { bg: { 'control.clearValue': clearLabel } },
  };
}

function getArrayChoiceInput(form, tag, presentation) {
  if (presentation === 'checkboxes') return form.getByRole('checkbox', { name: 'Email' });
  if (presentation === 'free chips')
    return form.getByRole('textbox', { name: 'Delivery channels' });
  if (tag.endsWith('vuetify')) {
    return form.locator('input[role="combobox"]');
  }
  return form.getByRole('combobox');
}

function referenceArrayChoices(fixture, constraints) {
  const array = fixture.schema.properties.channels;
  fixture.schema.$schema = 'https://json-schema.org/draft/2020-12/schema';
  fixture.schema.$defs = { channels: { ...array, minItems: 0 } };
  fixture.schema.properties.channels = { $ref: '#/$defs/channels', ...constraints };
  return fixture;
}

async function verifyArrayChoiceClear(page, tag, presentation) {
  const fixture = referenceArrayChoices(arrayChoiceControl(presentation), { minItems: 1 });
  const form = await mountTemplateForm(page, tag, fixture);
  const field = getArrayChoiceInput(form, tag, presentation);
  const clear = form.getByRole('button', { name: clearLabel, exact: true });
  const updateOptions = (changes) =>
    form.evaluate((el, next) => {
      el.uischema = { ...el.uischema, options: { ...el.uischema.options, ...next } };
    }, changes);
  try {
    await field.waitFor();
    assert.equal(await clear.count(), 0);
    await updateOptions({ restrict: false });
    await clear.waitFor();
    await updateOptions({ clearable: false });
    await clear.waitFor({ state: 'detached' });
    await updateOptions({ clearable: true });
    await clear.waitFor();

    await form.evaluate((el) => (el.readonly = true));
    await clear.waitFor({ state: 'detached' });
    await form.evaluate((el) => (el.readonly = false));
    await clear.waitFor();
    await form.evaluate((el) => (el.data = { ...el.data, lock: true }));
    await clear.waitFor({ state: 'detached' });
    await form.evaluate((el) => (el.data = { ...el.data, lock: false }));
    await clear.waitFor();
    assert.deepEqual(await form.evaluate((el) => el.latestData.channels), initial);

    await page.mouse.move(0, 0);
    await waitForClearVisibility(page, clear, false);
    await field.hover({ force: true });
    await waitForClearVisibility(page, clear, true);
    await page.mouse.move(0, 0);
    await field.focus();
    await waitForClearVisibility(page, clear, true);
    if (presentation.endsWith('chips')) await nativeChoiceButton(clear, tag).waitFor();
    await activateClear(page, clear, presentation === 'free chips' ? 'Enter' : 'Space');
    await field.and(page.locator(':focus')).waitFor();
    await clear.waitFor({ state: 'detached' });

    const handle = await form.elementHandle();
    try {
      await page.waitForFunction(
        (el) =>
          el.latestErrors?.some(
            (error) => error.keyword === 'minItems' && error.instancePath === '/channels',
          ),
        handle,
      );
      assert.deepEqual(await form.evaluate((el) => el.latestData), { channels: [], lock: false });
    } finally {
      await handle.dispose();
    }
  } catch (cause) {
    throw new Error(`${tag} ${presentation} clear-all`, { cause });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testArrayChoiceClearing(page, tag) {
  for (const presentation of ['checkboxes', 'multi-select', 'chips', 'free chips']) {
    await verifyArrayChoiceClear(page, tag, presentation);
  }
}

export async function testArrayChoiceContains(page, tag, root = false) {
  for (const presentation of ['checkboxes', 'multi-select', 'chips', 'free chips']) {
    const fixture = referenceArrayChoices(arrayChoiceControl(presentation), {
      allOf: [{ $ref: '#/$defs/requiredChoice' }],
    });
    fixture.schema.$defs.requiredChoice = { contains: { const: 'Email' } };
    fixture.data.channels = ['Email', 'SMS'];
    if (root) {
      const { $schema, $defs, properties } = fixture.schema;
      fixture.schema = { $schema, $defs, ...properties.channels };
      fixture.uischema = { ...fixture.uischema, scope: '#', rule: undefined };
      fixture.data = fixture.data.channels;
    }
    const form = await mountTemplateForm(page, tag, fixture);
    const field = getArrayChoiceInput(form, tag, presentation);
    const clear = form.getByRole('button', { name: clearLabel, exact: true });
    try {
      await field.waitFor();
      assert.equal(await clear.count(), 0, presentation);
      if (presentation === 'checkboxes') {
        assert.equal(await field.isDisabled(), true);
        await form.getByRole('checkbox', { name: 'SMS', exact: true }).click();
      } else {
        const buttons = {
          'jsonforms-vue-antdv': '.ant-select-selection-item-remove',
          'jsonforms-vue-shadcn': 'button[aria-label="Remove SMS"]',
          'jsonforms-vue-vuetify': '.v-chip__close',
        };
        const remove =
          presentation === 'multi-select'
            ? form.locator(buttons[tag])
            : form.getByRole('button', { name: 'Remove SMS', exact: true });
        assert.equal(await remove.count(), 1);
        await remove.click();
      }
      assert.deepEqual(
        await form.evaluate((el, root) => (root ? el.latestData : el.latestData.channels), root),
        ['Email'],
      );
      await form.evaluate((el) => {
        el.uischema = { ...el.uischema, options: { ...el.uischema.options, restrict: false } };
      });
      await clear.waitFor();
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

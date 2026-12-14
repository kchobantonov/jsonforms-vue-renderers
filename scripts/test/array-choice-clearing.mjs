import assert from 'node:assert/strict';
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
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
  if (presentation === 'multi-select' && tag.endsWith('vuetify')) {
    return form.locator('input[role="combobox"]');
  }
  return form.getByRole('combobox');
}

async function verifyArrayChoiceClear(page, tag, presentation) {
  const form = await mountTemplateForm(page, tag, arrayChoiceControl(presentation));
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

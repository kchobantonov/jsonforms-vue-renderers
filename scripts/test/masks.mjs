import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/string-controls/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/string-controls/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/string-controls/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/string-controls/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/string-controls/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

async function changeMaskComposition(page, tag, temporal) {
  const initial = temporal ? '2026-10-21' : '111222';
  const partial = temporal ? '2026-1' : '12x';
  const complete = temporal ? '2026-11-04' : '123456';
  const options = temporal
    ? { mask: true, dateFormat: 'YYYY-MM-DD', placeholder: 'Before' }
    : { mask: ['###-###'], placeholder: 'Before' };
  const control = { type: 'Control', scope: '#/properties/note', label: 'Masked value', options };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { note: { type: 'string', ...(temporal ? { format: 'date' } : {}) } },
    },
    data: { note: initial },
    uischema: control,
  });
  try {
    const before = form.getByPlaceholder('Before');
    await before.evaluate((el) => (el.dataset.maskIdentity = 'original'));
    assert.equal(await before.inputValue(), temporal ? initial : '111-222');
    await startMaskComposition(before, partial);
    assert.equal(await before.inputValue(), partial);
    assert.equal(await form.evaluate((el) => el.latestValidity.pending), true);

    await form.evaluate((el, ui) => (el.uischema = ui), {
      ...control,
      label: 'Updated label',
      options: { ...options, placeholder: 'After' },
    });
    const after = form.getByPlaceholder('After');
    await after.waitFor({ timeout: 3000 });
    assert.equal(await after.getAttribute('data-mask-identity'), 'original');
    assert.equal(await form.evaluate((el) => el.latestData.note), initial);
    assert.equal(await form.evaluate((el) => el.latestValidity.pending), true);
    assert.equal(await after.inputValue(), partial);
    assert.equal(await after.evaluate((el) => el.getRootNode().activeElement === el), true);
    await finishMaskComposition(after, complete);
    assert.equal(await form.evaluate((el) => el.latestData.note), complete);

    await startMaskComposition(after, partial);
    await form.evaluate((el, ui) => (el.uischema = ui), {
      ...control,
      options: {
        ...options,
        placeholder: 'Changed mask',
        ...(temporal ? { dateFormat: 'DD/MM/YYYY' } : { mask: '##-####' }),
      },
    });
    const changed = form.getByPlaceholder('Changed mask');
    await changed.waitFor();
    await finishMaskComposition(changed, temporal ? '2026-12-06' : '654321');
    assert.equal(await form.evaluate((el) => el.latestData.note), complete);
    assert.equal(await form.evaluate((el) => el.latestValidity.pending), false);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

function startMaskComposition(field, text) {
  return field.evaluate((input, value) => {
    input.focus();
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    input.value = value;
    input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
  }, text);
}

function finishMaskComposition(field, text) {
  return field.evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: value }));
  }, text);
}

export async function testMaskPresentationUpdates(page, tag) {
  await changeMaskComposition(page, tag, false);
  await changeMaskComposition(page, tag, true);
}

async function mountStrings(page, tag, layout = uischema, locale = 'en') {
  await page.evaluate(
    ({ tag, config, data, schema, translations, layout, locale }) => {
      const form = document.createElement(tag);
      form.config = config;
      form.data = data;
      form.schema = schema;
      form.uischema = layout;
      form.translations = translations;
      form.locale = locale;
      form.addEventListener('change', ({ detail }) => {
        [form.stringResult] = Array.isArray(detail) ? detail : [detail];
      });
      document.body.append(form);
    },
    { tag, config, data, schema, translations, layout, locale },
  );
  return page.locator(tag).last();
}

export async function testMaskedStrings(page, tag) {
  await testMaskPresentationUpdates(page, tag);
  await testSpecializedFormatsWithMask(page, tag);
  await testAuthoredMaskSelection(page, tag);
  await testMaskedTextCells(page, tag);
  if (tag.endsWith('-vuetify')) await testMaskedTextCells(page, tag, true);
  const form = await mountStrings(page, tag);
  await form.getByText('Input masks', { exact: true }).click();
  const booking = form.getByLabel('Booking reference', { exact: true });
  const phone = form.getByLabel('Contact phone', { exact: true });
  const account = form.getByLabel('Account number', { exact: true });
  assert.equal(await booking.inputValue(), '482-913');
  assert.equal(await phone.inputValue(), '+1 (503) 555-0142');
  assert.equal(await account.inputValue(), '1234 5678 9012');
  assert.deepEqual(await form.evaluate((element) => element.stringResult.data), data);

  await booking.fill('98x76');
  await booking.press('Tab');
  await expectStored(page, form, 'bookingReference', '9876');
  assert.equal(await booking.inputValue(), '987-6');
  await booking.evaluate((input) => {
    input.focus();
    input.setSelectionRange(4, 4);
  });
  await booking.press('Backspace');
  assert.equal(await booking.inputValue(), '987-6');
  assert.equal(await booking.evaluate((input) => input.selectionStart), 3);
  await booking.press('Backspace');
  await booking.press('Tab');
  await expectStored(page, form, 'bookingReference', '986');
  await booking.press('Tab');
  const clear = form.getByRole('button', { name: 'Clear value', exact: true });
  await clear.and(page.locator(':focus')).press('Enter');
  await expectStored(page, form, 'bookingReference', undefined);
  await booking.and(page.locator(':focus')).waitFor();

  await phone.fill('5035550199');
  await phone.press('Tab');
  await expectStored(page, form, 'contactPhone', '+1 (503) 555-0199');

  await account.fill('12345678');
  await account.press('Tab');
  await expectStored(page, form, 'accountNumber', '12345678');
  assert.equal(await account.inputValue(), '1234 5678');

  await form.getByText('Custom mask tokens', { exact: true }).click();
  const bay = form.getByLabel('Bay label', { exact: true });
  await bay.fill('É2té');
  await bay.press('Tab');
  await expectStored(page, form, 'bayLabel', 'Été');
  await bay.evaluate((input) => {
    input.focus();
    input.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true, composed: true }),
    );
    input.value = '不1';
    input.dispatchEvent(
      new InputEvent('input', { bubbles: true, composed: true, isComposing: true }),
    );
  });
  assert.equal(await bay.inputValue(), '不1');
  assert.equal(await form.evaluate((element) => element.stringResult.data.bayLabel), 'Été');
  await bay.evaluate((input) => {
    input.value = '不';
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, composed: true }));
  });
  await expectStored(page, form, 'bayLabel', '不');
  const deck = form.getByLabel('Deck position', { exact: true });
  await deck.fill('XcB49');
  await deck.press('Tab');
  await expectStored(page, form, 'deckPosition', 'B49');
  assert.equal(await deck.inputValue(), 'B-49');
  const gate = form.getByLabel('Gate code', { exact: true });
  await gate.fill('12');
  await gate.press('Tab');
  await expectStored(page, form, 'gateCode', '12');
  assert.equal(await gate.inputValue(), '12-');
  await form
    .getByText('The gate code is four digits; this one is incomplete.', { exact: true })
    .waitFor();

  await form.getByText('Fallback behavior', { exact: true }).click();
  const legacy = form.getByLabel('Legacy reference', { exact: true });
  assert.equal(await legacy.inputValue(), 'PENDING-REVIEW');
  await legacy.fill('234567');
  await legacy.press('Tab');
  await expectStored(page, form, 'legacyReference', '234567');
  assert.equal(await legacy.inputValue(), '234-567');
  assert.equal(await form.getByLabel('Scheduled meeting', { exact: true }).count(), 1);
  await form.evaluate((element) => element.remove());
}

async function testMaskedTextCells(page, tag, grid = false) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          reference: { type: 'string', pattern: '^\\d{6}$', maxLength: 6 },
          notes: { type: 'string' },
          accessCode: { type: 'string', format: 'password' },
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#',
      options: {
        ...(grid ? { variant: 'ag-grid' } : { table: true }),
        cells: {
          reference: { mask: '###-###', placeholder: 'Booking reference' },
          notes: { placeholder: 'Shipping notes' },
          accessCode: { mask: '###', placeholder: 'Access code' },
        },
      },
    },
    config: { mask: '##' },
    data: [{ reference: '482913', notes: 'Gate 6A', accessCode: 'Example-4' }],
  });
  const reference = form.getByPlaceholder('Booking reference', { exact: true });
  const notes = form.getByPlaceholder('Shipping notes', { exact: true });
  const password = form.getByPlaceholder('Access code', { exact: true });
  try {
    assert.equal(await reference.inputValue(), '482-913');
    assert.equal(await password.getAttribute('type'), 'password');
    assert.equal(await password.inputValue(), 'Example-4');
    await notes.fill('Gate 14B');
    await notes.press('Tab');
    await reference.fill('98x76');
    await reference.press('Tab');
    assert.equal(await reference.inputValue(), '987-6');
    await reference.and(form.locator('[aria-invalid="true"]')).waitFor();
    assert.deepEqual(await form.evaluate((el) => el.latestData), [
      { reference: '9876', notes: 'Gate 14B', accessCode: 'Example-4' },
    ]);
    await reference.fill('123-456');
    await reference.press('Tab');
    await reference.and(form.locator('[aria-invalid="true"]')).waitFor({ state: 'hidden' });
    assert.equal(await form.evaluate((el) => el.latestData[0].reference), '123456');

    await form.evaluate((el) => {
      el.config = { ...el.config, tokens: { '#': '[' } };
    });
    await form
      .getByText('Invalid mask token pattern.', { exact: true })
      .first()
      .waitFor({ state: 'attached' });
    const feedback = await reference.evaluate((input) => {
      const id = input.getAttribute('aria-describedby');
      const described = input.getRootNode().getElementById(id)?.textContent;
      const alert = input.closest('[data-cell-content]')?.querySelector('[role="alert"]');
      return described ?? alert?.textContent;
    });
    assert.match(feedback ?? '', /Invalid mask token pattern\./);
    assert.equal(await reference.inputValue(), '123456');
    assert.equal(await form.evaluate((el) => el.latestValidity.valid), true);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testAuthoredMaskSelection(page, tag) {
  const maskDefaults = { mask: '###-###', tokens: { L: '\\p{L}' } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        notes: { type: 'string', title: 'Shipping notes' },
        depot: { type: 'string', title: 'Depot code' },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/notes' },
        { type: 'Control', scope: '#/properties/depot', options: { mask: 'LL-LL' } },
      ],
    },
    config: maskDefaults,
    data: { notes: 'Gate 14', depot: 'ÉAcd' },
  });
  const notes = form.getByRole('textbox', { name: 'Shipping notes', exact: true });
  const depot = form.getByRole('textbox', { name: 'Depot code', exact: true });
  try {
    await notes.fill('Gate 27B');
    await notes.press('Tab');
    assert.equal(await notes.inputValue(), 'Gate 27B');
    assert.equal(await depot.inputValue(), 'ÉA-cd');
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      notes: 'Gate 27B',
      depot: 'ÉAcd',
    });

    await form.evaluate((el, defaults) => {
      el.config = { ...defaults, returnMaskedValue: true };
    }, maskDefaults);
    assert.equal(await depot.inputValue(), 'ÉAcd');
    assert.equal(await form.evaluate((el) => el.latestData.depot), 'ÉAcd');
    await depot.fill('ÉBcd');
    await depot.press('Tab');
    assert.equal(await form.evaluate((el) => el.latestData.depot), 'ÉB-cd');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testSpecializedFormatsWithMask(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        estimate: { $ref: '#/definitions/estimate' },
        tint: { type: 'string' },
      },
      definitions: { estimate: { type: 'string', format: 'duration' } },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/estimate', options: { mask: '##-##' } },
        {
          type: 'Control',
          scope: '#/properties/tint',
          options: { format: 'color', mask: '##-##', colorSaveFormat: 'rgb' },
        },
      ],
    },
    data: { estimate: 'PT1H30M', tint: '#123456' },
  });
  try {
    await form
      .getByRole('button', { name: 'Choose duration', exact: true })
      .waitFor({ timeout: 4000 });
    const tint = form.locator('input[id$="/tint-input"]');
    await tint.fill('hsl(120,100%,50%)');
    await tint.press('Tab');
    assert.deepEqual(await form.evaluate((element) => element.latestData), {
      estimate: 'PT1H30M',
      tint: 'rgb(0, 255, 0)',
    });
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testTextClearing(page, tag) {
  const controls = uischema.elements[0].elements[0].elements.filter((entry) => entry.scope);
  controls.push({
    type: 'Control',
    scope: '#/properties/bookingReference',
    rule: { effect: 'DISABLE', condition: { scope: '#', schema: { type: 'object' } } },
  });
  const form = await mountStrings(page, tag, { type: 'VerticalLayout', elements: controls }, 'bg');
  const labels = translations.bg;
  const clear = form.getByRole('button', { name: labels['control.clearValue'], exact: true });
  const focused = (locator) => locator.and(page.locator(':focus'));
  try {
    assert.ok(
      await form.getByLabel(labels['bookingReference.label'], { exact: true }).isDisabled(),
    );
    for (const key of ['contactName', 'officeCity', 'meetingNotes']) {
      const text = form.getByLabel(labels[`${key}.label`], { exact: true });
      assert.equal(await text.inputValue(), data[key]);
      await text.press('Tab');
      await focused(clear).waitFor();
      const field = await text.boundingBox();
      const action = await focused(clear).boundingBox();
      assert.ok(action.x + action.width / 2 > field.x + field.width / 2);
      await focused(clear).press('Space');
      await expectStored(page, form, key, undefined);
      await focused(text).waitFor();
      assert.equal(await text.inputValue(), '');
    }
    assert.equal(await clear.count(), 0);
    const result = await form.evaluate((element) => element.stringResult);
    assert.ok(result.errors.some((error) => error.params.missingProperty === 'contactName'));

    const name = form.getByLabel(labels['contactName.label'], { exact: true });
    await name.fill('Queued text');
    await name.press('Tab');
    await focused(clear).press('Enter');
    await expectStored(page, form, 'contactName', undefined);
    assert.equal(await name.inputValue(), '');
    await focused(name).waitFor();

    await name.evaluate((input) => {
      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      input.value = '文字';
      input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
    });
    await clear.click();
    await name.evaluate((input) => {
      input.value = '文字';
      input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '文字' }));
    });
    assert.equal(await name.inputValue(), '');
    await expectStored(page, form, 'contactName', undefined);

    await form.evaluate((element, initial) => {
      element.data = initial;
      element.uischema = {
        ...element.uischema,
        elements: element.uischema.elements.map((entry, index) => ({
          ...entry,
          options: {
            ...entry.options,
            ...(index === 0 ? { clearable: false } : { readonly: true, clearable: true }),
          },
        })),
      };
    }, data);
    await form
      .getByLabel(labels['meetingNotes.label'], { exact: true })
      .and(form.locator('[readonly]'))
      .waitFor();
    await name.focus();
    assert.equal(await name.inputValue(), data.contactName);
    assert.equal(await clear.count(), 0);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function expectStored(page, form, key, value) {
  await page.waitForFunction(
    ([element, key, value]) => element.stringResult?.data[key] === value,
    [await form.elementHandle(), key, value],
  );
}

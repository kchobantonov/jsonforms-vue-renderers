import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/string-controls/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/string-controls/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/string-controls/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/string-controls/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/string-controls/uischema.json' with { type: 'json' };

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

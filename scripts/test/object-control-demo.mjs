import assert from 'node:assert/strict';
import data from '@chobantonov/jsonforms-extended-spec/examples/object-control/data.json' with { type: 'json' };
import registry from '@chobantonov/jsonforms-extended-spec/examples/object-control/uischemas.json' with { type: 'json' };
import { downloadDemoForm, importDemoForm } from './form-document.mjs';
import { setDemoLocale } from './demo-drawers.mjs';
import { assertRejectedPropertyTooltip } from './additional-properties.mjs';

async function assertBefore(first, second) {
  await second.waitFor();
  const successor = await second.elementHandle();
  try {
    assert.ok(
      await first.evaluate(
        (input, other) =>
          Boolean(input.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING),
        successor,
      ),
    );
  } finally {
    await successor.dispose();
  }
}

export async function testObjectControlDemo(page, origin, tag, webcomponent) {
  await page.goto(
    `${origin}#/examples/spec-object-control?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const textbox = (name) => page.getByRole('textbox', { name, exact: true });
  const edit = async (name, value) => {
    const field = textbox(name);
    await field.fill(value);
    await field.press('Tab');
  };

  const required = page.getByText('This field is required.', { exact: true });
  await required.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await assertBefore(textbox('Legal name'), textbox('Trading name'));
  await edit('Legal name', 'Cascade Supplies LLC');
  await required.waitFor({ state: 'hidden' });

  await tab('Explicit detail').click();
  await assertBefore(textbox('Phone'), textbox('Email'));
  await tab('Appointment').click();
  assert.ok(await textbox('Appointment').inputValue());

  await tab('Registry and fallback').click();
  await assertBefore(textbox('Postcode'), textbox('City'));
  assert.equal(
    Number(await page.getByLabel('Latitude', { exact: true }).inputValue()),
    data.address.geo.lat,
  );
  await assertBefore(textbox('Contact name'), textbox('Gate code'));
  assert.equal(await textbox('For office').inputValue(), data.notes.forOffice);
  await required.waitFor();
  await edit('City', 'Portland');
  await required.waitFor({ state: 'hidden' });

  await tab('Group layouts').click();
  await page.getByText('Object group', { exact: true }).waitFor();
  await page.getByText('Nested group', { exact: true }).waitFor();
  assert.equal(await textbox('Permit').inputValue(), data.compliance.permit);

  await tab('Object validation').click();
  const preference = page.getByRole('img', {
    name: 'Fill in at least one preference.',
    exact: true,
  });
  const rejected = page
    .locator('[data-rejected-properties]')
    .and(page.getByRole('img', { name: /legacyZone.*This object does not allow that property/ }));
  const dependency = page.getByText('A purchase order needs a cost centre.', { exact: true });
  await preference.waitFor();
  await assertRejectedPropertyTooltip(
    page,
    tag,
    rejected,
    '"legacyZone": This object does not allow that property.',
  );
  await dependency.waitFor();

  await setDemoLocale(page, tag, 'bg', 'Bulgarian (bg)');
  await tab('Валидация на обекти').click();
  await page.getByRole('img', { name: 'Попълнете поне една настройка.', exact: true }).waitFor();
  await setDemoLocale(page, tag, 'en', 'English (en)');
  await tab('Object validation').click();
  await edit('Language', 'English');
  await edit('Cost centre', 'Operations');
  await preference.waitFor({ state: 'hidden' });
  await dependency.waitFor({ state: 'hidden' });
  await rejected.waitFor();

  await tab('Static and dynamic fields').click();
  const dynamicField = textbox('department').filter({ visible: true });
  await dynamicField.last().waitFor();
  const group = tag.endsWith('antdv')
    ? '.ant-card'
    : tag.endsWith('shadcn')
      ? 'fieldset'
      : '.v-card';
  const boundaries = await dynamicField.evaluateAll(
    (inputs, selector) =>
      inputs.map((input) => {
        const boundary = input.closest(selector);
        return {
          titled: boundary?.textContent.includes('Static and dynamic fields'),
          references: [...(boundary?.querySelectorAll('input') ?? [])].filter(
            (field) => field.value === 'REF-104',
          ).length,
          additionalEditors: boundary?.querySelectorAll('[class$="-additional-properties"]').length,
        };
      }),
    group,
  );
  assert.deepEqual(boundaries, [
    { titled: true, references: 1, additionalEditors: 1 },
    { titled: false, references: 1, additionalEditors: 1 },
  ]);

  await tab('Data').click();
  const { document } = await downloadDemoForm(page);
  assert.deepEqual(document.data, {
    ...data,
    identity: { ...data.identity, legalName: 'Cascade Supplies LLC' },
    address: { ...data.address, city: 'Portland' },
    preferences: { language: 'English' },
    billing: { ...data.billing, costCentre: 'Operations' },
  });
  assert.deepEqual(document.uischemas, registry);
  await importDemoForm(page, 'object-control.form.json', document);
  await tab('Registry and fallback').click();
  await assertBefore(textbox('Postcode'), textbox('City'));
  assert.equal(await textbox('City').inputValue(), 'Portland');
}

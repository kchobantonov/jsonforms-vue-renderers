import assert from 'node:assert/strict';
import schema from '@chobantonov/jsonforms-extended-spec/examples/array-choices/schema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

export async function testChoiceRequired(page, tag) {
  const cases = [
    { name: 'Channel', options: {}, role: 'combobox', required: true },
    { name: 'Destination', options: { autocomplete: true }, role: 'combobox', required: true },
    { name: 'Delivery', options: { format: 'radio' }, role: 'radiogroup', required: true },
    { name: 'Backup', options: { format: 'radio' }, role: 'radiogroup', required: false },
    { name: 'Alerts', options: { variant: 'multi-select' }, role: 'combobox', required: true },
    { name: 'Subscriptions', options: {}, role: 'group', required: true },
  ];
  const values = { type: 'string', enum: ['First', 'Second'] };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        Channel: values,
        Destination: {
          oneOf: [
            { const: 'First', title: 'First' },
            { const: 'Second', title: 'Second' },
          ],
        },
        Delivery: values,
        Backup: values,
        Alerts: { type: 'array', uniqueItems: true, items: values },
        Subscriptions: { type: 'array', uniqueItems: true, items: values },
      },
      required: cases.filter(({ required }) => required).map(({ name }) => name),
    },
    uischema: {
      type: 'VerticalLayout',
      elements: cases.map(({ name, options }) => ({
        type: 'Control',
        scope: `#/properties/${name}`,
        label: name,
        options,
      })),
    },
    data: {},
    translations: { bg: { 'control.required': 'Задължително поле' } },
  });
  const check = async () => {
    for (const { name, role, required } of cases.filter(({ role }) => role !== 'group')) {
      const field = form.getByRole(role, { name, exact: true });
      await field.waitFor();
      assert.equal(
        (await field.getAttribute('aria-required')) === 'true',
        required,
        `${name} required state`,
      );
    }
  };
  const group = form.getByRole('group', { name: 'Subscriptions', exact: true });
  try {
    await check();
    await assertCheckboxGroupRequirement(group, 'Required field');
    await form.evaluate((element) => {
      element.config = { hideRequiredAsterisk: true };
      element.locale = 'bg';
    });
    await check();
    await assertCheckboxGroupRequirement(group, 'Задължително поле');
    const { validity, data } = await form.evaluate((element) => ({
      validity: element.latestValidity,
      data: element.latestData,
    }));
    assert.equal(validity.valid, false);
    assert.deepEqual(validity.errors.map(({ params }) => params.missingProperty).sort(), [
      'Alerts',
      'Channel',
      'Delivery',
      'Destination',
      'Subscriptions',
    ]);
    assert.deepEqual(data, {});
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function assertCheckboxGroupRequirement(group, message) {
  assert.equal(await group.getAttribute('aria-required'), null);
  assert.equal(await group.locator('[aria-required="true"], [required]').count(), 0);
  const descriptions = await group.evaluate((element) =>
    (element.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .map((id) => element.getRootNode().getElementById(id)?.textContent?.trim()),
  );
  assert.ok(
    descriptions.includes(message),
    'The required description belongs to the checkbox group',
  );
}

export async function testChoiceGroups(page, tag) {
  await testChoiceRequired(page, tag);
  const { channels, alerts, bonded } = schema.properties;
  const structured = { b: 2, a: 1 };
  const imported = { unexpected: true };
  await page.evaluate(
    ({ tag, channels, alerts, bonded, structured, imported }) => {
      const form = document.createElement(tag);
      const control = (key, label, options) => ({
        type: 'Control',
        scope: '#/properties/' + key,
        label,
        options,
      });
      const radio = { type: 'string', enum: ['Radio first', 'Radio second'] };
      const radioChoice = {
        type: 'string',
        oneOf: [
          { const: 'live', title: 'Published' },
          { const: 'draft', title: 'Draft' },
        ],
      };
      const teams = {
        type: 'array',
        uniqueItems: true,
        items: {
          oneOf: [
            { title: 'Object choice', const: { a: 1, b: 2 } },
            { title: 'String one', const: '1' },
            { title: 'Numeric one', const: 1 },
            { title: 'False choice', const: false },
          ],
        },
      };
      form.schema = {
        type: 'object',
        properties: { radio, radioChoice, channels, alerts, bonded, teams },
      };
      form.uischema = {
        type: 'VerticalLayout',
        elements: [
          control('radio', 'Scoped radio', { format: 'radio' }),
          control('radio', 'Horizontal radio', { format: 'radio', vertical: false }),
          control('radioChoice', 'Publication', { format: 'radio' }),
          control('channels', 'Horizontal channels', { vertical: false }),
          control('channels', 'Vertical channels', { vertical: true }),
          control('alerts', 'Multiple alerts', { variant: 'multi-select' }),
          control('bonded', 'Bounded offices'),
          control('teams', 'Typed choices'),
          control('channels', 'Table channels', { table: true }),
        ],
      };
      form.config = {
        restrict: true,
        vertical: true,
        jsonformsExtended: { radio: { vertical: true } },
      };
      form.data = {
        radio: 'Radio first',
        radioChoice: 'live',
        channels: ['Email'],
        alerts: ['Email'],
        bonded: ['Dover', 'Felixstowe'],
        teams: [imported, structured, '1'],
      };
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        form.choiceGroupChange = change.data;
      });
      document.body.append(form);
    },
    { tag, channels, alerts, bonded, structured, imported },
  );
  const form = page.locator(tag).last();
  const scopedRadio = form.getByRole('radiogroup', { name: 'Scoped radio' });
  const horizontalRadio = form.getByRole('radiogroup', { name: 'Horizontal radio' });
  const horizontal = form.getByRole('group', { name: 'Horizontal channels' });
  const vertical = form.getByRole('group', { name: 'Vertical channels' });
  await assertOrientation(scopedRadio, 'vertical', 'Radio first', 'Radio second');
  await assertOrientation(horizontalRadio, 'horizontal', 'Radio first', 'Radio second');
  await assertOrientation(horizontal, 'horizontal', 'Email', 'SMS');
  await assertOrientation(vertical, 'vertical', 'Email', 'SMS');
  await horizontal.evaluate((el) => {
    el.style.maxWidth = '70px';
  });
  const wrappedEmail = await horizontal.getByText('Email', { exact: true }).boundingBox();
  const wrappedSms = await horizontal.getByText('SMS', { exact: true }).boundingBox();
  assert.ok(wrappedSms.y > wrappedEmail.y, 'choices wrap within a narrow horizontal group');
  assert.equal(await horizontal.getAttribute('aria-orientation'), 'horizontal');
  assert.equal(await form.getByRole('group', { name: 'Multiple alerts' }).count(), 0);
  await form.getByRole('combobox', { name: 'Multiple alerts' }).waitFor();
  await form.getByRole('table').last().waitFor();

  const teams = form.getByRole('group', { name: 'Typed choices' });
  const object = teams.getByRole('checkbox', { name: 'Object choice' });
  const number = teams.getByRole('checkbox', { name: 'Numeric one' });
  assert.ok(await object.isChecked());
  assert.equal(await number.isChecked(), false);
  await object.click();
  await assertChoiceValue(form, 'teams', [imported, '1']);
  await number.click();
  await assertChoiceValue(form, 'teams', [imported, '1', 1]);
  await teams.getByRole('checkbox', { name: 'False choice' }).click();
  await assertChoiceValue(form, 'teams', [imported, '1', 1, false]);

  const offices = form.getByRole('group', { name: 'Bounded offices' });
  await assertOrientation(offices, 'horizontal', 'Dover', 'Felixstowe');
  const dover = offices.getByRole('checkbox', { name: 'Dover' });
  const hull = offices.getByRole('checkbox', { name: 'Hull' });
  const tilbury = offices.getByRole('checkbox', { name: 'Tilbury' });
  assert.ok(await dover.isDisabled(), 'minimum disables removing an existing choice');
  await hull.click();
  await assertChoiceValue(form, 'bonded', ['Dover', 'Felixstowe', 'Hull']);
  assert.ok(await tilbury.isDisabled(), 'maximum disables adding a new choice');

  await form.evaluate((el) => {
    el.config = { restrict: false, vertical: true, tuple: { vertical: true } };
  });
  await assertOrientation(scopedRadio, 'horizontal', 'Radio first', 'Radio second');
  await page.waitForFunction(
    (el) => !el.matches(':disabled, [data-disabled], [aria-disabled="true"]'),
    await tilbury.elementHandle(),
  );
  await tilbury.press('Space');
  await assertChoiceValue(form, 'bonded', ['Dover', 'Felixstowe', 'Hull', 'Tilbury']);

  await form.evaluate((el) => {
    el.readonly = true;
  });
  await form
    .page()
    .waitForFunction(
      (el) =>
        el.shadowRoot.querySelectorAll(
          '[role="group"] input:not(:disabled), [role="group"] button[role="checkbox"]:not(:disabled)',
        ).length === 0,
      await form.elementHandle(),
    );
  await inspectReadonlyRadioChoices(form, horizontalRadio);
  await form.evaluate((el) => el.remove());
}

async function inspectReadonlyRadioChoices(form, enumGroup) {
  await form.evaluate((el) => {
    el.config = { ...el.config, separateReadonlyFromDisabled: true };
  });
  const oneOfGroup = form.getByRole('radiogroup', { name: 'Publication' });
  for (const [group, label, alternative] of [
    [enumGroup, 'Radio first', 'Radio second'],
    [oneOfGroup, 'Published', 'Draft'],
  ]) {
    const selected = group.getByRole('radio', { name: label, exact: true });
    const other = group.getByRole('radio', { name: alternative, exact: true });
    assert.equal(await group.getAttribute('aria-readonly'), 'true');
    assert.ok(await selected.isEnabled());
    assert.ok(await other.isEnabled());
    await selected.focus();
    assert.ok(await selected.evaluate((el) => el.getRootNode().activeElement === el));
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
      await selected.press(key);
      assert.ok(await selected.isChecked());
    }
    await other.click({ timeout: 5000 });
    assert.equal(await other.isChecked(), false);
    await selected.focus();
    await selected.press('Space');
    assert.ok(await selected.isChecked());
  }
  await assertChoiceValue(form, 'radio', 'Radio first');
  await assertChoiceValue(form, 'radioChoice', 'live');
  await form
    .getByRole('button', { name: 'Clear value', exact: true })
    .waitFor({ state: 'detached' });
  await form.evaluate((el) => (el.readonly = false));
  await oneOfGroup.getByRole('radio', { name: 'Draft', exact: true }).click();
  await assertChoiceValue(form, 'radioChoice', 'draft');
}

async function assertOrientation(group, orientation, first, second) {
  await group.waitFor();
  const groupNode = await group.elementHandle();
  const firstLabel = await group.getByText(first, { exact: true }).elementHandle();
  const secondLabel = await group.getByText(second, { exact: true }).elementHandle();
  try {
    // Read the attribute and both boxes together, including after a layout reflow.
    await group.page().waitForFunction(
      ({ group, first, second, orientation }) => {
        if (group.getAttribute('aria-orientation') !== orientation) return false;
        const a = first.getBoundingClientRect();
        const b = second.getBoundingClientRect();
        return orientation === 'vertical' ? b.y > a.y : b.x > a.x && Math.abs(b.y - a.y) < 3;
      },
      { group: groupNode, first: firstLabel, second: secondLabel, orientation },
      { timeout: 5000 },
    );
  } finally {
    await Promise.all([groupNode.dispose(), firstLabel.dispose(), secondLabel.dispose()]);
  }
}

async function assertChoiceValue(form, field, expected) {
  try {
    await form
      .page()
      .waitForFunction(
        ([el, field, expected]) =>
          JSON.stringify(el.choiceGroupChange?.[field]) === JSON.stringify(expected),
        [await form.elementHandle(), field, expected],
        { timeout: 8000 },
      );
  } catch {
    assert.deepEqual(
      await form.evaluate((el, field) => el.choiceGroupChange?.[field], field),
      expected,
      'the choice group emitted the expected value array',
    );
  }
}

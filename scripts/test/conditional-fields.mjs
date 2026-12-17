import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import fixtureConfig from '@chobantonov/jsonforms-extended-spec/examples/conditional-fields/config.json' with { type: 'json' };
import fixtureData from '@chobantonov/jsonforms-extended-spec/examples/conditional-fields/data.json' with { type: 'json' };
import fixtureSchema from '@chobantonov/jsonforms-extended-spec/examples/conditional-fields/schema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const control = (name, options) => ({ type: 'Control', scope: '#/properties/' + name, options });
const textbox = (form, name) => form.getByRole('textbox', { name });
const removeForm = (form) => form.evaluate((el) => el.remove());
const setData = (form, data) => form.evaluate((el, data) => (el.data = data), data);
const continuity = behavior.find(({ id }) => id === 'conditional-layout-editor-continuity');
const boundaries = behavior.find(({ id }) => id === 'conditional-layout-object-boundaries').input;
const emptySlot = behavior.find(({ id }) => id === 'conditional-layout-empty-container-slot');
const emptyRegion = behavior.find(({ id }) => id === 'conditional-group-empty-region-identity');
const discovery = behavior.filter(({ id }) => id.startsWith('conditional-layout-discovery-'));
const branchExamples = ['conditional-layout-business', 'conditional-layout-personal'].map((name) =>
  behavior.find(({ id }) => id === name),
);
const ignoredOptions = behavior.find(({ id }) => id === 'conditional-layout-ignored-options');
const placement = behavior.find(({ id }) => id === 'conditional-layout-placement');

function requiredMarker(field) {
  return field.evaluate((element) =>
    Array.from(element.labels ?? []).some(
      (label) =>
        label.dataset.required === 'true' ||
        label.querySelector('[data-required-marker]') !== null ||
        label.textContent.trimEnd().endsWith('*'),
    ),
  );
}

export async function assertRequiredField(field, required, marker) {
  await field.waitFor();
  assert.equal(await requiredMarker(field), marker, `${field} visual required marker`);
  assert.equal(
    await field.evaluate((el) => el.required || el.getAttribute('aria-required') === 'true'),
    required,
    `${field} accessible required state`,
  );
}

async function waitForRequiredProperty(form, property) {
  const element = await form.elementHandle();
  try {
    await form
      .page()
      .waitForFunction(
        ({ element, property }) =>
          element.latestErrors?.some(
            (error) => error.keyword === 'required' && error.params.missingProperty === property,
          ),
        { element, property },
      );
  } finally {
    await element.dispose();
  }
}

export async function testRequiredMarkers(page, tag) {
  const elements = [
    control('name'),
    control('quantity'),
    control('description', { multi: true }),
    control('city', { suggestion: ['Sofia', 'Vienna'] }),
    control('password', { format: 'password' }),
    control('note'),
  ];
  const required = ['name', 'quantity', 'description', 'city', 'password'];
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        quantity: { type: 'integer' },
        description: { type: 'string' },
        city: { type: 'string' },
        password: { type: 'string' },
        note: { type: 'string' },
      },
      required,
    },
    uischema: { type: 'VerticalLayout', elements },
    data: {},
  });
  const input = (property) =>
    form.locator(`:is(input, textarea)[id="#/properties/${property}-input"]`);
  const check = (property, required, marker) =>
    assertRequiredField(input(property), required, marker);
  try {
    for (const property of required) await check(property, true, true);
    await input('name')
      .and(form.getByRole('textbox', { name: 'Name', exact: true }))
      .waitFor();
    await input('quantity')
      .and(
        form
          .getByRole('spinbutton', { name: 'Quantity', exact: true })
          .or(form.getByRole('textbox', { name: 'Quantity', exact: true })),
      )
      .waitFor();
    await check('note', false, false);
    await form.evaluate((el) => {
      el.config = { hideRequiredAsterisk: true };
      el.uischema = {
        ...el.uischema,
        elements: el.uischema.elements.map((element, index) =>
          index === 1 ? { ...element, options: { hideRequiredAsterisk: false } } : element,
        ),
      };
    });
    for (const property of required) await check(property, true, property === 'quantity');
    await check('note', false, false);
    for (const property of required) await waitForRequiredProperty(form, property);
    assert.deepEqual(await form.evaluate((el) => el.latestData), {});
  } finally {
    await removeForm(form);
  }
}

async function testPublishedBranches(page, tag) {
  const [business] = branchExamples;
  const { schema, uischema, data } = business.input;
  const form = await mountTemplateForm(page, tag, {
    schema,
    data,
    config: { hideRequiredAsterisk: false },
    uischema: {
      ...uischema,
      elements: uischema.elements.map((element) => ({
        ...element,
        options: { part: element.scope.split('/').at(-1) },
      })),
    },
  });
  const input = (property) => form.locator(`input[id="#/properties/${property}-input"]`);
  try {
    for (const { input: authored, expected } of branchExamples) {
      await setData(form, authored.data);
      await input(expected.visibleProperties.at(-1)).waitFor();
      const visible = await form
        .locator('[data-part]')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-part')));
      assert.deepEqual(visible, expected.visibleProperties);
      for (const name of visible.filter((key) => key !== 'customerType')) {
        assert.equal(await requiredMarker(input(name)), expected.requiredProperties.includes(name));
      }
      assert.equal(expected.dataUnchanged, true);
      assert.deepEqual(await form.evaluate((el) => el.data), authored.data);
    }
    await setData(form, { ...data, purchaseOrder: '' });
    await waitForRequiredProperty(form, 'billingAddress');
    assert.equal(await input('billingAddress').count(), 0);
    assert.ok(branchExamples.every(({ expected }) => expected.originalSchemaValidation));
    assert.deepEqual(await form.evaluate((el) => el.schema), schema);
  } finally {
    await removeForm(form);
  }
}

async function testStructuralOptions(page, tag) {
  const { input, expected } = ignoredOptions;
  const uischema = structuredClone(input.uischema);
  const [category] = uischema.elements;
  category.elements[0].options.part = 'customer-heading';
  category.elements[1].options.part = 'continue-action';
  category.elements.push(control('vatNumber'));
  const form = await mountTemplateForm(page, tag, {
    schema: fixtureSchema,
    data: { ...fixtureData, customerType: 'personal' },
    config: { jsonformsExtended: { conditionalFields: input.global } },
    uischema,
  });
  try {
    await form
      .locator('[data-part="continue-action"]')
      .getByRole('button', { name: 'Continue', exact: true })
      .waitFor();
    await form
      .locator('[data-part="customer-heading"]')
      .getByText('Customer', { exact: true })
      .waitFor();
    const vat = textbox(form, /^vat number/i);
    await vat.waitFor();
    assert.equal(await vat.inputValue(), fixtureData.vatNumber);
    assert.equal(expected.projectionEnabled, false);
    assert.ok(
      expected.categoryOptionIgnored &&
        expected.labelOptionIgnored &&
        expected.buttonOptionIgnored &&
        expected.noNewProjectionOwner,
    );
  } finally {
    await removeForm(form);
  }
}

async function testPublishedPlacement(page, tag, type, variant) {
  const { input, expected } = placement;
  const business = { ...branchExamples[0].input.data, purchaseOrder: 'PO-42' };
  const personal = branchExamples[1].input.data;
  const nested = {
    type: 'VerticalLayout',
    options: { part: 'branch-area' },
    elements: [
      {
        ...control('vatNumber', { part: 'vat' }),
        rule: {
          effect: 'HIDE',
          condition: { scope: '#/properties/name', schema: { const: 'Hide VAT' } },
        },
      },
    ],
  };
  const fields = [nested, control('name', { part: 'name' }), control('nickname', { part: 'nick' })];
  const form = await mountTemplateForm(page, tag, {
    schema: branchExamples[0].input.schema,
    data: business,
    config: { hideRequiredAsterisk: false },
    uischema: {
      type,
      options: { conditionalFields: true, variant, initial: 'editor' },
      elements:
        type === 'Categorization'
          ? [
              { type: 'Category', name: 'editor', label: 'Editor', elements: fields },
              { type: 'Category', name: 'empty', label: 'Empty section', elements: [] },
            ]
          : fields,
    },
  });
  const part = (name) => form.locator(`[data-part="${name}"]`);
  const name = part('name').getByRole('textbox');
  const order = () =>
    form
      .locator('[data-part="branch-area"], [data-part="name"], [data-part="nick"]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-part')));
  let branch;
  try {
    branch = await part('branch-area').elementHandle();
    await part('vat').waitFor();
    assert.deepEqual(await order(), ['branch-area', 'name']);
    assert.equal(await requiredMarker(name), input.baseFieldRequiredInThen);
    assert.equal(await textbox(form, /^billing address/i).count(), 0);
    await setData(form, { ...business, name: 'Hide VAT' });
    await part('vat').waitFor({ state: 'hidden' });
    assert.deepEqual(await order(), ['branch-area', 'name']);
    assert.equal(await requiredMarker(name), true);
    const personalData = { ...business, ...personal };
    await setData(form, personalData);
    await part('nick').waitFor();
    assert.equal(await name.isVisible(), expected.baseFieldAlwaysVisible);
    assert.equal(await requiredMarker(name), false);
    assert.deepEqual(await order(), ['branch-area', 'name', 'nick']);
    assert.deepEqual(await form.evaluate((el) => el.latestData), personalData);
    assert.equal(
      await branch.evaluate((element) => element.isConnected),
      expected.preserveExistingSlotsForEmptiedPlainLayouts,
    );
    if (type === 'Categorization') {
      assert.equal(await form.getByText('Empty section', { exact: true }).count(), 1);
    }
    await setData(form, business);
    await part('vat').waitFor();
    assert.equal(await part('vat').getByRole('textbox').inputValue(), business.vatNumber);
  } finally {
    await branch?.dispose();
    await removeForm(form);
  }
}

async function switchWithPendingDraft(retained, vat) {
  const earlier = await vat.elementHandle();
  try {
    return await retained.evaluate(
      async (input, earlier) => {
        const root = input.getRootNode();
        const form = root.host;
        const draft = 'Ada pending';
        input.value = draft;
        input.setSelectionRange(4, 7);
        input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        const afterRemoval = new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            observer.disconnect();
            reject(new Error('The conditional field did not disappear'));
          }, 2000);
          const observer = new MutationObserver(() => {
            if (earlier.isConnected) return;
            observer.disconnect();
            clearTimeout(timeout);
            resolve({
              draft: input.value,
              retained: input.isConnected && root.activeElement === input,
              selection: [input.selectionStart, input.selectionEnd],
              committed: form.latestData.name,
            });
          });
          observer.observe(root, { childList: true, subtree: true });
        });
        form.data = { ...form.latestData, customerType: 'personal' };
        return await afterRemoval;
      },
      earlier,
      { timeout: 5000 },
    );
  } finally {
    await earlier.dispose();
  }
}

async function testAuthoredEditor(page, tag, layout, region, fixedPane = false) {
  const vatOptions = fixedPane ? { layout: { width: '160px' } } : undefined;
  const controls = [control('vatNumber', vatOptions), control('name'), control('name')];
  const category = { type: 'Category', name: 'editor', label: 'Editor', elements: controls };
  const grouped = region
    ? [{ type: 'VerticalLayout', slot: region, elements: controls }]
    : controls;
  const form = await mountTemplateForm(page, tag, {
    schema: fixtureSchema,
    data: fixtureData,
    uischema: {
      ...layout,
      options: { ...layout.options, conditionalFields: true },
      elements:
        layout.type === 'Categorization'
          ? [{ type: 'Category', label: 'Overview', elements: [] }, category]
          : grouped,
    },
  });
  const vat = textbox(form, /^vat number/i);
  const occurrences = textbox(form, /^name/i);
  const retained = occurrences.nth(1);
  await vat.waitFor();
  await retained.focus();
  await retained.evaluate((el) => {
    el.dataset.retained = 'true';
    el.setSelectionRange(1, 2);
  });
  await setData(form, { ...fixtureData, customerType: 'personal' });
  await vat.waitFor({ state: 'hidden' });
  assert.equal(await occurrences.count(), 2);
  assert.equal(await occurrences.first().getAttribute('data-retained'), null);
  assert.deepEqual(
    await retained.evaluate((el) => [
      el.dataset.retained,
      el.getRootNode().activeElement === el,
      el.selectionStart,
      el.selectionEnd,
    ]),
    ['true', true, 1, 2],
    `${tag} ${layout.options?.variant ?? layout.type} should keep its second occurrence focused`,
  );
  await setData(form, fixtureData);
  await vat.waitFor();
  assert.equal(await retained.getAttribute('data-retained'), 'true');
  assert.equal(await vat.inputValue(), fixtureData.vatNumber);
  assert.deepEqual(
    await switchWithPendingDraft(retained, vat),
    {
      draft: 'Ada pending',
      retained: true,
      selection: [4, 7],
      committed: 'Ada',
    },
    `${tag} ${layout.options?.variant ?? layout.type} ${region ?? 'body'} should retain its queued text edit`,
  );
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1).latestData?.name === 'Ada pending',
    tag,
  );
  assert.equal(await occurrences.first().inputValue(), 'Ada pending');
  assert.equal(await form.evaluate((el) => el.latestData.vatNumber), fixtureData.vatNumber);
  await removeForm(form);
}

async function testArrayItems(page, tag) {
  const detail = {
    type: 'VerticalLayout',
    options: { conditionalFields: true },
    elements: [control('vatNumber'), control('nickname'), control('name')],
  };
  const items = boundaries.arrayItemKinds.map((customerType, index) => ({
    customerType,
    name: `Account ${index + 1}`,
    nickname: `Personal ${index + 1}`,
    vatNumber: `V${index + 1}`,
  }));
  const data = { customerType: boundaries.rootKind, accounts: items };
  const form = await mountTemplateForm(page, tag, {
    data,
    schema: {
      type: 'object',
      properties: {
        customerType: { type: 'string' },
        accounts: { type: 'array', items: fixtureSchema },
      },
    },
    uischema: {
      type: 'ListWithDetail',
      scope: '#/properties/accounts',
      options: { elementLabelProp: 'name', detail },
    },
    validationMode: boundaries.validationMode,
  });
  const name = textbox(form, /^name/i);
  const vat = textbox(form, /^vat number/i);
  const nickname = textbox(form, /^nickname/i);
  await form.getByText('Account 1', { exact: true }).first().click();
  await vat.waitFor();
  assert.equal(await vat.inputValue(), 'V1');
  assert.equal(await nickname.count(), 0);
  await form.getByText('Account 2', { exact: true }).first().click();
  await nickname.waitFor();
  assert.equal(await nickname.inputValue(), 'Personal 2');
  assert.equal(await vat.count(), 0);
  await name.fill('Edited account');
  await name.press('Tab');
  await page.waitForFunction(
    (tag) =>
      [...document.querySelectorAll(tag)].at(-1).latestData?.accounts[1].name === 'Edited account',
    tag,
  );
  assert.deepEqual(await form.evaluate((el) => el.latestData), {
    ...data,
    accounts: [items[0], { ...items[1], name: 'Edited account' }],
  });
  assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);
  await form.getByText('Account 1', { exact: true }).first().click();
  await vat.waitFor();
  assert.equal(await vat.inputValue(), 'V1');
  await removeForm(form);
}

async function testRegisteredObjectDetail(page, tag) {
  const detail = {
    type: 'Group',
    label: 'Registered account fields',
    elements: [control('vatNumber', { part: 'vat' }), control('name', { part: 'name' })],
  };
  const object = {
    type: 'Control',
    scope: '#',
    options: { detail: 'REGISTERED', hideLabel: true },
  };
  const owner = {
    type: 'VerticalLayout',
    options: { conditionalFields: true },
    elements: [object],
  };
  const data = { ...fixtureData, customerType: 'personal' };
  const form = await mountTemplateForm(page, tag, {
    schema: fixtureSchema,
    data,
    uischema: owner,
    uischemas: [{ tester: '() => 5', uischema: detail }],
  });
  const vat = form.locator('[data-part="vat"]');
  try {
    await form.getByRole('textbox', { name: /^name/i }).waitFor();
    assert.equal(await vat.count(), 0);
    await setData(form, fixtureData);
    await vat.getByRole('textbox').waitFor();
    assert.equal(await vat.getByRole('textbox').inputValue(), fixtureData.vatNumber);
    await setData(form, data);
    await vat.waitFor({ state: 'detached' });
    await form.evaluate((element) => {
      const root = element.uischema;
      const [detail] = root.elements;
      element.uischema = {
        ...root,
        elements: [{ ...detail, options: { ...detail.options, conditionalFields: false } }],
      };
    });
    await vat.waitFor();
    assert.deepEqual(await form.evaluate((element) => element.latestData), data);
    assert.equal(await textbox(form, /^nickname/i).count(), 0);
  } finally {
    await removeForm(form);
  }
}

async function testGeneratedDetail(page, tag) {
  const active = { ...fixtureData, custom: 'Dynamic' };
  const form = await mountTemplateForm(page, tag, {
    schema: { ...fixtureSchema, additionalProperties: true },
    data: active,
    config: fixtureConfig,
    uischema: { type: 'Control', scope: '#', options: { detail: 'GENERATE' } },
  });
  const vat = textbox(form, /^vat number/i);
  const billing = textbox(form, /^billing address/i);
  const nick = textbox(form, /^nickname/i);
  const dynamic = textbox(form, /^custom/i);
  await vat.waitFor();
  assert.equal(await billing.inputValue(), 'London');
  assert.equal(await nick.count(), 0);
  assert.equal(await dynamic.inputValue(), 'Dynamic');
  const propertyName = textbox(form, /^property name$/i);
  await propertyName.fill('nickname');
  assert.equal(
    await form.getByRole('button', { name: 'Add property', exact: true }).isDisabled(),
    true,
  );
  await propertyName.fill('extra');
  assert.equal(
    await form.getByRole('button', { name: 'Add property', exact: true }).isEnabled(),
    true,
  );
  await billing.focus();
  await billing.evaluate((el) => (el.dataset.retained = 'true'));
  await setData(form, { ...active, customerType: 'personal', nickname: 'A' });
  await vat.waitFor({ state: 'hidden' });
  assert.equal(await nick.inputValue(), 'A');
  assert.equal(await billing.getAttribute('data-retained'), 'true');
  assert.equal(await billing.evaluate((el) => el.getRootNode().activeElement === el), true);
  assert.equal(await form.evaluate((el) => el.latestData.vatNumber), 'VAT123');
  assert.equal(await form.getByRole('button', { name: 'Rename property', exact: true }).count(), 1);
  await removeForm(form);
}

async function testPublishedDiscovery(page, tag, vector) {
  const { schema, uischema, data } = vector.input;
  const { expected } = vector;
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema,
    data,
    config: { hideRequiredAsterisk: false },
  });
  const names = uischema.elements.map(({ scope }) => scope.split('/').at(-1));
  const field = (name) => form.locator(`input[id="#/properties/${name}-input"]`);
  const waitForData = (value) =>
    page.waitForFunction(
      ({ tag, value }) => {
        const current = [...document.querySelectorAll(tag)].at(-1)?.latestData;
        if (value === null) return current === null;
        return (
          !!current && Object.entries(value).every(([key, expected]) => current[key] === expected)
        );
      },
      { tag, value },
    );

  async function checkFields(visible, required) {
    for (const name of names) {
      const shown = visible.includes(name);
      await field(name).waitFor({ state: shown ? 'visible' : 'hidden' });
      if (!shown) continue;
      await checkRequired(name, required.includes(name));
    }
  }

  async function checkRequired(name, required) {
    const marked = await requiredMarker(field(name));
    assert.equal(marked, required, `${vector.id}: required marker on ${name}`);
  }

  try {
    await checkFields(expected.businessVisibleFields, expected.businessRequiredFields);
    const personal = { ...data, kind: 'personal' };
    await setData(form, personal);
    await waitForData(personal);
    await checkFields(expected.personalVisibleFields, expected.personalRequiredFields);
    assert.deepEqual(await form.evaluate((el) => el.latestData), personal);

    const { name: _name, ...missingRequired } = data;
    await setData(form, missingRequired);
    await waitForRequiredProperty(form, 'name');
    await form.evaluate((el, ui) => {
      el.uischema = { ...ui, options: { ...ui.options, conditionalFields: false } };
    }, uischema);
    await checkRequired('name', false);

    if (expected.nullRemainsNull) {
      await form.evaluate((el, ui) => {
        el.uischema = ui;
        el.data = null;
      }, uischema);
      await waitForData(null);
      assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);
      await setData(form, data);
      await waitForData(data);
      await checkFields(expected.businessVisibleFields, expected.businessRequiredFields);
    }
  } finally {
    await removeForm(form);
  }
}

async function testConditionalDiscovery(page, tag) {
  for (const vector of discovery) {
    try {
      await testPublishedDiscovery(page, tag, vector);
    } catch (cause) {
      throw new Error(`${tag} failed ${vector.id}`, { cause });
    }
  }
}

async function testEmptyLayoutSlot(page, tag) {
  const { data, schema, uischema } = emptySlot.input;
  const [nested] = uischema.elements;
  const form = await mountTemplateForm(page, tag, {
    data,
    schema,
    uischema: {
      ...uischema,
      elements: [
        {
          ...nested,
          rule: {
            effect: 'HIDE',
            condition: { scope: '#/properties/name', schema: { const: 'Hide the slot' } },
          },
        },
      ],
    },
  });
  const slot = form.locator(`[data-part="${emptySlot.expected.slotDataPart}"]`);
  const vat = slot.getByRole('textbox');
  try {
    await slot.waitFor({ state: 'attached' });
    assert.equal(await vat.count(), emptySlot.expected.nestedLayoutChildCount);
    await slot.evaluate((element) => {
      element.dataset.original = 'true';
    });
    await setData(form, { kind: 'business', vat: 'V42' });
    await vat.waitFor();
    assert.equal(await vat.inputValue(), 'V42');
    assert.equal(await slot.getAttribute('data-original'), 'true');
    await setData(form, { kind: 'personal', vat: 'V42' });
    await vat.waitFor({ state: 'detached' });
    assert.equal(await slot.getAttribute('data-original'), 'true');
    await setData(form, { kind: 'personal', name: 'Hide the slot', vat: 'V42' });
    await slot.waitFor({ state: 'detached' });
    assert.equal(await form.evaluate((el) => el.latestData.vat), 'V42');
  } finally {
    await removeForm(form);
  }
}

async function testEmptyGroupRegion(page, tag, region, collapsible) {
  const form = await mountTemplateForm(page, tag, {
    schema: fixtureSchema,
    data: fixtureData,
    uischema: {
      type: 'Group',
      label: 'Account',
      options: { collapsible, conditionalFields: true },
      elements: [{ ...control('vatNumber'), slot: region }, control('name')],
    },
  });
  const vat = textbox(form, /^vat number/i);
  const body = form.locator('[data-group-region="body"]').getByRole('textbox', { name: /^name/i });
  try {
    assert.equal(await vat.inputValue(), fixtureData.vatNumber);
    assert.ok(
      await vat.evaluate((input, name) => !!input.closest(`[data-group-region="${name}"]`), region),
    );
    await body.focus();
    await body.evaluate((input) => {
      input.dataset.retained = 'true';
    });
    assert.deepEqual(await switchWithPendingDraft(body, vat), {
      draft: 'Ada pending',
      retained: emptyRegion.expected.sameBodyEditorInstance,
      selection: [4, 7],
      committed: 'Ada',
    });
    assert.equal(await body.getAttribute('data-retained'), 'true');
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.name === 'Ada pending',
      tag,
    );
    await setData(form, { ...fixtureData, name: 'Ada pending' });
    await vat.waitFor();
    assert.equal(await vat.inputValue(), fixtureData.vatNumber);
    assert.equal(await body.getAttribute('data-retained'), 'true');
    assert.equal(await body.evaluate((input) => input === input.getRootNode().activeElement), true);
    assert.deepEqual(await form.evaluate((el) => el.schema), fixtureSchema);
  } finally {
    await removeForm(form);
  }
}

async function testConditionalProviderPolicy(page, tag) {
  const data = { note: 'Kept' };
  const form = await mountTemplateForm(page, tag, {
    data,
    validationMode: 'NoValidation',
    schema: {
      type: 'object',
      properties: { note: { type: 'string' } },
      if: {
        type: 'object',
        dynamicDefaults: { enabled: { func: 'dynamic', args: { func: '() => true' } } },
        required: ['enabled'],
      },
      // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema conditional branch.
      then: { properties: { authorized: { type: 'string' } } },
      else: { properties: { fallback: { type: 'string' } } },
    },
    uischema: {
      type: 'VerticalLayout',
      options: { conditionalFields: true },
      elements: [control('note'), control('authorized'), control('fallback')],
    },
  });
  const allow = (enabled) =>
    form.evaluate((el, enabled) => {
      el.config = { jsonformsExtended: { security: { allowScriptEvaluation: enabled } } };
    }, enabled);
  const authorized = textbox(form, 'Authorized');
  const fallback = textbox(form, 'Fallback');
  try {
    await fallback.waitFor();
    assert.equal(await authorized.count(), 0);
    await allow(true);
    await authorized.waitFor();
    assert.equal(await fallback.count(), 0);
    assert.deepEqual(await form.evaluate((el) => el.data), data);
    await allow(false);
    await fallback.waitFor();
    assert.equal(await authorized.count(), 0);
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);
  } finally {
    await removeForm(form);
  }
}

async function testPublishedPlacementVariants(page, tag) {
  for (const type of placement.input.layouts) {
    const variants = type === 'Categorization' ? placement.input.categoryVariants : [undefined];
    for (const variant of variants) {
      try {
        await testPublishedPlacement(page, tag, type, variant);
      } catch (cause) {
        throw new Error(`${tag} conditional placement in ${variant ?? type}`, { cause });
      }
    }
  }
}

async function testAuthoredLayoutVariants(page, tag) {
  assert.equal(continuity.expected.duplicateOccurrencesRemainIndependent, true);
  for (const layout of [
    { type: 'VerticalLayout' },
    { type: 'HorizontalLayout' },
    { type: 'Group', label: 'Account' },
    { type: 'Group', label: 'Account', options: { collapsible: true } },
    { type: 'SplitLayout' },
    { type: 'HorizontalLayout', options: { variant: 'splitter' } },
    { type: 'Categorization', options: { initial: 'editor' } },
    { type: 'Categorization', options: { initial: 'editor', variant: 'stepper' } },
    { type: 'Categorization', options: { initial: 'editor', variant: 'accordion' } },
  ])
    await testAuthoredEditor(page, tag, layout);
  await testAuthoredEditor(
    page,
    tag,
    { type: 'HorizontalLayout', options: { variant: 'splitter' } },
    undefined,
    true,
  );
  await testSharedSplitterSizing(page, tag);
  for (const region of ['header', 'footer'])
    await testAuthoredEditor(page, tag, { type: 'Group', label: 'Account' }, region);
}

export async function testConditionalFields(page, tag) {
  await testConditionalProviderPolicy(page, tag);
  await testPublishedBranches(page, tag);
  await testStructuralOptions(page, tag);
  await testPublishedPlacementVariants(page, tag);
  await testAuthoredLayoutVariants(page, tag);
  await testEmptyLayoutSlot(page, tag);
  for (const region of emptyRegion.input.regions)
    for (const collapsible of emptyRegion.input.collapsible)
      await testEmptyGroupRegion(page, tag, region, collapsible);
  await testGeneratedDetail(page, tag);
  await testRegisteredObjectDetail(page, tag);
  await testArrayItems(page, tag);
  await testConditionalDiscovery(page, tag);
  await testRequiredMarkers(page, tag);
}

async function testSharedSplitterSizing(page, tag) {
  const layout = (label, fixedWidth = '160px') => ({
    type: 'HorizontalLayout',
    options: { variant: 'splitter', conditionalFields: true },
    elements: [
      control('vatNumber', { layout: { width: fixedWidth } }),
      { ...control('name'), label },
      control('purchaseOrder'),
    ],
  });
  const form = await mountTemplateForm(page, tag, {
    schema: fixtureSchema,
    data: fixtureData,
    uischema: layout('Original name'),
  });
  const split = form.locator('.jsonforms-shared-splitter');
  const pane = split.locator('[data-split-pane="1"]');
  const width = () => pane.evaluate((el) => el.getBoundingClientRect().width);
  const resize = split.getByRole('separator', { name: 'Resize pane 2' });
  try {
    await resize.waitFor();
    const initial = await width();
    await resize.press('ArrowRight');
    const resized = await width();
    assert.ok(resized > initial);
    await form.evaluate((el, ui) => (el.uischema = ui), layout('Updated name'));
    await textbox(form, 'Updated name').waitFor();
    assert.ok(Math.abs((await width()) - resized) < 1);
    await setData(form, { ...fixtureData, customerType: 'personal' });
    const vat = textbox(form, /^vat number/i);
    await vat.waitFor({ state: 'hidden' });
    await setData(form, fixtureData);
    await vat.waitFor();
    assert.ok(Math.abs((await width()) - resized) < 1);

    const resizedBasis = await pane.evaluate((el) => el.style.flexBasis);
    await form.evaluate((el, ui) => (el.uischema = ui), layout('Updated name', '200px'));
    await split.locator('[data-split-pane="0"][style*="200px"]').waitFor();
    assert.notEqual(await pane.evaluate((el) => el.style.flexBasis), resizedBasis);
  } finally {
    await removeForm(form);
  }
}

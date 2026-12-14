import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import config from '@chobantonov/jsonforms-extended-spec/examples/conditional-template-slots/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/conditional-template-slots/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/conditional-template-slots/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/conditional-template-slots/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const cases = ['positional', 'named', 'explicit-numeric'].map((mode) =>
  behavior.find(({ id }) => id === 'conditional-template-' + mode),
);
const missingName = behavior.find(({ id }) => id === 'conditional-template-missing-name');
const ownership = behavior.find(({ id }) => id === 'conditional-template-ownership');

const cleanup = (form) => form.evaluate((element) => element.remove());
const replaceData = (form, data) => form.evaluate((element, value) => (element.data = value), data);
const asLayout = (...elements) => ({ type: 'VerticalLayout', elements });

async function testMissingName(page, tag) {
  const { references, inactiveNames } = missingName.input;
  const fixture = cases[1].input;
  const form = await mountTemplateForm(page, tag, {
    schema: fixture.schema,
    data: fixture.data,
    config,
    uischema: {
      ...fixture.uischema,
      lang: 'vue',
      template: references
        .map(
          (name) =>
            `<div data-slot="${name}"><slot name="${name}"><b>Fallback for ${name}</b></slot></div>`,
        )
        .join(''),
    },
  });
  const slot = (name) => form.locator(`[data-slot="${name}"]`);
  try {
    const active = references.find(
      (name) => missingName.input.knownNames.includes(name) && !inactiveNames.includes(name),
    );
    const unknown = references.find((name) => !missingName.input.knownNames.includes(name));
    await slot(unknown).getByText(`Fallback for ${unknown}`, { exact: true }).waitFor();
    assert.equal(await slot(active).getByRole('textbox').inputValue(), fixture.data[active]);
    for (const name of inactiveNames) assert.equal((await slot(name).textContent()).trim(), '');
    assert.deepEqual(await form.evaluate((el) => el.diagnostics), []);
    await replaceData(form, { ...fixture.data, kind: 'business' });
    await slot(inactiveNames[0]).getByRole('textbox').waitFor();
    assert.equal(
      await slot(inactiveNames[0]).getByRole('textbox').inputValue(),
      fixture.data[inactiveNames[0]],
    );
    assert.equal(
      await slot(unknown).getByText(`Fallback for ${unknown}`, { exact: true }).count(),
      1,
    );
  } finally {
    await cleanup(form);
  }
}

async function toggleBranch(page, tag, fixture, useVue = false) {
  const input = { ...fixture.input };
  if (useVue) {
    const names = input.uischema.elements.map((child, index) => child.name ?? String(index));
    const fallback = '<b data-inactive-fallback>Unexpected fallback</b>';
    input.uischema = {
      ...input.uischema,
      lang: 'vue',
      template:
        '<section :data-vue-template="true">' +
        ['kind', 'vat', 'notes']
          .map(
            (field, index) =>
              `<div data-${field}><slot name="${names[index]}">${fallback}</slot></div>`,
          )
          .join('') +
        '</section>',
    };
  }
  // Exercise the published positional UI, config, schema and data directly.
  const form = await mountTemplateForm(page, tag, {
    schema: input.schema,
    uischema: input.uischema,
    data: input.data,
    config,
  });
  const notes = form.locator('[data-notes]').getByRole('textbox');
  const vat = form.locator('[data-vat]').getByRole('textbox');
  await notes.waitFor();
  if (useVue) await form.locator('[data-vue-template="true"]').waitFor();
  assert.equal(await notes.inputValue(), data.notes);
  assert.equal(await vat.count(), 0);
  assert.equal((await form.locator('[data-vat]').textContent()).trim(), '');
  assert.equal(await form.locator('[data-inactive-fallback]').count(), 0);
  if (!useVue)
    assert.equal(
      await form.locator('[data-jsonforms-slot]').count(),
      fixture.expected.knownSlotCount,
    );
  await notes.focus();
  await notes.evaluate((el) => {
    el.dataset.retained = 'true';
    el.setSelectionRange(2, 6);
  });

  await replaceData(form, { ...data, kind: 'business' });
  await vat.waitFor();
  assert.equal(await vat.inputValue(), data.vatNumber);
  assert.equal(await notes.getAttribute('data-retained'), 'true');
  assert.deepEqual(
    await notes.evaluate((el) => ({
      focused: el.getRootNode().activeElement === el,
      start: el.selectionStart,
      end: el.selectionEnd,
    })),
    { focused: true, start: 2, end: 6 },
  );
  await vat.fill('A');
  await vat.press('Tab');
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1).latestData?.vatNumber === 'A',
    tag,
  );
  await page.waitForFunction(
    (tag) =>
      [...document.querySelectorAll(tag)]
        .at(-1)
        .latestErrors?.some(
          (error) => error.instancePath === '/vatNumber' && error.keyword === 'minLength',
        ),
    tag,
  );
  await replaceData(form, { ...data, kind: 'personal', vatNumber: 'A' });
  await vat.waitFor({ state: 'hidden' });
  assert.equal((await form.locator('[data-vat]').textContent()).trim(), '');
  assert.equal(await notes.getAttribute('data-retained'), 'true');
  assert.equal(await form.evaluate((el) => el.latestData.vatNumber), 'A');
  assert.deepEqual(await form.evaluate((el) => el.diagnostics), []);
  await cleanup(form);
}

async function testOwnership(page, tag) {
  const [, namedTemplate, nativeSlot] = ownership.input.entryTypes;
  const layout = (local, childLocal) => ({
    ...asLayout(
      { type: 'Label', text: 'Ownership ready' },
      {
        type: namedTemplate,
        name: 'vat-template',
        options: { conditionalFields: childLocal },
        elements: [{ type: 'Control', name: 'vat', scope: '#/properties/vatNumber' }],
      },
    ),
    options: { conditionalFields: local },
  });
  const view = {
    type: nativeSlot,
    name: 'vat',
    options: { conditionalFields: false },
    elements: [{ type: 'Label', text: 'Unexpected slot fallback' }],
  };
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema: layout(true, false),
    uischemas: [{ uischema: { ...asLayout(view), name: 'vat-template' } }],
    data,
    config: {
      jsonformsExtended: { ...config.jsonformsExtended, conditionalFields: ownership.input.global },
    },
  });
  await form.getByText('Ownership ready', { exact: true }).waitFor();
  assert.equal(await form.getByRole('textbox').count(), 0);
  assert.equal(
    (await form.getByText('Unexpected slot fallback').count()) === 0,
    ownership.expected.registeredInactiveOverrideDoesNotUseSlotFallback,
  );
  await replaceData(form, { ...data, kind: 'business' });
  await form.getByRole('textbox').waitFor();
  assert.equal(await form.getByRole('textbox').inputValue(), 'BG123');
  await form.evaluate((el, next) => (el.uischema = next), layout(false, true));
  await replaceData(form, data);
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1).latestData?.kind === 'personal',
    tag,
  );
  await form.getByRole('textbox').waitFor();
  assert.equal(
    (await form.getByRole('textbox').inputValue()) === data.vatNumber,
    ownership.expected.entryLocalFalseWins,
  );
  assert.equal(await form.getByText('Unexpected slot fallback').count(), 0);
  assert.deepEqual(await form.evaluate((el) => el.diagnostics), []);
  const root = layout(true, true).elements[1];
  await form.evaluate((el, root) => (el.uischema = root), root);
  await form.getByRole('textbox').waitFor({ state: 'hidden' });
  assert.equal(
    (await form.getByRole('textbox').count()) === 0,
    ownership.expected.rootTemplateCanOwnProjection,
  );
  await replaceData(form, { ...data, kind: 'business' });
  await form.getByRole('textbox').waitFor();
  assert.equal(await form.getByRole('textbox').inputValue(), data.vatNumber);
  await cleanup(form);
}

async function testNestedObject(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { record: schema, kind: { type: 'string' } } },
    data: { record: { ...data, kind: 'business' }, kind: 'personal' },
    uischema: {
      type: 'Control',
      scope: '#/properties/record',
      options: { conditionalFields: true, detail: uischema },
    },
    config,
  });
  const vat = form.locator('[data-vat]').getByRole('textbox');
  await vat.waitFor();
  assert.equal(await vat.inputValue(), data.vatNumber);
  await replaceData(form, { record: data, kind: 'business' });
  await vat.waitFor({ state: 'hidden' });
  assert.equal(await form.locator('[data-notes]').getByRole('textbox').inputValue(), data.notes);
  await cleanup(form);
}

export async function testConditionalTemplate(page, tag) {
  for (const fixture of cases) await toggleBranch(page, tag, fixture);
  await toggleBranch(page, tag, cases[2], true);
  const named = cases[1];
  const reserved = {
    ...named,
    input: {
      ...named.input,
      uischema: {
        ...named.input.uischema,
        template: named.input.uischema.template.replace('{{>vatNumber}}', '{{> "__proto__"}}'),
        elements: named.input.uischema.elements.map((element) =>
          element.name === 'vatNumber' ? { ...element, name: '__proto__' } : element,
        ),
      },
    },
  };
  await toggleBranch(page, tag, reserved);
  await toggleBranch(page, tag, reserved, true);
  await testMissingName(page, tag);
  await testOwnership(page, tag);
  await testNestedObject(page, tag);
}

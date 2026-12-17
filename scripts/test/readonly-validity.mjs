import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const alias = behavior.find(({ id }) => id === 'core-readonly-compatibility-alias');
const permission = behavior.find(({ id }) => id === 'queued-edit-permission-change');
const validity = behavior.find(({ id }) => id === 'pending-validity-without-data-change');
const control = { type: 'Control', scope: '#/properties/note' };
const schema = { type: 'object', properties: { note: { type: 'string' } } };

export async function testVuetifyTextReplacement(page, tag) {
  if (!tag.endsWith('-vuetify')) return;
  const uischema = {
    type: 'VerticalLayout',
    elements: [
      { ...control, options: { focus: true } },
      { type: 'Button', action: 'readNote', label: 'Read note' },
    ],
  };
  const form = await mountTemplateForm(page, tag, { schema, uischema, data: { note: 'initial' } });
  try {
    const field = form.getByRole('textbox', { name: 'Note', exact: true });
    const textarea = field.and(form.locator('textarea'));
    const action = form.getByRole('button', { name: 'Read note' });
    await field.waitFor();
    await field.fill('Queued edit');
    await form.evaluate((el) => {
      el.uischema = {
        ...el.uischema,
        elements: [
          { ...el.uischema.elements[0], options: { multi: true } },
          el.uischema.elements[1],
        ],
      };
    });
    await textarea.waitFor({ timeout: 3000 });
    assert.equal(await textarea.inputValue(), 'initial');
    assert.equal(await textarea.evaluate((el) => el.getRootNode().activeElement === el), true);
    await action.evaluate((button) => button.click());
    assert.deepEqual(await form.evaluate((el) => el.latestData), { note: 'initial' });
    assert.equal(await form.evaluate((el) => el.latestValidity.pending), false);

    await textarea.evaluate((el) => {
      el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, composed: true }));
      el.value = 'unfinished';
      el.dispatchEvent(
        new InputEvent('input', { bubbles: true, composed: true, isComposing: true }),
      );
    });
    assert.equal(await form.evaluate((el) => el.latestValidity.pending), true);
    await form.evaluate((el) => {
      el.uischema = {
        ...el.uischema,
        elements: [
          { ...el.uischema.elements[0], options: { suggestion: ['Accepted edit'] } },
          el.uischema.elements[1],
        ],
      };
    });
    const combo = form.getByRole('combobox', { name: 'Note', exact: true });
    await combo.waitFor({ timeout: 3000 });
    assert.equal(await combo.inputValue(), 'initial');
    assert.equal(await combo.evaluate((el) => el.getRootNode().activeElement === el), true);
    assert.equal(await form.evaluate((el) => el.latestValidity.pending), false);
    await combo.fill('Accepted edit');
    await combo.press('Tab');
    assert.deepEqual(await form.evaluate((el) => el.latestData), { note: 'Accepted edit' });

    await action.focus();
    await form.evaluate((el, next) => (el.uischema = next), uischema);
    await field.waitFor();
    assert.equal(await action.evaluate((el) => el.getRootNode().activeElement === el), true);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testReadonlySources(page, tag, multi) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema: control,
    data: { note: 'a' },
  });
  const input = form.getByRole('textbox', { name: 'Note' });
  const cases = [
    ...alias.input.cases,
    { config: {}, options: {}, schemaReadonly: true, readonly: true },
    { config: {}, options: { readonly: false }, schemaReadonly: true, readonly: false },
    { config: {}, options: { readonly: false }, formReadonly: true, readonly: true },
  ];
  for (const item of cases) {
    await form.evaluate(
      (el, { config, options, schemaReadonly, formReadonly, schema, control, multi }) => {
        el.config = { ...config, separateReadonlyFromDisabled: true };
        if (schemaReadonly !== undefined)
          el.schema = {
            ...schema,
            properties: { note: { ...schema.properties.note, readOnly: schemaReadonly } },
          };
        el.readonly = formReadonly ?? false;
        el.uischema = { ...control, options: { ...options, multi } };
      },
      { ...item, schema, control, multi },
    );
    assert.equal(await input.evaluate((el) => el.readOnly), item.readonly);
    assert.equal(await input.isEnabled(), true);
  }
  await form.evaluate((el) => el.remove());
}

async function testQueuedPermission(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    config: { separateReadonlyFromDisabled: permission.input.separateReadonlyFromDisabled },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        control,
        { type: 'Button', action: 'readNote', label: 'Read note', options: { readonly: false } },
      ],
    },
    data: { note: 'initial' },
  });
  const input = form.getByRole('textbox', { name: 'Note' });
  const button = form.getByRole('button', { name: 'Read note' });
  await form.evaluate((el) => {
    el.actions = [];
    el.addEventListener('handle-action', ({ detail }) => {
      el.actions.push((Array.isArray(detail) ? detail[0] : detail).context.data);
    });
  });
  await input.fill('committed');
  await button.evaluate((el) => el.click());
  await form.evaluate((el) => {
    if (el.actions.at(-1)?.note !== 'committed') throw new Error('Command did not flush the note');
  });

  await input.evaluate(async (input, tag) => {
    const form = input.getRootNode().host;
    if (form.localName !== tag) throw new Error('Expected a Vue form host');
    const pending = new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Pending validity was not published')),
        1200,
      );
      form.addEventListener('validity-change', function onValidity({ detail }) {
        if (!(Array.isArray(detail) ? detail[0] : detail).pending) return;
        clearTimeout(timeout);
        form.removeEventListener('validity-change', onValidity);
        resolve();
      });
    });
    input.value = 'discard this draft';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    await pending;
    form.config = { ...form.config, readOnly: true };
  }, tag);
  assert.equal(await input.isEditable(), false);
  assert.equal(await input.isEnabled(), true);
  assert.equal(await input.inputValue(), 'committed');
  await input.press('End');
  await input.press('X');
  await button.evaluate((el) => el.click());
  assert.deepEqual(
    await form.evaluate((el) => ({
      data: el.latestData,
      actions: el.actions,
      pending: el.latestValidity.pending,
    })),
    {
      data: { note: 'committed' },
      actions: [{ note: 'committed' }, { note: 'committed' }],
      pending: !permission.expected.pendingStateCleared,
    },
  );
  await form.evaluate((el) => el.remove());
}

async function testValidityWithoutDataChange(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { note: { type: 'string', format: 'duration' } } },
    uischema: control,
    data: { note: 'PT1H' },
  });
  const input = form.getByPlaceholder('P1Y2M3DT4H5M6S');
  await input.waitFor();
  assert.equal(await form.evaluate((el) => el.latestValidity.valid), true);
  await input.fill('PT90');
  assert.deepEqual(
    await form.evaluate((el) => ({
      pending: el.latestValidity.pending,
      valid: el.latestValidity.valid,
      data: el.latestData,
    })),
    {
      pending: validity.expected.hostNotifiedWithoutDataEdit,
      valid: false,
      data: { note: 'PT1H' },
    },
  );

  await input.fill('PT1H');
  const hostError = {
    instancePath: '/note',
    schemaPath: '',
    keyword: 'server',
    params: {},
    message: 'Host error',
  };
  await form.evaluate((el, error) => {
    el.setAttribute('additional-errors', JSON.stringify([error]));
  }, hostError);
  assert.deepEqual(await form.evaluate((el) => el.latestValidity), {
    current: true,
    pending: false,
    valid: false,
    errors: [],
    additionalErrors: [hostError],
  });
  await form.evaluate((el) => {
    el.setAttribute('additional-errors', '{}');
    el.setAttribute('uischemas', 'invalid JSON');
  });
  assert.equal(await input.inputValue(), 'PT1H');
  assert.deepEqual(await form.evaluate((el) => el.latestValidity), {
    current: true,
    pending: false,
    valid: true,
    errors: [],
    additionalErrors: [],
  });
  await form.evaluate((el) => {
    el.removeAttribute('additional-errors');
    el.removeAttribute('uischemas');
    el.validationMode = 'NoValidation';
  });
  assert.deepEqual(await form.evaluate((el) => el.latestValidity), {
    current: false,
    pending: false,
    valid: false,
    errors: [],
    additionalErrors: [],
  });
  await form.evaluate((el) => el.remove());
}

export async function testReadonlyValidity(page, tag) {
  await testNativeTextPermissions(page, tag);
  await testVuetifyTextReplacement(page, tag);
  await testInheritedObjectReadonly(page, tag);
  await testReadonlySources(page, tag, false);
  await testReadonlySources(page, tag, true);
  await testQueuedPermission(page, tag);
  await testValidityWithoutDataChange(page, tag);
}

export async function testNativeTextPermissions(page, tag) {
  for (const presentation of [{}, { multi: true }, { suggestion: ['Initial', 'Other'] }]) {
    const uischema = { ...control, options: presentation };
    const form = await mountTemplateForm(page, tag, {
      schema,
      uischema,
      data: { note: 'Initial' },
    });
    const field = form.locator('input:not([type="hidden"]), textarea');
    const setPermissions = (native, readonly = false, queuedText) =>
      form.evaluate(
        (el, { native, readonly, uischema, queuedText }) => {
          if (queuedText !== undefined) {
            const input = el.shadowRoot.querySelector('input:not([type="hidden"]), textarea');
            input.focus();
            input.value = queuedText;
            input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
          }
          el.readonly = readonly;
          el.uischema = {
            ...uischema,
            options: {
              ...uischema.options,
              antdv: { Input: native, TextArea: native, AutoComplete: native },
              shadcn: { Input: native, Textarea: native },
              vuetify: { 'v-text-field': native, 'v-textarea': native, 'v-combobox': native },
            },
          };
        },
        { native, readonly, uischema, queuedText },
      );
    try {
      await field.waitFor();
      await setPermissions({ readonly: false, disabled: false }, true);
      const noneditable = field.and(form.locator('[readonly], :disabled'));
      await noneditable.waitFor({ timeout: 5000 });
      assert.equal(await form.getByRole('button', { name: 'Clear value' }).count(), 0);

      await setPermissions({});
      await field.and(form.locator(':enabled:not([readonly])')).waitFor({ timeout: 5000 });
      await setPermissions({ disabled: true }, false, 'Queued edit');
      await field.and(form.locator(':disabled')).waitFor({ timeout: 5000 });
      assert.equal(await field.inputValue(), 'Initial');
      assert.equal(await form.getByRole('button', { name: 'Clear value' }).count(), 0);
      assert.deepEqual(await form.evaluate((el) => el.latestData), { note: 'Initial' });
      await setPermissions({ readonly: true });
      await noneditable.waitFor({ timeout: 5000 });
      assert.equal(await form.getByRole('button', { name: 'Clear value' }).count(), 0);
      assert.equal(await field.inputValue(), 'Initial');
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

async function testInheritedObjectReadonly(page, tag) {
  const data = { person: { name: 'Ada', note: 'Initial note' } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        person: {
          type: 'object',
          readOnly: true,
          properties: { name: { type: 'string' }, note: { type: 'string' } },
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/person',
      options: {
        detail: {
          type: 'Group',
          label: 'Person',
          elements: [
            { type: 'Control', scope: '#/properties/name' },
            { type: 'Control', scope: '#/properties/note', options: { readonly: false } },
          ],
        },
      },
    },
    data,
    config: { separateReadonlyFromDisabled: true },
  });
  try {
    const name = form.getByRole('textbox', { name: 'Name', exact: true });
    const note = form.getByRole('textbox', { name: 'Note', exact: true });
    await name.waitFor();
    assert.equal(await name.isEnabled(), true);
    assert.equal(await name.isEditable(), false);
    assert.equal(await note.isEditable(), true);
    await note.fill('Updated note');
    await note.press('Tab');
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      person: { ...data.person, note: 'Updated note' },
    });
    await form.evaluate((el) => {
      el.readonly = true;
    });
    assert.equal(await note.isEditable(), false);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

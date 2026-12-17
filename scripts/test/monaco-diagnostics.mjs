import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import codeEditorSchema from '@chobantonov/jsonforms-extended-spec/examples/code-editor/schema.json' with { type: 'json' };
import codeEditorData from '@chobantonov/jsonforms-extended-spec/examples/code-editor/data.json' with { type: 'json' };
import { replaceJson } from './mixed-json.mjs';
import { mountTemplateForm } from './template-composition.mjs';

export async function testMonacoInlineArrayDiagnostics(page, tag) {
  const rows = [
    { name: 'Broken document', source: '{ bad ' },
    { name: 'Valid document', source: '{}' },
  ];
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, source: { type: 'string' } },
      },
    },
    data: rows,
    uischema: {
      type: 'ListWithDetail',
      scope: '#',
      options: {
        showSortButtons: true,
        elementLabelProp: 'name',
        detail: {
          type: 'Control',
          scope: '#/properties/source',
          options: { format: 'code', language: 'json', propagateErrors: true },
        },
      },
    },
    additionalErrors: [
      {
        instancePath: '/0/name',
        schemaPath: '',
        keyword: 'server',
        params: {},
        message: 'Check name',
      },
    ],
  });
  const checkPaths = (paths) =>
    page.waitForFunction(
      ({ tag, paths }) => {
        const validity = [...document.querySelectorAll(tag)].at(-1)?.latestValidity;
        return (
          validity?.pending === false &&
          JSON.stringify(
            validity.additionalErrors.map(({ instancePath }) => instancePath).sort(),
          ) === JSON.stringify(paths)
        );
      },
      { tag, paths },
      { timeout: 10000 },
    );
  try {
    const broken = form.getByText('Broken document', { exact: true });
    await broken.waitFor();
    if (!(await form.locator('.monaco-editor').isVisible())) await broken.click();
    await checkPaths(['/0/name', '/0/source']);
    await form.evaluate((el) => {
      el.moveValidity = [];
      el.addEventListener('validity-change', ({ detail }) => {
        el.moveValidity.push(Array.isArray(detail) ? detail[0] : detail);
      });
    });
    await form.getByRole('button', { name: 'Move item down', exact: true }).first().press('Enter');
    await checkPaths(['/0/name', '/1/source']);
    const reassessments = await form.evaluate((el) => el.moveValidity.slice(0, -1));
    assert.ok(
      reassessments.some(({ pending }) => pending),
      'Validation is pending as the row moves',
    );
    assert.ok(
      reassessments.every(
        ({ pending, additionalErrors }) =>
          pending || additionalErrors.some(({ instancePath }) => instancePath === '/1/source'),
      ),
      'Validity should not settle before the moved editor is checked',
    );
    await form.evaluate((el, rows) => (el.data = [rows[1]]), rows);
    await checkPaths(['/0/name']);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testMonacoRowDraftDiagnostics(page, tag) {
  const rows = [
    { name: 'Invalid document', source: '{ bad ' },
    { name: 'Valid document', source: '{}' },
  ];
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: { name: { type: 'string' }, source: { type: 'string' } },
          },
        },
      },
    },
    data: { rows },
    uischema: {
      type: 'Control',
      scope: '#/properties/rows',
      options: {
        table: true,
        columnDefs: [{ field: 'name' }],
        rowDetail: {
          presentation: 'dialog',
          detail: {
            type: 'VerticalLayout',
            elements: [
              { type: 'Control', scope: '#/properties/name' },
              {
                type: 'Control',
                scope: '#/properties/source',
                options: { format: 'code', language: 'json', propagateErrors: true },
              },
              { type: 'Button', action: 'inspectDraft', label: 'Inspect draft' },
            ],
          },
        },
      },
    },
    additionalErrors: [
      {
        instancePath: '/rows/0/name',
        schemaPath: '',
        keyword: 'server',
        params: {},
        message: 'Server feedback',
      },
    ],
  });
  const open = async (number) => {
    await form
      .getByRole('button', { name: `Edit details for row ${number}`, exact: true })
      .press('Enter');
    const dialog = form.getByRole('dialog', { name: `Row ${number} details`, exact: true });
    await dialog.locator('.monaco-editor').waitFor();
    return dialog;
  };
  const message = (dialog) => dialog.getByText(/^Code contains \d+ errors?\./);
  const cancel = async (dialog) => {
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
  };
  try {
    const first = await open(1);
    await message(first).waitFor({ timeout: 8000 });
    await first.getByText('Server feedback', { exact: true }).waitFor();
    await form.evaluate((el) => {
      el.addEventListener('handle-action', ({ detail }) => {
        const action = Array.isArray(detail) ? detail[0] : detail;
        const { data, errors, additionalErrors } = action.context;
        el.draftAction = { data, errors, keywords: additionalErrors.map(({ keyword }) => keyword) };
        action.callback = () => {};
      });
    });
    await first.getByRole('button', { name: 'Inspect draft', exact: true }).click();
    assert.deepEqual(await form.evaluate((el) => el.draftAction), {
      data: { rows },
      errors: [],
      keywords: ['server', 'editor.language'],
    });
    assert.deepEqual(
      await form.evaluate((el) => el.latestValidity.additionalErrors.map(({ keyword }) => keyword)),
      ['server'],
    );
    await replaceJson(page, first.locator('.monaco-editor'), '{"draft": true}');
    await message(first).waitFor({ state: 'hidden' });
    await first.getByRole('button', { name: 'Inspect draft', exact: true }).click();
    assert.deepEqual(await form.evaluate((el) => el.draftAction), {
      data: { rows: [{ ...rows[0], source: '{"draft": true}' }, rows[1]] },
      errors: [],
      keywords: ['server'],
    });
    await cancel(first);
    assert.deepEqual(await form.evaluate((el) => el.latestData), { rows });

    await form.evaluate((el, rows) => (el.data = { rows }), [...rows].reverse());
    const moved = await open(2);
    await message(moved).waitFor({ timeout: 8000 });
    assert.equal(await moved.getByText('Server feedback', { exact: true }).count(), 0);
    await cancel(moved);
    assert.deepEqual(
      await form.evaluate((el) =>
        el.latestValidity.additionalErrors.map(({ instancePath }) => instancePath),
      ),
      ['/rows/0/name'],
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testMonacoDiagnostics(page, tag) {
  const data = { json: '{ bad ', css: 'a { unknown-property: auto; }', language: 'json' };
  const field = (key, label, options) => ({
    type: 'Control',
    scope: `#/properties/${key}`,
    label,
    options: { format: 'code', ...options },
  });
  const first = field('json', 'First editor', { language: 'json' });
  const second = field('json', 'Second editor', { ':language': 'language' });
  const css = field('css', 'CSS editor', { language: 'css' });
  const layout = (...elements) => ({ type: 'VerticalLayout', elements });
  const hostError = (message) => ({
    instancePath: '/json',
    schemaPath: '',
    keyword: 'server',
    params: {},
    message,
  });
  const form = await mountTemplateForm(page, tag, {
    data,
    schema: { type: 'object', properties: { json: { type: 'string' }, css: { type: 'string' } } },
    uischema: layout(first, second, css),
    additionalErrors: [hostError('Original server response')],
  });
  await form.locator('.squiggly-error').first().waitFor();
  await form.locator('.squiggly-warning').first().waitFor();
  const waitForErrors = (json, css, server) =>
    page.waitForFunction(
      ({ tag, json, css, server }) => {
        const host = [...document.querySelectorAll(tag)].at(-1);
        if (host?.latestValidity?.pending !== false) return false;
        const errors = host.latestErrors ?? [];
        const editorErrors = errors.filter((error) => error.keyword === 'editor.language');
        return (
          editorErrors.length === json + css &&
          editorErrors.filter((error) => error.instancePath === '/json').length === json &&
          editorErrors.filter((error) => error.instancePath === '/css').length === css &&
          errors
            .filter((error) => error.keyword === 'server')
            .map((error) => error.message)
            .join() === server
        );
      },
      { tag, json, css, server },
    );
  await waitForErrors(0, 0, 'Original server response');
  await form.evaluate((el) => {
    el.observedDiagnosticPending = false;
    el.addEventListener('validity-change', ({ detail }) => {
      const state = Array.isArray(detail) ? detail[0] : detail;
      if (state.pending && !state.valid) el.observedDiagnosticPending = true;
    });
    el.config = { jsonformsExtended: { propagateErrors: true } };
  });
  await waitForErrors(2, 0, 'Original server response');
  assert.equal(await form.evaluate((el) => el.observedDiagnosticPending), true);
  assert.equal(await form.evaluate((el) => el.latestValidity.pending), false);
  assert.deepEqual(
    await form.evaluate((el) =>
      el.latestValidity.additionalErrors.map(({ keyword }) => keyword).sort(),
    ),
    ['editor.language', 'editor.language', 'server'],
  );
  await form.evaluate((el, error) => {
    el.additionalErrors = [error];
  }, hostError('New server response'));
  await waitForErrors(2, 0, 'New server response');
  await form.evaluate(
    (el, uischema) => {
      el.uischema = uischema;
    },
    layout({ ...first, options: { ...first.options, propagateErrors: false } }, second, css),
  );
  await waitForErrors(1, 0, 'New server response');
  await form.evaluate(
    (el, data) => {
      el.data = data;
    },
    { ...data, language: 'plaintext' },
  );
  await waitForErrors(0, 0, 'New server response');
  assert.deepEqual(
    await form.evaluate((el) => el.latestValidity.additionalErrors.map(({ keyword }) => keyword)),
    ['server'],
  );
  await form.evaluate((el, data) => {
    el.data = data;
  }, data);
  await waitForErrors(1, 0, 'New server response');

  const cssEditor = form.locator('.monaco-editor').nth(2);
  const invalidCss = 'a { color: ; }';
  await replaceJson(page, cssEditor, invalidCss);
  await waitForErrors(1, 1, 'New server response');
  const waitForCss = (css) =>
    page.waitForFunction(
      ({ tag, css }) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.css === css,
      { tag, css },
    );
  await waitForCss(invalidCss);
  await replaceJson(page, cssEditor, data.css);
  await waitForErrors(1, 0, 'New server response');
  await waitForCss(data.css);
  await form.evaluate((el, uischema) => {
    el.uischema = uischema;
  }, layout(css));
  await waitForErrors(0, 0, 'New server response');
  await waitForCss(data.css);
  assert.equal(await form.evaluate((el) => el.latestData.css), data.css);
  await form.evaluate((el) => el.remove());

  const typescript = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { source: { type: 'string' } } },
    uischema: field('source', 'TypeScript', { language: 'typescript', propagateErrors: true }),
    data: { source: 'const item: number = "text";' },
  });
  await page.waitForFunction((name) => {
    const errors = [...document.querySelectorAll(name)].at(-1)?.latestErrors ?? [];
    return errors.some(
      (error) =>
        error.keyword === 'editor.language' &&
        error.instancePath === '/source' &&
        error.params.language === 'typescript',
    );
  }, tag);
  await typescript.evaluate((el) => el.remove());
  await testMonacoInlineArrayDiagnostics(page, tag);
  await testMonacoRowDraftDiagnostics(page, tag);
}

const embeddedJson = behavior.find(({ id }) => id === 'code-editor-json-string');

export async function testEmbeddedJsonCompletions(page, editor) {
  await editor
    .and(page.locator('[data-mode-id="json"], [data-mode-id="json"] .monaco-editor'))
    .waitFor();
  const inputArea = editor.locator('textarea.inputarea');
  await replaceJson(page, editor, '{}');
  await editor.locator('.view-lines').getByText('{}', { exact: true }).waitFor();
  await inputArea.press('End');
  await inputArea.press('ArrowLeft');
  await inputArea.press('Control+Space');
  const suggestions = editor.locator('.suggest-widget');
  for (const property of embeddedJson.expected.propertyCompletions) {
    await suggestions.getByRole('option', { name: new RegExp(`\\b${property}\\b`) }).waitFor();
  }
  await inputArea.press('Escape');
}

const unavailableContent = {
  type: 'string',
  contentMediaType: 'application/json',
  contentSchema: { $ref: 'https://example.test/missing.json' },
};

async function testMissingEmbeddedSchema(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: unavailableContent,
    uischema: { type: 'Control', scope: '#', options: { format: 'code' } },
    data: '{}',
  });
  try {
    const editor = form.locator(
      '[data-mode-id="json"] .monaco-editor, .monaco-editor[data-mode-id="json"]',
    );
    await editor.waitFor({ timeout: 5000 });
    await replaceJson(page, editor, '{ broken');
    await editor.locator('.squiggly-error').first().waitFor();
    await page.waitForFunction((name) => {
      const form = [...document.querySelectorAll(name)].at(-1);
      return form?.latestData === '{ broken' && form.latestErrors?.length === 0;
    }, tag);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testMonacoJsonString(page, tag) {
  await testMissingEmbeddedSchema(page, tag);
  const { input, expected } = embeddedJson;
  const key = input.scope.split('/').at(-1);
  const initial = codeEditorData[key];
  const code = { type: 'Control', scope: input.scope, options: { format: 'code' } };
  const permissive = structuredClone(codeEditorSchema);
  permissive.definitions.serverConfiguration.properties.port.maximum =
    input.siblingModelPortMaximum;
  const sibling = page.locator(tag).nth(await page.locator(tag).count());
  await mountTemplateForm(page, tag, {
    schema: permissive,
    uischema: code,
    data: { [key]: input.sourceEdits[0] },
  });
  const form = await mountTemplateForm(page, tag, {
    schema: {
      ...codeEditorSchema,
      properties: { ...codeEditorSchema.properties, unavailableContent },
    },
    uischema: code,
    data: { [key]: initial },
  });
  const editor = form.locator('.monaco-editor');
  for (const [index, source] of input.sourceEdits.entries()) {
    await replaceJson(page, editor, source);
    await page.waitForFunction(
      ({ tag, key, source }) =>
        [...document.querySelectorAll(tag)].at(-1)?.latestData?.[key] === source,
      { tag, key, source },
    );
    const marker = index === 0 ? '.squiggly-warning' : '.squiggly-error';
    await editor.locator(marker).first().waitFor();
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), expected.outerSchemaErrors);
    assert.deepEqual(
      await form.evaluate((el) => el.latestValidity.additionalErrors),
      expected.additionalErrorsByDefault,
    );
  }
  await testEmbeddedJsonCompletions(page, editor);
  const siblingEditor = sibling.locator('.monaco-editor');
  await form.evaluate((el) => el.remove());
  await replaceJson(page, siblingEditor, '{"host":"localhost","port":90000}');
  const warning = siblingEditor.locator('.squiggly-warning').first();
  await warning.waitFor();
  await replaceJson(page, siblingEditor, input.sourceEdits[0]);
  await warning.waitFor({ state: 'detached' });
  await sibling.evaluate((el) => el.remove());

  const variants = await mountTemplateForm(page, tag, {
    schema: codeEditorSchema,
    uischema: {
      type: 'VerticalLayout',
      elements: input.optionsVariants.map((options) => ({ ...code, options })),
    },
    data: { [key]: input.sourceEdits[0] },
  });
  await variants.locator('[data-mode-id="plaintext"]').waitFor();
  await variants.locator('input[type="file"]').waitFor({ state: 'attached' });
  assert.equal(await variants.locator('.monaco-editor').count(), 1);
  const ordinary = variants.getByRole('textbox').and(variants.locator('input'));
  assert.equal(await ordinary.inputValue(), input.sourceEdits[0]);
  await variants.evaluate((el) => el.remove());
}

import assert from 'node:assert/strict';
import { replaceJson } from './mixed-json.mjs';
import { mountTemplateForm } from './template-composition.mjs';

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
}

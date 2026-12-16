import assert from 'node:assert/strict';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/json-inference/uischema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/json-inference/translations.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const selector = (form) => form.locator('[id$="-input-selector"], [id$="-type"]');

async function replaceData(page, form, data) {
  const element = await form.elementHandle();
  try {
    await element.evaluate((form, value) => (form.data = value), data);
    await page.waitForFunction(
      ([form, data]) => JSON.stringify(form.latestData) === JSON.stringify(data),
      [element, data],
    );
  } finally {
    await element.dispose();
  }
}

async function checkInference(page, tag) {
  const form = await mountTemplateForm(page, tag, { uischema, translations });
  await selector(form).waitFor();
  assert.equal(await form.evaluate((el) => el.latestData), undefined);

  await replaceData(page, form, { title: 'Object title' });
  const title = form.getByRole('textbox', { name: 'Title', exact: true });
  await title.waitFor();
  assert.equal(await title.inputValue(), 'Object title');

  await replaceData(page, form, ['first item', 'second item']);
  const texts = form.getByRole('textbox');
  await texts.nth(1).waitFor();
  assert.deepEqual(await texts.evaluateAll((inputs) => inputs.map((input) => input.value)), [
    'first item',
    'second item',
  ]);

  await replaceData(page, form, [1, 'second']);
  assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);

  for (const sample of [[1, 1.5], [{ rows: [{ name: 'Short' }, { name: 'Wide', extra: 1 }] }]]) {
    await replaceData(page, form, sample);
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), [], JSON.stringify(sample));
  }

  await replaceData(page, form, 'Root text');
  const text = form.getByRole('textbox', { name: 'JSON value', exact: true });
  await text.waitFor();
  assert.equal(await text.inputValue(), 'Root text');
  await text.evaluate((input) => (input.dataset.inferenceEditor = 'retained'));
  await text.fill('Edited root');
  await text.press('Tab');
  const element = await form.elementHandle();
  await page.waitForFunction((form) => form.latestData === 'Edited root', element);
  await element.dispose();
  assert.equal(await text.getAttribute('data-inference-editor'), 'retained');
  await replaceData(page, form, 2.5);
  const number = form
    .getByRole('spinbutton', { name: 'JSON value', exact: true })
    .or(form.getByRole('textbox', { name: 'JSON value', exact: true }));
  await number.waitFor();
  assert.equal(await number.inputValue(), '2.5');
  await replaceData(page, form, false);
  const checkbox = form.getByRole('checkbox');
  await checkbox.waitFor();
  assert.equal(await checkbox.isChecked(), false);
  await replaceData(page, form, null);
  assert.equal(await checkbox.isChecked(), true);
  assert.equal(await form.getByText('No applicable renderer found.').count(), 0);
  await replaceData(page, form, undefined);
  await selector(form).waitFor();
  await form.evaluate((el) => el.remove());
}

async function checkReplacementCancelsDraft(page, tag) {
  const form = await mountTemplateForm(page, tag, { uischema, translations, data: 'Original' });
  const editor = form.getByRole('textbox', { name: 'JSON value', exact: true });
  await editor.evaluate((input) => {
    const form = input.getRootNode().host;
    form.replacementEdits = [];
    form.addEventListener('change', ({ detail }) => {
      const event = Array.isArray(detail) ? detail[0] : detail;
      form.replacementEdits.push(event.data);
    });
    input.focus();
    input.value = 'Queued';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    if (form.latestData !== 'Original') throw new Error('The edit was not deferred');
    form.data = ['Replacement'];
    // Wait beyond the text control debounce so a stale write would be observable.
    setTimeout(() => (form.replacementSettled = true), 400);
  });
  const element = await form.elementHandle();
  try {
    await page.waitForFunction((form) => form.replacementSettled, element);
    assert.deepEqual(await form.evaluate((el) => el.latestData), ['Replacement']);
    assert.ok(!(await form.evaluate((el) => el.replacementEdits.includes('Queued'))));
  } finally {
    await element.dispose();
    await form.evaluate((el) => el.remove());
  }
}

async function checkExplicitSchemas(page, tag) {
  const form = await mountTemplateForm(page, tag, { uischema, translations, schema: true });
  await selector(form).waitFor();
  await replaceData(page, form, 'Free text');
  await selector(form).waitFor();
  assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);
  await form.evaluate((el) => (el.schema = {}));
  await replaceData(page, form, 5);
  await selector(form).waitFor();
  assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);
  await form.evaluate((el) => (el.schema = false));
  await replaceData(page, form, 'Rejected');
  assert.ok(
    await form.evaluate((el) => el.latestErrors.some((error) => error.keyword === 'false schema')),
  );
  await form.evaluate((el) => el.remove());
}

async function checkSerializedHostEcho(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    data: { title: 'Generated title', version: 1 },
  });
  const title = form.getByRole('textbox', { name: 'Title', exact: true });
  await title.waitFor();
  await title.evaluate((input) => {
    input.dataset.generatedField = 'original';
  });
  await form.evaluate((el) => {
    el.addEventListener('change', ({ detail }) => {
      const { data } = Array.isArray(detail) ? detail[0] : detail;
      if (data.version === 1 && !('title' in data) && !el.echoedTitleClear) {
        el.echoedTitleClear = true;
        el.data = JSON.parse(JSON.stringify(data));
      }
    });
  });
  await title.fill('');
  await title.press('Tab');
  const host = await form.elementHandle();
  try {
    await page.waitForFunction((el) => el.echoedTitleClear, host);
    await page.waitForFunction(
      (el) =>
        el.latestErrors.some(
          ({ keyword, params }) => keyword === 'required' && params.missingProperty === 'title',
        ),
      host,
    );
    assert.equal(await title.getAttribute('data-generated-field'), 'original');
    await title.fill('Repaired title');
    await title.press('Tab');
    await page.waitForFunction(
      (el) => el.latestData?.title === 'Repaired title' && !el.latestErrors.length,
      host,
    );
    await replaceData(page, form, { description: 'New sample' });
    await title.waitFor({ state: 'hidden' });
    const description = form.getByRole('textbox', { name: 'Description', exact: true });
    await description.waitFor();
    assert.equal(await description.inputValue(), 'New sample');
  } finally {
    await host.dispose();
    await form.evaluate((el) => el.remove());
  }
}

async function checkGeneratedDynamicProperties(page, tag) {
  const form = await mountTemplateForm(page, tag, { data: {} });
  const propertyName = form.getByRole('textbox', { name: 'Property name', exact: true });
  const add = form.getByRole('button', { name: 'Add property', exact: true });
  try {
    await propertyName.waitFor({ timeout: 3000 });
    assert.deepEqual(await form.evaluate((el) => el.latestData), {});

    await form.evaluate((el) => {
      el.schema = {
        $ref: '#/definitions/form',
        definitions: {
          form: {
            type: 'object',
            properties: { title: { type: 'string' } },
            additionalProperties: { type: 'string', minLength: 3 },
            required: ['title'],
          },
        },
      };
      el.config = { restrict: false };
      el.data = { title: 'Fixed field' };
    });
    const title = form.getByRole('textbox', { name: 'Title', exact: true });
    await title.waitFor();
    assert.equal(await title.inputValue(), 'Fixed field');
    await propertyName.fill('a.b');
    await add.click();
    const value = form.getByRole('textbox', { name: 'a.b', exact: true });
    const host = await form.elementHandle();
    try {
      await value.fill('x');
      await value.press('Tab');
      await page.waitForFunction(
        (el) =>
          el.latestData['a.b'] === 'x' &&
          el.latestErrors.some(({ keyword }) => keyword === 'minLength'),
        host,
      );
      await value.fill('Typed');
      await value.press('Tab');
      await page.waitForFunction(
        (el) => el.latestData['a.b'] === 'Typed' && el.latestErrors.length === 0,
        host,
      );
    } finally {
      await host.dispose();
    }
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      title: 'Fixed field',
      'a.b': 'Typed',
    });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function checkInferredLiteralProperties(page, tag) {
  const data = { 'a.b': 'Literal value', a: { b: 'Nested value' } };
  const form = await mountTemplateForm(page, tag, { data });
  try {
    const literal = form.locator('[class$="-additional-properties-item-row"]').getByRole('textbox');
    await literal.waitFor({ timeout: 3000 });
    assert.equal(await literal.inputValue(), 'Literal value');
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);
    await literal.fill('Edited literal');
    await literal.press('Tab');
    const host = await form.elementHandle();
    try {
      await page.waitForFunction((el) => el.latestData['a.b'] === 'Edited literal', host);
    } finally {
      await host.dispose();
    }
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      ...data,
      'a.b': 'Edited literal',
    });
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testSchemaInference(page, tag) {
  await checkGeneratedDynamicProperties(page, tag);
  await checkInferredLiteralProperties(page, tag);
  await checkInference(page, tag);
  await checkExplicitSchemas(page, tag);
  await checkReplacementCancelsDraft(page, tag);
  await checkSerializedHostEcho(page, tag);
}

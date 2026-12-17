import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/template-slots/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/template-slots/uischema.json' with { type: 'json' };
import uischemas from '@chobantonov/jsonforms-extended-spec/examples/template-slots/uischemas.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/template-slots/data.json' with { type: 'json' };
import engineConfig from '@chobantonov/jsonforms-extended-spec/examples/template-layout/config.json' with { type: 'json' };
import engineSchema from '@chobantonov/jsonforms-extended-spec/examples/template-layout/schema.json' with { type: 'json' };
import engineUI from '@chobantonov/jsonforms-extended-spec/examples/template-layout/uischema.json' with { type: 'json' };
import engineData from '@chobantonov/jsonforms-extended-spec/examples/template-layout/data.json' with { type: 'json' };

const ownership = behavior.find(({ id }) => id === 'template-lookup-ownership');
const label = (text, name) => ({ type: 'Label', text, ...(name === undefined ? {} : { name }) });
const layout = (...elements) => ({ type: 'VerticalLayout', elements });
const template = (name, ...elements) => ({ type: 'Template', name, elements });
const slot = (name, ...elements) => ({ type: 'Slot', name, elements });

export async function mountTemplateForm(page, tag, props) {
  await page.evaluate(
    ({ tag, props }) => {
      const form = Object.assign(document.createElement(tag), props);
      form.diagnostics = [];
      form.addEventListener('ui-diagnostic', ({ detail }) => {
        form.diagnostics.push((Array.isArray(detail) ? detail[0] : detail).code);
      });
      form.addEventListener('change', ({ detail }) => {
        const event = Array.isArray(detail) ? detail[0] : detail;
        form.latestData = event.data;
        form.latestErrors = event.errors;
      });
      form.addEventListener('validity-change', ({ detail }) => {
        form.latestValidity = Array.isArray(detail) ? detail[0] : detail;
      });
      document.body.append(form);
    },
    { tag, props },
  );
  return page.locator(tag).last();
}

export async function assertValidFormData(form, data) {
  const change = await form.evaluate((el) => ({ data: el.latestData, errors: el.latestErrors }));
  assert.deepEqual(change, { data, errors: [] });
}

async function assertNoTemplateDiagnostics(form) {
  const diagnostics = await form.evaluate((el) => el.diagnostics);
  assert.deepEqual(diagnostics, []);
}

async function testPublishedTemplate(page, tag) {
  const form = await mountTemplateForm(page, tag, { schema, uischema, uischemas, data });
  const name = form.getByRole('textbox', { name: 'Contact name', exact: true });
  const fallback = form.getByRole('textbox', { name: 'Default name', exact: true });
  const email = form.getByRole('textbox', { name: 'Inherited email', exact: true });
  for (const title of [
    'Custom heading',
    'Default heading',
    'Local heading overrides inherited heading',
  ])
    await form.getByText(title, { exact: true }).waitFor();
  await email.waitFor();
  assert.equal(await form.getByText('Inherited heading', { exact: true }).count(), 0);
  assert.equal(await name.inputValue(), data.name);
  assert.equal(await fallback.inputValue(), data.name);
  await name.fill('Grace');
  await name.press('Tab');
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1).latestData?.name === 'Grace',
    tag,
  );
  assert.equal(await fallback.inputValue(), 'Grace');
  assert.deepEqual(await form.evaluate((el) => el.latestData), { ...data, name: 'Grace' });
  await form.evaluate((el) => (el.readonly = true));
  assert.equal(await name.isEditable(), false);
  assert.equal(await fallback.isEditable(), false);
  assert.equal(await email.isEditable(), false);
  await assertNoTemplateDiagnostics(form);
  await form.evaluate((el) => el.remove());
}

async function testNamedOwnership(page, tag) {
  assert.equal(ownership.expected.sameBoundaryRecursionTerminates, true);
  const show = {
    effect: 'SHOW',
    condition: { scope: '#/properties/show', schema: { const: true } },
  };
  const primary = {
    ...layout(
      slot('constructor', label('Constructor fallback')),
      slot('__proto__'),
      slot('toString', label('Own-key fallback'), label('Unused second fallback')),
      slot('optional'),
      { ...slot('conditional', label('Conditional slot')), rule: show },
    ),
    name: 'card',
  };
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { show: { type: 'boolean' } } },
    data: { show: false },
    uischema: layout(
      template(
        'card',
        label('Earlier caller child', 'constructor'),
        label('Winning caller child', 'constructor'),
        label('Literal prototype slot', '__proto__'),
        label('Unnamed child'),
      ),
      template('card'),
      template('cycle-a'),
      template('CARD'),
      { ...template('gated'), rule: show },
    ),
    uischemas: [
      { uischema: primary },
      { uischema: label('Duplicate registry item', 'card') },
      { uischema: { ...layout(template('cycle-b')), name: 'cycle-a' } },
      { uischema: { ...layout(template('cycle-a')), name: 'cycle-b' } },
      { uischema: label('Conditional template', 'gated') },
    ],
  });
  for (const text of ['Winning caller child', 'Constructor fallback', 'Literal prototype slot'])
    await form.getByText(text, { exact: true }).waitFor();
  assert.equal(await form.getByText('Own-key fallback', { exact: true }).count(), 2);
  for (const text of [
    'Unused second fallback',
    'Earlier caller child',
    'Duplicate registry item',
    'Unnamed child',
    'Conditional slot',
    'Conditional template',
  ])
    assert.equal(await form.getByText(text, { exact: true }).count(), 0);
  await form.locator('[role="status"][data-template-diagnostic="template.cycle"]').waitFor();
  await form.locator('[role="status"][data-template-diagnostic="template.missing"]').waitFor();
  assert.deepEqual([...new Set(await form.evaluate((el) => el.diagnostics))].sort(), [
    'template.cycle',
    'template.duplicate',
    'template.duplicateChildName',
    'template.missing',
  ]);
  await form.evaluate((el) => (el.data = { show: true }));
  await form.getByText('Conditional slot', { exact: true }).first().waitFor();
  await form.getByText('Conditional template', { exact: true }).waitFor();
  assert.equal(await form.getByText('Conditional slot', { exact: true }).count(), 2);
  await form.evaluate((el) => el.remove());
}

async function testScopedTemplate(page, tag) {
  const contact = { type: 'object', properties: { name: { type: 'string' } } };
  const object = (name) => ({
    type: 'Control',
    scope: '#/properties/' + name,
    options: { detail: template('scoped-name') },
  });
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { first: contact, second: contact } },
    data: { first: { name: 'Ada' }, second: { name: 'Grace' } },
    uischema: layout(object('first'), object('second')),
    uischemas: [
      {
        uischema: {
          type: 'Control',
          scope: '#/properties/name',
          name: 'scoped-name',
          label: 'Scoped name',
        },
      },
    ],
  });
  const names = form.getByRole('textbox', { name: 'Scoped name', exact: true });
  await names.nth(1).waitFor();
  assert.equal(await names.nth(0).inputValue(), 'Ada');
  assert.equal(await names.nth(1).inputValue(), 'Grace');
  await names.nth(1).fill('Katherine');
  await names.nth(1).press('Tab');
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1).latestData?.second?.name === 'Katherine',
    tag,
  );
  assert.deepEqual(await form.evaluate((el) => el.latestData), {
    first: { name: 'Ada' },
    second: { name: 'Katherine' },
  });
  await assertNoTemplateDiagnostics(form);
  await form.evaluate((el) => el.remove());
}

async function testPortableLayout(page, tag) {
  const category = engineUI.elements
    .find((el) => el.type === 'Categorization')
    .elements.find((el) => el.name === 'ractive');
  const renderer = category.elements.find((el) => el.type === 'TemplateLayout');
  const form = await mountTemplateForm(page, tag, {
    schema: engineSchema,
    config: engineConfig,
    uischema: renderer,
    data: engineData,
  });
  await form
    .locator('[data-greeting]')
    .getByText('Hello ' + engineData.customerName)
    .waitFor();
  const note = form.locator('[data-slot]').getByRole('textbox').first();
  await note.waitFor();
  await note.fill('Updated in the slot');
  await note.press('Tab');
  await page.waitForFunction(
    (tag) =>
      [...document.querySelectorAll(tag)].at(-1).latestData?.ractiveNote === 'Updated in the slot',
    tag,
  );
  await note.focus();
  await note.evaluate((el) => (el.dataset.testRetained = 'true'));
  await form.evaluate((el) => {
    el.data = { ...el.latestData, customerName: 'Updated customer', priority: false };
  });
  await form.getByText('Hello Updated customer', { exact: true }).waitFor();
  await form.getByText('Standard booking', { exact: true }).waitFor();
  assert.equal(await note.getAttribute('data-test-retained'), 'true');
  assert.equal(await note.inputValue(), 'Updated in the slot');
  assert.equal(await note.evaluate((el) => el.getRootNode().activeElement === el), true);
  await form.evaluate((el) => el.remove());
}

async function testRepeatedSlots(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { title: { type: 'string' }, show: { type: 'boolean' } },
    },
    data: { title: 'Retained', show: false },
    config: engineConfig,
    uischema: {
      type: 'TemplateLayout',
      lang: 'ractive',
      template:
        '{{#if data.show}}<div data-repeat>{{>title}}</div>{{/if}}<div data-permanent>{{>title}}</div>',
      elements: [{ type: 'Control', scope: '#/properties/title', name: 'title' }],
    },
  });
  const note = form.locator('[data-permanent]').getByRole('textbox');
  await note.focus();
  await note.evaluate((el) => (el.dataset.testRetained = 'true'));
  await form.evaluate((el) => (el.data = { title: 'Retained', show: true }));
  const repeated = form.locator('[data-repeat]').getByRole('textbox');
  await repeated.waitFor();
  assert.equal(await repeated.inputValue(), 'Retained');
  assert.equal(await note.getAttribute('data-test-retained'), 'true');
  assert.equal(await note.evaluate((el) => el.getRootNode().activeElement === el), true);
  await repeated.fill('Updated in repeat');
  await repeated.press('Tab');
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1).latestData?.title === 'Updated in repeat',
    tag,
  );
  assert.equal(await note.inputValue(), 'Updated in repeat');
  await form.evaluate((el) => (el.data = { title: 'Updated in repeat', show: false }));
  await repeated.waitFor({ state: 'detached' });
  assert.equal(await note.getAttribute('data-test-retained'), 'true');
  await form.evaluate((el) => el.remove());
}

async function testPublishedLanguageResolution(page, tag) {
  const resolution = engineUI.elements
    .find((el) => el.type === 'Categorization')
    .elements.find((el) => el.name === 'resolution');
  const form = await mountTemplateForm(page, tag, {
    schema: engineSchema,
    uischema: layout(...resolution.elements),
    data: engineData,
    config: engineConfig,
  });
  await form.locator('[data-default]').getByText('Resolved by config: Northwind Books').waitFor();
  const diagnostic = form.locator('[data-template-diagnostic="template.unsupportedLanguage"]');
  assert.equal(await diagnostic.textContent(), 'The template language handlebars is unsupported.');
  assert.equal(await form.getByText('never rendered', { exact: true }).count(), 0);
  await form.evaluate((el) => {
    el.config = {
      jsonformsExtended: {
        defaultTemplateLang: 'unknown-default',
        security: { allowScriptEvaluation: true },
      },
    };
  });
  await diagnostic.getByText('The template language unknown-default is unsupported.').waitFor();
  assert.equal(await form.locator('[data-default]').count(), 0);
  assert.deepEqual(await form.evaluate((el) => el.diagnostics), [
    'template.unsupportedLanguage',
    'template.unsupportedLanguage',
  ]);
  await form.evaluate((el) => {
    el.translations = { en: { 'template.unsupportedLanguage': 'Unsupported engine: {language}' } };
    el.config = {
      jsonformsExtended: { ...el.config.jsonformsExtended, defaultTemplateLang: 'another-unknown' },
    };
  });
  await diagnostic.getByText('Unsupported engine: another-unknown').waitFor();
  assert.equal(await form.evaluate((el) => el.diagnostics.length), 3);
  await form.evaluate((el) => el.remove());
}

async function testVueLanguageAndTrust(page, tag) {
  const vue = {
    type: 'TemplateLayout',
    template:
      '<section :data-engine="\'vue\'"><p data-title>{{ data.name }}</p><slot name="field" /></section>',
    elements: [
      { type: 'Control', name: 'field', scope: '#/properties/name', label: 'Delegated name' },
    ],
  };
  const ractive = {
    type: 'TemplateLayout',
    lang: 'ractive',
    template: '<p data-explicit>Explicit Ractive: {{data.name}}</p>',
  };
  const config = {
    jsonformsExtended: { defaultTemplateLang: 'vue', dynamicValues: { enabled: true } },
  };
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { name: { type: 'string' } } },
    uischema: layout(vue, ractive),
    data: { name: 'Ada' },
    config,
  });
  const disabled = form.locator('[data-template-diagnostic="template.evaluationDisabled"]');
  await disabled.first().waitFor();
  assert.equal(await disabled.count(), 2);
  assert.equal(await form.locator('[data-engine], [data-explicit]').count(), 0);
  await form.evaluate((el) => {
    el.config = {
      jsonformsExtended: {
        ...el.config.jsonformsExtended,
        security: { allowScriptEvaluation: true },
      },
    };
  });

  await form.locator('[data-engine="vue"] [data-title]').getByText('Ada').waitFor();
  await form.locator('[data-explicit]').getByText('Explicit Ractive: Ada').waitFor();
  const control = form.getByRole('textbox', { name: 'Delegated name', exact: true });
  await control.fill('Grace');
  await control.press('Tab');
  await form.getByText('Explicit Ractive: Grace', { exact: true }).waitFor();
  await form.locator('[data-engine="vue"] [data-title]').getByText('Grace').waitFor();
  await form.evaluate((el) => (el.readonly = true));
  assert.equal(await control.isEditable(), false);
  await form.evaluate((el) => {
    el.uischema = {
      ...el.uischema,
      elements: [
        { ...el.uischema.elements[0], template: '<p>{{ data.name }}</' },
        el.uischema.elements[1],
      ],
    };
  });
  await form.locator('[data-template-diagnostic="template.renderFailed"]').waitFor();
  await form.evaluate((el) => {
    el.uischema = {
      ...el.uischema,
      elements: [
        { ...el.uischema.elements[0], template: '<p :data-recovered="true">{{ data.name }}</p>' },
        el.uischema.elements[1],
      ],
    };
  });
  await form.locator('[data-recovered="true"]').getByText('Grace').waitFor();
  assert.equal(await form.locator('[data-template-diagnostic="template.renderFailed"]').count(), 0);
  await form.evaluate((el) => {
    el.config = {
      jsonformsExtended: {
        ...el.config.jsonformsExtended,
        security: { allowScriptEvaluation: false },
      },
    };
  });
  await disabled.first().waitFor();
  assert.equal(await disabled.count(), 2);
  assert.equal(await form.locator('[data-recovered], [data-explicit]').count(), 0);
  assert.equal(await form.evaluate((el) => el.latestData.name), 'Grace');
  await form.evaluate((el) => el.remove());
}

async function testTemplateUrlPolicy(page, tag, lang) {
  const vector = behavior.find(({ id }) => id === 'template-policy-update-preserves-draft');
  const subscription = behavior.find(({ id }) => id === 'template-data-subscription-replacement');
  const { href, initialUrlPolicy, replacementUrlPolicy, unsavedInput } = vector.input;
  const config = (urlPolicy) => ({
    jsonformsExtended: { security: { allowScriptEvaluation: true, urlPolicy } },
  });
  const relationship = 'https://example.invalid/rels/ProjectDocs';
  const attributes = `data-policy-link target="_BLANK" rel="External ${relationship} NoOpEnEr OpEnEr"`;
  const links =
    lang === 'vue'
      ? `<a ${attributes} :href="data.href">Details</a><slot name="quantity" />`
      : `<a ${attributes} href="{{data.href}}">Details</a>{{>quantity}}`;
  const outputs = subscription.input.reads.map((path) => {
    const lookup = path.map((segment) => `[${JSON.stringify(segment)}]`).join('');
    return `<output data-template-value>{{ data${lookup} }}</output>`;
  });
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { href: { type: 'string' }, quantity: { type: 'integer' } },
    },
    uischema: {
      type: 'TemplateLayout',
      lang,
      template: `<section>${links}${outputs.join('')}<input data-template-draft /></section>`,
      elements: [{ type: 'Control', name: 'quantity', scope: '#/properties/quantity' }],
    },
    data: { ...subscription.input.data, href, quantity: 2 },
    config: config(initialUrlPolicy),
  });
  try {
    const link = form.locator('[data-policy-link]');
    await link.waitFor();
    assert.equal(await link.getAttribute('href'), href);
    assert.equal(await link.getAttribute('rel'), `External ${relationship} NoOpEnEr noreferrer`);
    assert.deepEqual(
      await form.locator('[data-template-value]').allTextContents(),
      subscription.expected.initialValues,
    );
    const templateDraft = form.locator('[data-template-draft]');
    await templateDraft.fill('Local template text');
    const quantity = form
      .getByRole('spinbutton', { name: 'Quantity' })
      .or(form.getByRole('textbox', { name: 'Quantity' }));
    await quantity.fill(unsavedInput);
    await quantity.evaluate((input) => (input.dataset.retainedDraft = 'true'));
    async function assertDraftsRetained() {
      assert.equal(await quantity.getAttribute('data-retained-draft'), 'true');
      assert.equal(await quantity.inputValue(), vector.expected.unsavedInput);
      assert.equal(await templateDraft.inputValue(), 'Local template text');
      assert.ok(await quantity.evaluate((input) => input.getRootNode().activeElement === input));
    }
    await form.evaluate((el, next) => (el.config = next), config(replacementUrlPolicy));
    await form.locator('[data-policy-link]:not([href])').waitFor();
    assert.equal(await link.getAttribute('href'), vector.expected.hrefAfterReplacement);
    assert.equal(await link.textContent(), 'Details');
    await assertDraftsRetained();
    assert.equal(await form.evaluate((el) => el.latestData.quantity), 2);
    assert.equal(
      await form.evaluate(
        (el) => el.diagnostics.filter((code) => code === 'template.urlRefused').length,
      ),
      1,
    );

    await form.evaluate((el, next) => (el.config = next), config(initialUrlPolicy));
    await form.locator('[data-policy-link][href="/details"]').waitFor();
    assert.equal(await link.getAttribute('rel'), `External ${relationship} NoOpEnEr noreferrer`);
    await assertDraftsRetained();

    await form.evaluate((el, next) => (el.config = next), config(replacementUrlPolicy));
    await form.locator('[data-policy-link]:not([href])').waitFor();
    await form.evaluate((el) => {
      const rest = { ...el.latestData };
      delete rest.href;
      el.data = rest;
    });
    const host = await form.elementHandle();
    await page.waitForFunction((el) => el.latestData && !('href' in el.latestData), host);
    await host.dispose();
    await form.evaluate((el, next) => (el.config = next), config(initialUrlPolicy));
    await form.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    assert.equal(await link.getAttribute('href'), null);

    await form.evaluate((el, next) => (el.data = next), {
      ...subscription.input.replacement,
      href: 'https://example.invalid/details',
      quantity: 2,
    });
    await form.locator('[data-policy-link][href="https://example.invalid/details"]').waitFor();
    assert.deepEqual(
      await form.locator('[data-template-value]').allTextContents(),
      subscription.expected.valuesAfterReplacement,
    );
    await form.evaluate((el) => {
      el.data = { ...el.latestData, href: 'ftp://example.invalid/details' };
    });
    await form.locator('[data-policy-link]:not([href])').waitFor();
    assert.equal(
      await form.evaluate(
        (el) => el.diagnostics.filter((code) => code === 'template.urlRefused').length,
      ),
      3,
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

const literalNames = behavior.find(({ id }) => id === 'template-literal-child-names').input;

function literalTemplate(lang) {
  const quote = (name) => name.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  const staticSlots = literalNames.childNames.map((name, index) => {
    const slot =
      lang === 'vue' ? `<slot name="${quote(name)}" />` : `{{> ${JSON.stringify(name)}}}`;
    return `<div data-literal-static="${index}">${slot}</div>`;
  });
  const dynamicSlot =
    lang === 'vue'
      ? '<slot :name="data.selected"><span>Missing child</span></slot>'
      : '{{> data.selected}}';
  const iteration =
    lang === 'vue'
      ? '<span v-for="child in elements" :key="child.name"><span data-literal-name>{{ child.name }}</span><slot :name="child.name" /></span>'
      : '{{#each elements}}<span data-literal-name>{{name}}</span>{{> name}}{{/each}}';
  const keys =
    lang === 'vue'
      ? '<output data-literal-keys>{{ JSON.stringify(Object.keys($slots)) }}</output>'
      : '';
  return `<section>${staticSlots.join('')}<div data-literal-dynamic>${dynamicSlot}</div><div data-literal-iteration>${iteration}</div>${keys}</section>`;
}

async function checkLiteralChildren(page, tag, lang) {
  const editorIndex = literalNames.childNames.indexOf('ordinary');
  const data = { selected: literalNames.childNames[0], quantity: 7 };
  const elements = literalNames.childNames.map((name, index) =>
    index === editorIndex
      ? { type: 'Control', name, scope: '#/properties/quantity' }
      : { type: 'Label', name, text: `Literal child ${index}` },
  );
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { quantity: { type: 'integer' }, selected: { type: 'string' } },
    },
    uischema: { type: 'TemplateLayout', lang, elements, template: literalTemplate(lang) },
    data,
    config: { jsonformsExtended: { security: { allowScriptEvaluation: true } } },
  });
  const editor = form.locator(`[data-literal-static="${editorIndex}"] input`);
  const dynamic = form.locator('[data-literal-dynamic]');
  try {
    await editor.fill('Draft');
    await editor.evaluate((input) => (input.dataset.literalEditor = 'retained'));
    for (const [index, selected] of literalNames.childNames.entries()) {
      const staticChild = form.locator(`[data-literal-static="${index}"]`);
      await form.evaluate((el, next) => (el.data = next), { ...data, selected });
      if (index === editorIndex) {
        await dynamic.locator('input').waitFor();
      } else {
        await staticChild.getByText(`Literal child ${index}`, { exact: true }).waitFor();
        await dynamic.getByText(`Literal child ${index}`, { exact: true }).waitFor();
        await form
          .locator('[data-literal-iteration]')
          .getByText(`Literal child ${index}`, { exact: true })
          .waitFor();
      }
    }
    assert.deepEqual(
      await form.locator('[data-literal-name]').allTextContents(),
      literalNames.childNames,
    );
    if (lang === 'vue') {
      assert.deepEqual(
        JSON.parse(await form.locator('[data-literal-keys]').textContent()),
        literalNames.childNames,
      );
    } else {
      const anchors = await form
        .locator('[data-literal-static] [data-jsonforms-slot]')
        .evaluateAll((nodes) => nodes.map((node) => node.dataset.jsonformsSlot));
      assert.deepEqual(anchors, literalNames.childNames);
    }
    assert.equal(await editor.getAttribute('data-literal-editor'), 'retained');
    assert.ok(await editor.evaluate((input) => input.getRootNode().activeElement === input));
    assert.equal(await editor.inputValue(), 'Draft');
    await assertNoTemplateDiagnostics(form);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function checkMissingLiteralChildren(page, tag, lang) {
  const template =
    lang === 'vue'
      ? '<section data-missing-literal><slot :name="data.selected">Missing child</slot></section>'
      : '<section data-missing-literal>{{> data.selected}}</section>';
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { selected: { type: 'string' } } },
    uischema: {
      type: 'TemplateLayout',
      lang,
      template,
      elements: [{ type: 'Label', name: 'ordinary', text: 'Existing child' }],
    },
    data: { selected: 'ordinary' },
    config: { jsonformsExtended: { security: { allowScriptEvaluation: true } } },
  });
  const slot = form.locator('[data-missing-literal]');
  const host = await form.elementHandle();
  try {
    await slot.getByText('Existing child').waitFor();
    for (const selected of literalNames.missingNames) {
      await form.evaluate((el, selected) => (el.data = { selected }), selected);
      await page.waitForFunction(
        ([el, name]) => el.latestData?.selected === name,
        [host, selected],
      );
      assert.equal(await slot.textContent(), lang === 'vue' ? 'Missing child' : '');
      await assertNoTemplateDiagnostics(form);
    }
  } finally {
    await host.dispose();
    await form.evaluate((el) => el.remove());
  }
}

export async function testVueTemplateEngineUnavailable(page, tag) {
  await page.route(/\/compiler-dom\.esm-bundler-[^/]+\.js(?:\?.*)?$/, (route) => route.abort());
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object' },
    uischema: { type: 'TemplateLayout', lang: 'vue', template: '<p data-compiled>Compiled</p>' },
    data: {},
    config: engineConfig,
  });
  const alert = form.locator('[data-template-diagnostic="template.engineLoadFailed"]');
  await alert.waitFor();
  assert.match(await alert.textContent(), /The Vue template engine could not load/);
  assert.equal(await form.locator('[data-compiled]').count(), 0);
  assert.deepEqual(await form.evaluate((element) => element.diagnostics), [
    'template.engineLoadFailed',
  ]);
  await form.evaluate((el) => el.remove());
}

export async function testRactiveEngineUnavailable(page, tag, url) {
  let requests = 0;
  await page.route(/\/(?:npm\.)?ractive(?:\.min)?-[^/]+\.js(?:\?.*)?$/, (route) => {
    requests += 1;
    return route.abort();
  });
  await page.goto(url);
  await page.waitForFunction((name) => customElements.get(name), tag);
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { name: { type: 'string', title: 'Name' } } },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/name' },
        { type: 'TemplateLayout', lang: 'ractive', template: '<p>Rendered {{data.name}}</p>' },
      ],
    },
    data: { name: 'Ada' },
  });
  const name = form.getByRole('textbox', { name: 'Name' });
  await name.waitFor();
  await form.locator('[data-template-diagnostic="template.evaluationDisabled"]').waitFor();
  assert.equal(requests, 0);
  await form.evaluate((element, config) => (element.config = config), engineConfig);

  const diagnostic = form.locator('[data-template-diagnostic="template.engineLoadFailed"]');
  await diagnostic.getByRole('alert').waitFor();
  assert.match(await diagnostic.textContent(), /The Ractive template engine could not load/);
  assert.equal(requests, 1);
  assert.deepEqual(await form.evaluate((element) => element.diagnostics), [
    'template.evaluationDisabled',
    'template.engineLoadFailed',
  ]);
  await name.fill('Grace');
  await name.press('Tab');
  assert.equal(await name.inputValue(), 'Grace');
}

async function testRactiveRenderFailure(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { name: { type: 'string' } } },
    uischema: { type: 'TemplateLayout', lang: 'ractive', template: '{{#if data.name}}Unclosed' },
    data: { name: 'Ada' },
    config: engineConfig,
  });
  await form.locator('[data-template-diagnostic="template.renderFailed"]').waitFor();
  assert.deepEqual(await form.evaluate((element) => element.diagnostics), [
    'template.renderFailed',
  ]);
  await form.evaluate((el) => {
    el.uischema = { ...el.uischema, template: '<p>Recovered {{data.name}}</p>' };
  });
  await form.getByText('Recovered Ada', { exact: true }).waitFor();
  assert.equal(await form.locator('[data-template-diagnostic="template.renderFailed"]').count(), 0);
  await form.evaluate((el) => el.remove());
}

async function testVueRenderRecovery(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { name: { type: 'string', title: 'Name' } } },
    uischema: layout(
      { type: 'Control', scope: '#/properties/name' },
      {
        type: 'TemplateLayout',
        lang: 'vue',
        template: '<p data-recovered-name>{{ data.name.toUpperCase() }}</p>',
      },
    ),
    data: {},
    config: engineConfig,
  });
  const field = form.getByRole('textbox', { name: 'Name', exact: true });
  const diagnostic = form.locator('[data-template-diagnostic="template.renderFailed"]');
  const rendered = form.locator('[data-recovered-name]');
  try {
    await diagnostic.and(form.getByRole('alert')).waitFor();
    await field.fill('Ada');
    await field.press('Tab');
    await rendered.and(page.getByText('ADA', { exact: true })).waitFor();
    await diagnostic.waitFor({ state: 'hidden' });

    await form.evaluate((element) => (element.data = {}));
    await diagnostic.waitFor();
    await form.evaluate((element) => (element.data = { name: 'Grace' }));
    await rendered.and(page.getByText('GRACE', { exact: true })).waitFor();
    await diagnostic.waitFor({ state: 'hidden' });
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testTemplateComposition(page, tag) {
  for (const lang of ['ractive', 'vue']) {
    await checkLiteralChildren(page, tag, lang);
    await checkMissingLiteralChildren(page, tag, lang);
  }
  await testTemplateUrlPolicy(page, tag, 'ractive');
  await testTemplateUrlPolicy(page, tag, 'vue');
  await testPublishedTemplate(page, tag);
  await testNamedOwnership(page, tag);
  await testScopedTemplate(page, tag);
  await testPortableLayout(page, tag);
  await testRepeatedSlots(page, tag);
  await testPublishedLanguageResolution(page, tag);
  await testVueLanguageAndTrust(page, tag);
  await testVueRenderRecovery(page, tag);
  await testRactiveRenderFailure(page, tag);
}

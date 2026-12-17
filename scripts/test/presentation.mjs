import assert from 'node:assert/strict';
import markupConfig from '@chobantonov/jsonforms-extended-spec/examples/markup-label/config.json' with { type: 'json' };
import markupData from '@chobantonov/jsonforms-extended-spec/examples/markup-label/data.json' with { type: 'json' };
import markupSchema from '@chobantonov/jsonforms-extended-spec/examples/markup-label/schema.json' with { type: 'json' };
import markupUI from '@chobantonov/jsonforms-extended-spec/examples/markup-label/uischema.json' with { type: 'json' };
import markupTranslations from '@chobantonov/jsonforms-extended-spec/examples/markup-label/translations.json' with { type: 'json' };
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import celHelpers from '@chobantonov/jsonforms-extended-spec/conformance/cel-helpers.json' with { type: 'json' };
import interpolationConfig from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/config.json' with { type: 'json' };
import interpolationData from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/data.json' with { type: 'json' };
import interpolationSchema from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/schema.json' with { type: 'json' };
import interpolationUI from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/uischema.json' with { type: 'json' };
import interpolationTranslations from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/translations.json' with { type: 'json' };
import presentationConfig from '@chobantonov/jsonforms-extended-spec/examples/presentation/config.json' with { type: 'json' };
import presentationData from '@chobantonov/jsonforms-extended-spec/examples/presentation/data.json' with { type: 'json' };
import presentationSchema from '@chobantonov/jsonforms-extended-spec/examples/presentation/schema.json' with { type: 'json' };
import presentationTranslations from '@chobantonov/jsonforms-extended-spec/examples/presentation/translations.json' with { type: 'json' };
import presentationUI from '@chobantonov/jsonforms-extended-spec/examples/presentation/uischema.json' with { type: 'json' };

export async function testPresentationDemo(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?webcomponent=${webcomponent}#/examples/presentation-renderers?drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page
    .getByRole('img', { name: 'Blue circle beside the words Presentation renderers' })
    .waitFor();
  await expectSpacerHeights(page, [32, 64]);

  await page.goto(
    `${url}?webcomponent=${webcomponent}#/examples/spec-presentation?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const image = page.getByRole('img', { name: 'Course completion badge' });
  await image.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.equal(await image.getAttribute('src'), presentationData.badgeImage);
  const field = page.getByRole('textbox', { name: 'Badge image URL' });
  const failure = page.getByRole('alert').filter({ hasText: 'Course completion badge' });
  await field.fill('https://example.invalid/missing-badge.png');
  await field.press('Tab');
  await failure.getByText(/could not be loaded/).waitFor({ timeout: 5000 });
  await field.fill('');
  await field.press('Tab');
  await image.waitFor({ state: 'hidden' });
  await failure.waitFor({ state: 'hidden' });
  await field.fill(presentationData.badgeImage);
  await field.press('Tab');
  await image.waitFor();
  await selectPresentationTab(page, 'Link');
  await expectPresentationLinks(page, 'en');
  await selectPresentationTab(page, 'Spacer and Separator');
  await expectSeparatorOrientation(page, tag);
  await expectSpacerHeights(page, [32, 64, 0]);
}

async function selectPresentationTab(page, name) {
  await page
    .getByRole('tab', { name, exact: true })
    .or(page.getByRole('button', { name, exact: true }))
    .click();
}

async function expectSpacerHeights(page, expected) {
  const space = await page.locator('.jsonforms-spacer').evaluateAll((elements) =>
    elements.map((element) => {
      const parent = element.parentElement;
      const slot = parent.matches('.jsonforms-portable-layout-item') ? parent : element;
      return {
        height: slot.getBoundingClientRect().height,
        hidden: element.getAttribute('aria-hidden'),
      };
    }),
  );
  assert.deepEqual(
    space.map(({ height }) => height),
    expected,
  );
  assert.ok(space.every(({ hidden }) => hidden === 'true'));
}

async function testPortablePresentationPolicy(page, tag) {
  const url = behavior.find(({ id }) => id === 'url-script');
  const markdown = behavior.find(({ id }) => id === 'markdown-substitution');
  const text = markdown.expected.text;
  const form = await mount(page, tag, {
    schema: { type: 'object' },
    data: {},
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Link', label: 'External page', href: url.input.url },
        {
          type: 'Label',
          text: markdown.input.text,
          options: {
            markup: markdown.input.markup,
            interpolate: true,
            textParams: markdown.input.params,
          },
        },
      ],
    },
  });
  try {
    await form.getByText('External page', { exact: true }).waitFor();
    assert.equal(
      (await form.getByRole('link', { name: 'External page' }).count()) > 0,
      url.expected.allowed,
    );
    await form.getByText(text, { exact: true }).waitFor();
    assert.equal(
      (await form.locator('strong').getByText('Jo', { exact: true }).count()) > 0,
      markdown.expected.substitutionCreatesMarkup,
    );
    await expectDiagnostics(form, ['link.urlPolicy']);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testPresentation(page, tag) {
  await testLinks(page, tag);
  await testSeparators(page, tag);
  await testPortablePresentationPolicy(page, tag);
  await testImageViewSourceResolution(page, tag);
  const form = await mount(page, tag, {
    schema: markupSchema,
    data: markupData,
    config: markupConfig,
    translations: markupTranslations,
    uischema: {
      type: 'VerticalLayout',
      elements: markupUI.elements[0].elements.flatMap((tab) => tab.elements),
    },
  });
  const code = form.locator('code').getByText('WS-2417', { exact: true });
  await code.waitFor();
  const allowed = form.getByRole('link', { name: 'venue access notes' });
  assert.equal(await allowed.getAttribute('href'), 'https://example.com/venue');
  assert.match(await allowed.getAttribute('rel'), /noopener/);
  await form.getByRole('link', { name: 'terms', exact: true }).waitFor();
  await form.getByText(/old policy page/).waitFor();
  assert.equal(await form.getByRole('link', { name: 'old policy page' }).count(), 0);
  await form.getByText(/# Cancellation/).waitFor();
  assert.equal(await form.getByRole('heading', { name: 'Cancellation' }).count(), 0);
  assert.equal(
    await form
      .locator('strong')
      .getByText('15 minutes')
      .evaluate((el) => !!el.closest('.jsonforms-markup-typography')),
    false,
  );
  await expectDiagnostics(form, ['markdown.urlPolicy', 'markup.unsupported']);

  await form.evaluate((el) => {
    el.config = { jsonformsExtended: { markup: { markdown: { profile: 'extended' } } } };
  });
  await form.getByRole('heading', { name: 'Cancellation' }).waitFor();
  await form.getByRole('link', { name: 'old policy page' }).waitFor();

  await form.evaluate((el) => {
    el.locale = 'bg';
    el.config = { jsonformsExtended: { markup: { markdown: { enabled: false } } } };
  });
  await form.getByText(/\*\*Инструкции за пристигане\.\*\*/).waitFor();
  await form.locator('code').first().waitFor({ state: 'detached' });
  await expectDiagnostics(form, ['markup.disabled']);
  await form.evaluate((el) => el.remove());

  const presentation = await mount(page, tag, {
    schema: presentationSchema,
    data: presentationData,
    config: presentationConfig,
    uischema: {
      type: 'VerticalLayout',
      elements: presentationUI.elements[1].elements.slice(0, 2).flatMap((tab) => tab.elements),
    },
  });
  const scoped = presentation.getByRole('img', { name: 'Course completion badge' });
  await scoped.waitFor();
  assert.equal(await scoped.getAttribute('src'), presentationData.badgeImage);
  const blank = presentation.getByRole('link', { name: 'Opens in a new tab' });
  assert.equal(await blank.getAttribute('target'), '_blank');
  assert.match(await blank.getAttribute('rel'), /noreferrer/);
  await presentation.evaluate((el) => {
    el.data = { ...el.data, badgeImage: 7 };
  });
  await scoped.waitFor({ state: 'detached' });
  await expectDiagnostics(presentation, ['image.nonStringSource']);
  const unavailable = presentation
    .getByRole('alert')
    .filter({ hasText: 'Course completion badge' });
  await unavailable.getByText(/needs a valid image address/).waitFor({ timeout: 5000 });
  const nativeAlert = tag.endsWith('-antdv')
    ? '.ant-alert-warning'
    : tag.endsWith('-vuetify')
      ? '.v-alert'
      : '[data-slot="alert"]';
  assert.equal(await unavailable.and(presentation.locator(nativeAlert)).count(), 1);
  await presentation.evaluate((el) => {
    el.config = {};
  });
  await presentation
    .getByRole('img', { name: 'Blue circle beside the words Course handbook' })
    .waitFor({ state: 'detached' });
  await expectDiagnostics(presentation, ['image.urlRefused']);
  const blocked = presentation
    .getByRole('alert')
    .filter({ hasText: 'Blue circle beside the words Course handbook' });
  await blocked.getByText(/image is blocked/i).waitFor({ timeout: 5000 });
  await presentation.evaluate((el, config) => {
    el.config = config;
    el.data = { ...el.data, badgeImage: '' };
  }, presentationConfig);
  await blocked.waitFor({ state: 'hidden' });
  await unavailable.waitFor({ state: 'hidden' });
  await presentation.evaluate((el) => el.remove());
}

async function expectPresentationLinks(root, locale) {
  const catalog = presentationTranslations[locale];
  const name = (key) => ({ name: catalog[`${key}.label`], exact: true });
  const handbook = root.getByRole('link', name('handbook'));
  const documentation = root.getByRole('link', name('jsonformsDocs'));
  const email = root.getByRole('link', name('emailHr'));
  await handbook.waitFor();
  assert.equal(await handbook.getAttribute('href'), '/handbook');
  assert.equal(await documentation.getAttribute('target'), '_blank');
  assert.match(await documentation.getAttribute('rel'), /\bnoopener\b/i);
  assert.equal(await email.getAttribute('href'), 'mailto:hr@example.com');
  await root.getByRole('link', { name: 'Untranslated link', exact: true }).waitFor();
  await root.getByText('Not yet published', { exact: true }).waitFor();
  assert.equal(await root.getByRole('link', { name: 'Not yet published', exact: true }).count(), 0);
}

async function testLinks(page, tag) {
  const { elements } = presentationUI.elements[1].elements.find(({ name }) => name === 'link');
  const relation = 'https://example.com/rels/ProjectDocs';
  const link = {
    type: 'Link',
    label: 'Custom link',
    href: '/project-docs',
    target: '_BLANK',
    rel: `External ${relation} NoOpEnEr OpEnEr`,
  };
  const literalLabel = { type: 'Link', label: 'Benefits guide', href: '/benefits' };
  const unlabeled = { type: 'Link', href: '/employee/help' };
  const form = await mount(page, tag, {
    schema: presentationSchema,
    data: presentationData,
    translations: {
      ...presentationTranslations,
      bg: { ...presentationTranslations.bg, 'Benefits guide': 'Справочник за придобивките' },
    },
    uischema: { type: 'VerticalLayout', elements: [...elements, link, literalLabel, unlabeled] },
  });
  try {
    const custom = form.getByRole('link', { name: 'Custom link', exact: true });
    assert.equal(await custom.getAttribute('target'), '_blank');
    assert.equal(await custom.getAttribute('rel'), `External ${relation} NoOpEnEr noreferrer`);
    await expectPresentationLinks(form, 'en');
    await form.getByRole('link', { name: 'Benefits guide', exact: true }).waitFor();
    await form.getByRole('link', { name: '/employee/help', exact: true }).waitFor();
    await form.evaluate((element) => (element.locale = 'bg'));
    await expectPresentationLinks(form, 'bg');
    const translated = form.getByRole('link', { name: 'Справочник за придобивките', exact: true });
    assert.equal(await translated.getAttribute('href', { timeout: 3000 }), '/benefits');

    await form.evaluate((element) => {
      element.config = { jsonformsExtended: { security: { urlPolicy: { allowRelative: false } } } };
    });
    await custom.waitFor({ state: 'hidden' });
    await form.getByText('Custom link', { exact: true }).waitFor();
    await form
      .locator('[data-link-inert]')
      .getByText('Справочник за придобивките', { exact: true })
      .waitFor();
    assert.equal(await translated.count(), 0);
    await expectDiagnostics(form, ['link.urlPolicy']);

    await form.evaluate(
      (element, definition) => {
        element.config = {};
        element.uischema = definition;
      },
      { ...link, rel: ['external'] },
    );
    assert.equal(await custom.getAttribute('rel'), 'noopener noreferrer');
    await expectDiagnostics(form, ['link.relType']);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testSeparators(page, tag) {
  const spacing = presentationUI.elements[1].elements.find(({ name }) => name === 'spacing');
  const form = await mount(page, tag, {
    schema: presentationSchema,
    data: presentationData,
    uischema: { type: 'VerticalLayout', elements: spacing.elements },
  });
  try {
    await expectSeparatorOrientation(form, tag);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function expectSeparatorOrientation(root, tag) {
  const separator = (orientation) =>
    root
      .getByRole('separator')
      .and(root.locator(`.jsonforms-separator[aria-orientation="${orientation}"]`));
  const horizontal = separator('horizontal').last();
  const vertical = separator('vertical');
  await horizontal.waitFor({ timeout: 5000 });
  await vertical.waitFor({ timeout: 5000 });
  const horizontalSize = await horizontal.boundingBox();
  const verticalSize = await vertical.boundingBox();
  assert.ok(horizontalSize.width > horizontalSize.height);
  assert.ok(
    verticalSize.height > 20 && verticalSize.width <= 2,
    `Expected a narrow divider that fills the row, got ${verticalSize.width} × ${verticalSize.height}`,
  );
  const dividesRow = await vertical.evaluate((element) => {
    const item = element.parentElement;
    const previous = item.previousElementSibling.getBoundingClientRect();
    const next = item.nextElementSibling.getBoundingClientRect();
    const divider = element.getBoundingClientRect();
    return previous.right <= divider.left && divider.right <= next.left;
  });
  assert.ok(dividesRow);
  assert.equal(await vertical.getAttribute('tabindex'), null);

  const native = tag.endsWith('-antdv')
    ? '.ant-divider-vertical'
    : tag.endsWith('-vuetify')
      ? '.v-divider--vertical'
      : '[data-orientation="vertical"]';
  assert.equal(await vertical.and(root.locator(native)).count(), 1);
}

async function testImageViewSourceResolution(page, tag) {
  const images = /\/(literal|allowed-type|missing-alt|legacy)\.png$/;
  await page.route(images, (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
    }),
  );
  const form = await mount(page, tag, {
    schema: {
      type: 'object',
      definitions: { number: { type: 'number' } },
      properties: {
        'badge.icon': { type: 'string' },
        badge: { type: 'object', properties: { icon: { type: 'string' } } },
        count: { type: 'number' },
        numberThroughRef: { allOf: [{ $ref: '#/definitions/number' }] },
        nonStringChoice: { anyOf: [{ type: 'integer' }, { const: false }] },
        exceptStrings: { not: { type: 'string' } },
        nullableString: { anyOf: [{ type: 'null' }, { type: 'string', minLength: 50 }] },
      },
    },
    data: {
      'badge.icon': '/literal.png',
      badge: { icon: '/nested.png' },
      count: 2,
      numberThroughRef: '/wrong-number.png',
      nonStringChoice: '/wrong-choice.png',
      exceptStrings: '/wrong-negation.png',
      nullableString: '/allowed-type.png',
      unknown: '/undeclared.png',
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'ImageView', scope: '#/properties/badge.icon', alt: 'Literal dotted key' },
        { type: 'ImageView', scope: '#/properties/count', alt: 'Numeric scope' },
        {
          type: 'ImageView',
          scope: '#/properties/numberThroughRef',
          alt: 'Referenced numeric scope',
        },
        { type: 'ImageView', scope: '#/properties/nonStringChoice', alt: 'Non-string choice' },
        { type: 'ImageView', scope: '#/properties/exceptStrings', alt: 'Negated string type' },
        { type: 'ImageView', scope: '#/properties/nullableString', alt: 'Nullable string type' },
        { type: 'ImageView', scope: '#/properties/unknown', alt: 'Unresolved scope' },
        { type: 'ImageView', alt: 'Missing source' },
        { type: 'ImageView', src: '/missing-alt.png' },
        { type: 'ImageView', src: '', scope: '#/properties/badge.icon', alt: 'Explicit blank' },
        { type: 'ImageView', src: 1, scope: '#/properties/badge.icon', alt: 'Invalid source' },
        { type: 'ImageView', options: { src: '/legacy.png', alt: 'Legacy fallback' } },
      ],
    },
  });
  try {
    const literal = form.getByRole('img', { name: 'Literal dotted key' });
    assert.equal(await literal.getAttribute('src'), '/literal.png');
    const sources = await form
      .locator('img')
      .evaluateAll((images) => images.map((image) => image.getAttribute('src')));
    assert.deepEqual(sources, [
      '/literal.png',
      '/allowed-type.png',
      '/missing-alt.png',
      '/legacy.png',
    ]);
    await expectDiagnostics(form, [
      'image.scopeNotString',
      'image.noSource',
      'image.missingAlt',
      'image.nonStringSource',
    ]);
    const scopeErrors = await form.evaluate(
      (element) =>
        element.presentationDiagnostics.filter((code) => code === 'image.scopeNotString').length,
    );
    assert.equal(scopeErrors, 5);
  } finally {
    await form.evaluate((element) => element.remove());
    await page.unroute(images);
  }
}

export async function testLabelInterpolation(page, tag) {
  const localeCase = behavior.find(({ id }) => id === 'interpolation-explicit-locale');
  const { elements } = interpolationUI.elements.find(({ label }) => label === 'Both together');
  const form = await mount(page, tag, {
    schema: interpolationSchema,
    data: interpolationData,
    config: {
      jsonformsExtended: {
        ...interpolationConfig.jsonformsExtended,
        security: { allowScriptEvaluation: true },
      },
    },
    translations: interpolationTranslations,
    uischema: {
      type: 'VerticalLayout',
      elements: [
        ...elements.filter(({ type }) => type === 'Label'),
        localeCase.input.uischema,
        {
          type: 'Label',
          text: 'Host: {greeting}',
          options: {
            template: true,
            interpolate: true,
            textParams: { greeting: '{context.greeting}' },
          },
        },
        { type: 'Label', text: 'Legacy: {{ data.customerName }}', options: { template: true } },
      ],
    },
    interpolationContext: { greeting: 'Ready' },
  });
  const summary = form.locator('strong [data-text-param="account"]');
  await summary.getByText(interpolationData.customerName, { exact: true }).waitFor();
  await form.getByText(`Account holder: ${interpolationData.displayName}`).waitFor();
  assert.equal(await form.locator('[data-text-param="holder"]').count(), 0);
  const profile = form.locator('a[href^="#/users/"]');
  await profile.waitFor();
  const href = await profile.getAttribute('href');
  assert.equal(decodeURIComponent(href.slice('#/users/'.length)), interpolationData.accountId);
  assert.doesNotMatch(href.slice('#/users/'.length), /[/?#&]/);
  await form.getByText('Host: Ready').waitFor();
  await form.getByText('Legacy: {{ data.customerName }}', { exact: true }).waitFor();

  for (const [index, locale] of localeCase.input.hostLocaleSequence.entries()) {
    await form.evaluate((el, locale) => (el.locale = locale), locale);
    const [language, hostLocale] = localeCase.expected.textSequence[index].split(' / ');
    const markers = localeCase.expected.parameterSpans;
    await form.locator(`[data-text-param="${markers[0]}"]`).getByText(language).waitFor();
    await form.locator(`[data-text-param="${markers[1]}"]`).getByText(hostLocale).waitFor();
  }
  await form.evaluate((el) => {
    el.data = { ...el.data, customerName: '**New** name' };
    el.interpolationContext = { greeting: 'Updated' };
  });
  await summary.getByText('**New** name', { exact: true }).waitFor();
  await form.getByText('Host: Updated').waitFor();
  assert.deepEqual(await form.evaluate((el) => el.presentationDiagnostics), []);
  await form.evaluate((el) => (el.config = {}));
  await expectDiagnostics(form, ['label.interpolation']);
  await form.evaluate((el) => el.remove());
  await testLabelMarkerUpdates(page, tag);
  await testEncodedComponentLinks(page, tag);
  await testViewerTimeZones(page, tag);
}

async function testLabelMarkerUpdates(page, tag) {
  const { input, expected } = behavior.find(({ id }) => id === 'styling-label-override-updates');
  const label = {
    type: 'Label',
    text: `**${input.text}**`,
    options: {
      markup: 'markdown',
      interpolate: input.interpolate,
      textParams: input.params,
    },
  };
  const form = await mount(page, tag, {
    schema: { type: 'object' },
    data: {},
    uischema: { type: 'VerticalLayout', options: input.parentLayoutOptions, elements: [label] },
  });
  const strong = form.locator('strong');
  try {
    const text = input.text.replace('{plan}', input.params.plan);
    await strong.getByText(text, { exact: true }).waitFor();
    for (const [index, step] of input.steps.entries()) {
      await form.evaluate((element, { hostDefault, localOverride, removeLocalOverride }) => {
        if (typeof hostDefault === 'boolean') {
          element.config = { jsonformsExtended: { markup: { textParamSpans: hostDefault } } };
        }
        if (typeof localOverride === 'boolean' || removeLocalOverride) {
          const layout = element.uischema;
          const [label] = layout.elements;
          const options = { ...label.options };
          if (removeLocalOverride) delete options.textParamSpans;
          else options.textParamSpans = localOverride;
          element.uischema = { ...layout, elements: [{ ...label, options }] };
        }
      }, step);
      const marker = strong.locator('[data-text-param="plan"]');
      if (expected.effectiveValues[index]) await marker.waitFor();
      else await marker.waitFor({ state: 'detached' });
      assert.equal(await strong.textContent(), text);
      assert.deepEqual(await form.evaluate((el) => el.data), {});
    }
    assert.deepEqual(await form.evaluate((el) => el.presentationDiagnostics), []);

    const eligibility = behavior.find(({ id }) => id === 'styling-eligibility');
    await form.evaluate((el, input) => {
      el.uischema = {
        type: 'Label',
        text: input.text,
        options: {
          interpolate: input.interpolate,
          textParamSpans: input.textParamSpans,
          textParams: input.params,
        },
      };
    }, eligibility.input);
    const markers = form.locator('[data-text-param]');
    await markers.last().waitFor();
    assert.deepEqual(
      await markers.evaluateAll((nodes) =>
        nodes.map((node) => [node.dataset.textParam, node.textContent]),
      ),
      eligibility.expected.parameterSpans.map((name, index) => [
        name,
        eligibility.expected.spanTexts[index],
      ]),
    );
    await expectDiagnostics(form, ['label.interpolation']);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testEncodedComponentLinks(page, tag) {
  const { input } = behavior.find(({ id }) => id === 'cel-url-component-encoding');
  const { scope } = celHelpers.cases.find(({ id }) => id === 'unbalanced-markup-delimiters');
  const ids = [...input.ids, scope.value];
  const label = (id, part) => ({
    type: 'Label',
    text: input.message,
    options: { part, markup: 'markdown', interpolate: true, textParams: { name: input.name, id } },
  });
  for (const profile of input.profiles) {
    const form = await mount(page, tag, {
      schema: { type: 'object' },
      data: {},
      config: { jsonformsExtended: { markup: { markdown: { profile } } } },
      uischema: {
        type: 'VerticalLayout',
        elements: [
          ...ids.map((id, index) => label(id, `encoded-${index}`)),
          label(42, 'invalid-id'),
        ],
      },
    });
    try {
      for (const [index, id] of ids.entries()) {
        const slot = form.locator(`[data-part="encoded-${index}"]`);
        const link = slot.getByRole('link', { name: input.name, exact: true });
        await link.waitFor();
        const href = await link.getAttribute('href');
        assert.ok(href.startsWith('#/users/'));
        const component = href.slice('#/users/'.length);
        assert.equal(decodeURIComponent(component), id);
        assert.doesNotMatch(component, /[/?#&]/);
        assert.equal(await slot.getByRole('link').count(), 1);
        assert.equal(await link.locator('strong').count(), 0);
      }
      await expectDiagnostics(form, ['label.interpolation']);
      assert.deepEqual(await form.evaluate((el) => el.presentationDiagnostics), [
        'label.interpolation',
      ]);
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

async function testViewerTimeZones(page, tag) {
  const { input } = behavior.find(({ id }) => id === 'cel-date-time-formatting');
  const [expression] = input.expressions;
  const [offset, utc, malformed] = input.values;
  const label = (value, text, part) => ({
    type: 'Label',
    text: `${text} {${expression}}`,
    options: { part, interpolate: true, textParams: { value } },
  });
  const currentZone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  for (const timezoneId of input.viewerTimeZones) {
    const viewer =
      timezoneId === currentZone ? page : await page.context().browser().newPage({ timezoneId });
    const errors = [];
    const onPageError = (error) => errors.push(error.message);
    viewer.on('pageerror', onPageError);
    try {
      if (viewer !== page) await viewer.goto(page.url());
      await viewer.waitForFunction((tag) => customElements.get(tag), tag);
      const form = await mount(viewer, tag, {
        schema: { type: 'object' },
        data: {},
        uischema: {
          type: 'VerticalLayout',
          elements: [
            label(offset, 'Offset:', 'offset'),
            label(utc, 'UTC:', 'utc'),
            label(malformed, 'Invalid:', 'invalid'),
            label('2026-10-01T24:00:00Z', 'Invalid hour:', 'invalid-hour'),
          ],
        },
      });
      try {
        for (const locale of input.locales) {
          await form.evaluate((el, locale) => (el.locale = locale), locale);
          const display = await viewer.evaluate(
            ({ locale, utc, timezoneId }) =>
              new Intl.DateTimeFormat(locale, {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: timezoneId,
              }).format(new Date(utc)),
            { locale, utc, timezoneId },
          );
          await form.getByText(`Offset: ${display}`, { exact: true }).waitFor();
          await form.getByText(`UTC: ${display}`, { exact: true }).waitFor();
        }
        await form.getByText('Invalid:', { exact: true }).waitFor();
        await form.getByText('Invalid hour:', { exact: true }).waitFor();
        await expectDiagnostics(form, ['label.interpolation']);
        assert.deepEqual(errors, []);
      } finally {
        await form.evaluate((el) => el.remove());
      }
    } finally {
      viewer.off('pageerror', onPageError);
      if (viewer !== page) await viewer.close();
    }
  }
}

async function mount(page, tag, definition) {
  await page.evaluate(
    ({ tag, definition }) => {
      const form = document.createElement(tag);
      Object.assign(form, definition);
      form.presentationDiagnostics = [];
      form.addEventListener('ui-diagnostic', ({ detail }) => {
        const diagnostic = Array.isArray(detail) ? detail[0] : detail;
        form.presentationDiagnostics.push(diagnostic.code);
      });
      document.body.append(form);
    },
    { tag, definition },
  );
  return page.locator(tag).last();
}

async function expectDiagnostics(form, codes) {
  await form
    .page()
    .waitForFunction(
      ([el, expected]) => expected.every((code) => el.presentationDiagnostics.includes(code)),
      [await form.elementHandle(), codes],
      { timeout: 8000 },
    );
}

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
import presentationUI from '@chobantonov/jsonforms-extended-spec/examples/presentation/uischema.json' with { type: 'json' };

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
  await testPortablePresentationPolicy(page, tag);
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
  await expectDiagnostics(presentation, ['image.sourceType']);
  await presentation.evaluate((el) => {
    el.config = {};
  });
  await presentation
    .getByRole('img', { name: 'Blue circle beside the words Course handbook' })
    .waitFor({ state: 'detached' });
  await expectDiagnostics(presentation, ['image.urlPolicy']);
  await presentation.evaluate((el) => el.remove());
}

export async function testLabelInterpolation(page, tag) {
  const localeCase = behavior.find(({ id }) => id === 'interpolation-explicit-locale');
  const { elements } = interpolationUI.elements.find(({ label }) => label === 'Both together');
  const form = await mount(page, tag, {
    schema: interpolationSchema,
    data: interpolationData,
    config: interpolationConfig,
    translations: interpolationTranslations,
    uischema: {
      type: 'VerticalLayout',
      elements: [
        ...elements.filter(({ type }) => type === 'Label'),
        localeCase.input.uischema,
        {
          type: 'Label',
          text: 'Host: {greeting}',
          options: { interpolate: true, textParams: { greeting: '{context.greeting}' } },
        },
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

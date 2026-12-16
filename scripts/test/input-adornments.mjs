import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const vector = (id) => behavior.find((item) => item.id === id);
const display = vector('adornment-display-only');
const ordered = vector('adornment-ordered-composition');
const fallback = vector('adornment-translation-and-icon-fallback');
const textLike = vector('adornment-text-like-variant-coverage');
const choice = vector('adornment-library-slot-convention');

async function testAdornmentDiagnostics(page, tag) {
  const data = { title: 'Initial title', volume: 3, source: 'const value = 3;' };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        volume: { type: 'integer', title: 'Volume', minimum: 1, maximum: 5, default: 3 },
        source: { type: 'string' },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        {
          type: 'Control',
          scope: '#/properties/title',
          options: { startAdornment: ['Ignored raw entry', { kind: 'text', text: 'Keep me' }] },
        },
        {
          type: 'Control',
          scope: '#/properties/volume',
          options: { slider: true, endAdornment: 'Slider suffix' },
        },
        {
          type: 'Control',
          scope: '#/properties/source',
          options: { format: 'code', startAdornment: 'Editor prefix' },
        },
      ],
    },
    data,
  });
  try {
    await form.getByText('Keep me', { exact: true }).waitFor();
    await form.getByRole('slider', { name: 'Volume' }).waitFor();
    await form.locator('.monaco-editor').waitFor();
    const expected = [
      'adornment.invalid',
      'adornment.unsupportedVariant',
      'adornment.unsupportedVariant',
    ];
    assert.deepEqual(await form.evaluate((element) => [...element.diagnostics].sort()), expected);
    for (const text of ['Ignored raw entry', 'Slider suffix', 'Editor prefix']) {
      assert.equal(await form.getByText(text, { exact: true }).count(), 0);
    }
    assert.deepEqual(await form.evaluate((element) => element.latestData), data);
    assert.equal(await form.evaluate((element) => element.latestValidity.valid), true);
    const title = form.getByRole('textbox', { name: 'Title', exact: true });
    await title.fill('Updated title');
    await title.press('Tab');
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.title === 'Updated title',
      tag,
    );
    assert.deepEqual(await form.evaluate((element) => [...element.diagnostics].sort()), expected);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testSelectAdornments(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { category: { type: 'string', enum: ['First', 'Second'] } },
    },
    uischema: { type: 'Control', scope: '#/properties/category', options: choice.input.options },
    data: { category: 'First' },
  });
  const field = form.locator('[id$="category-input"]');
  try {
    await field.focus();
    const clear = form.getByRole('button', { name: 'Clear value' });
    const suffix = form.getByText(choice.input.options.endAdornment.text, { exact: true });
    await suffix.waitFor();
    const clearBox = await clear.boundingBox();
    const suffixBox = await suffix.boundingBox();
    assert.ok(clearBox.x + clearBox.width <= suffixBox.x);
    if (tag.endsWith('vuetify')) {
      const menu = await form.locator('.v-select__menu-icon').boundingBox();
      assert.ok(suffixBox.x + suffixBox.width <= menu.x);
    }
    await clear.press('Enter');
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.category === undefined,
      tag,
    );
    await field.press('ArrowDown');
    const second = tag.endsWith('antdv')
      ? form.locator('.ant-select-item-option').getByText('Second', { exact: true })
      : form.getByRole('option').filter({ hasText: 'Second' });
    await second.click();
    assert.deepEqual(await form.evaluate((el) => el.latestData), { category: 'Second' });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testInputAdornments(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        weight: { type: 'number' },
        reference: { type: 'string' },
        secret: { type: 'string', format: 'password' },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        {
          type: 'Control',
          scope: '#/properties/weight',
          options: {
            ...display.input.options,
            startAdornment: ordered.input.options.startAdornment,
          },
        },
        {
          type: 'Control',
          scope: '#/properties/reference',
          options: {
            endAdornment: [
              { kind: 'icon', icon: 'unmapped-decoration', decorative: true },
              { ...fallback.input.options.endAdornment, icon: 'unmapped-information' },
            ],
          },
        },
        { type: 'Control', scope: '#/properties/secret', options: textLike.input.options },
      ],
    },
    data: { ...display.input.data, reference: 'Raw only', secret: 'A secret' },
    translations: { bg: fallback.input.catalog },
  });
  const number = form.locator('input[id$="weight-input"]');
  const reference = form.getByRole('textbox', { name: 'Reference' });
  const viewport = page.viewportSize();
  try {
    await page.setViewportSize({ ...viewport, width: 420 });
    const start = form
      .locator('[data-adornment-group="start"]')
      .getByText(ordered.expected.start[0], { exact: true });
    const end = form
      .locator('[data-adornment-group="end"]')
      .getByText(ordered.expected.end[0], { exact: true });
    const icon = form.getByRole('img', { name: 'Help', exact: true }).first();
    await start.waitFor();
    assert.equal(await number.inputValue(), '2.4');
    assert.equal(await reference.inputValue(), 'Raw only');
    await icon.focus();
    const tooltip = form.getByText('Unpackaged weight', { exact: true });
    await tooltip.waitFor();
    const tooltipBox = await tooltip.boundingBox();
    assert.ok(tooltipBox.x >= 0 && tooltipBox.x + tooltipBox.width <= 420);
    const [first, input, last, help] = await Promise.all(
      [start, number, end, icon].map((part) => part.boundingBox()),
    );
    assert.ok(first.x + first.width <= input.x && input.x + input.width <= last.x);
    assert.ok(last.x + last.width <= help.x);
    await icon.press('Escape');
    await tooltip.waitFor({ state: 'hidden' });

    await form.evaluate((el) => (el.rtl = 'true'));
    await page.waitForFunction((tag) => {
      const root = [...document.querySelectorAll(tag)].at(-1).shadowRoot;
      const start = root.querySelector('[data-adornment-group="start"]');
      const end = root.querySelector('[data-adornment-group="end"]');
      return start.getBoundingClientRect().left > end.getBoundingClientRect().left;
    }, tag);
    await form.evaluate((el) => (el.rtl = 'false'));

    await number.fill(String(display.input.edit.weight));
    await number.press('Tab');
    await page.waitForFunction(
      ({ tag, weight }) =>
        [...document.querySelectorAll(tag)].at(-1)?.latestData?.weight === weight,
      { tag, weight: display.expected.data.weight },
    );
    await number.press('ArrowUp');
    await page.waitForFunction(
      ({ tag, weight }) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.weight > weight,
      { tag, weight: display.expected.data.weight },
    );

    const password = form.locator('.jsonforms-password-field');
    const reveal = password.getByRole('button', { name: 'Show password' });
    const clear = password.getByRole('button', { name: 'Clear value' });
    const [clearBox, revealBox] = await Promise.all([clear.boundingBox(), reveal.boundingBox()]);
    assert.ok(clearBox.x + clearBox.width <= revealBox.x);
    await reveal.press('Enter');
    await password.getByRole('button', { name: 'Hide password' }).waitFor();
    assert.equal(await password.locator('input').inputValue(), 'A secret');
    assert.equal(await form.evaluate((el) => el.latestData.secret), 'A secret');
    await clear.press('Enter');
    assert.equal(await password.locator('input').inputValue(), '');
    await clear.waitFor({ state: 'detached' });
    const remainingReveal = await password
      .getByRole('button', { name: 'Hide password' })
      .boundingBox();
    assert.ok(Math.abs(remainingReveal.x - revealBox.x) <= 1);

    const prior = await form.evaluate((el) => el.latestData);
    await form.evaluate((el, locale) => {
      el.locale = locale;
      el.readonly = true;
    }, fallback.input.locale);
    const localized = form.getByRole('img', {
      name: fallback.expected.accessibleName,
      exact: true,
    });
    await localized.waitFor();
    assert.equal(await reference.evaluate((input) => input.readOnly), true);
    assert.equal(await localized.textContent(), fallback.expected.visibleFallback);
    await localized.focus();
    const localizedTooltip = form.getByText(fallback.expected.tooltip, { exact: true });
    await localizedTooltip.waitFor();
    assert.equal(
      await localized.getAttribute('aria-describedby'),
      await localizedTooltip.getAttribute('id'),
    );
    const light = await localizedTooltip.evaluate((el) => getComputedStyle(el).backgroundColor);
    const isVuetify = tag.endsWith('vuetify');
    await form.evaluate((el, isVuetify) => {
      el.mode = 'dark';
      if (isVuetify) {
        el.vuetifyOptions = {
          theme: {
            defaultTheme: 'charcoal',
            themes: { charcoal: { dark: true, colors: { surface: '#303c43' } } },
          },
        };
      }
    }, isVuetify);
    const tooltipElement = await localizedTooltip.elementHandle();
    try {
      await page.waitForFunction(
        ({ tooltip, light, expected }) => {
          const background = getComputedStyle(tooltip).backgroundColor;
          return expected ? background === expected : background !== light;
        },
        { tooltip: tooltipElement, light, expected: isVuetify ? 'rgb(48, 60, 67)' : undefined },
      );
    } finally {
      await tooltipElement?.dispose();
    }
    assert.deepEqual(await form.evaluate((el) => el.latestData), prior);
  } finally {
    await form.evaluate((el) => el.remove());
    await page.setViewportSize(viewport);
  }
  await testSelectAdornments(page, tag);
  await testAdornmentDiagnostics(page, tag);
}

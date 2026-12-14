import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };

const normalization = behavior.find(({ id }) => id === 'styling-part-normalization');
const placement = behavior.find(({ id }) => id === 'styling-part-placement');
const spanGap = behavior.find(({ id }) => id === 'span-gap');
const visibleChildren = behavior.find(({ id }) => id === 'visible-children');

const label = (text, part, rule) => ({ type: 'Label', text, options: { part }, rule });
const hiddenRule = {
  effect: 'SHOW',
  condition: { scope: '#/properties/show', schema: { const: true } },
};

async function mount(page, tag, uischema, config) {
  await page.evaluate(
    ({ tag, uischema, config }) => {
      const el = document.createElement(tag);
      el.schema = { type: 'object', properties: { show: { type: 'boolean' } } };
      el.uischema = uischema;
      if (config) el.config = config;
      el.layoutDiagnostics = [];
      el.addEventListener('ui-diagnostic', ({ detail }) => {
        el.layoutDiagnostics.push((Array.isArray(detail) ? detail[0] : detail).message);
      });
      el.data = { show: false };
      document.body.append(el);
    },
    { tag, uischema, config },
  );
  return page.locator(tag).last();
}

async function expectSlots(form, parts) {
  const nodes = await form
    .locator('[data-part]')
    .evaluateAll((elements) => elements.map((el) => el.getAttribute('data-part')));
  assert.deepEqual(nodes, parts);
}

async function testNormalization(page, tag) {
  const form = await mount(page, tag, {
    type: 'VerticalLayout',
    options: { part: 'root-no-slot' },
    elements: [
      ...normalization.input.uncheckedParts.map((part, index) =>
        label(`Part sample ${index}`, part),
      ),
      { type: 'Label', i18n: 'ordinary-label', text: 'Ordinary label' },
      {
        type: 'HorizontalLayout',
        options: { breakHorizontal: 'sm', part: 'nested-layout' },
        elements: [
          label('Nested label', 'nested-label'),
          label('Conditional label', 'conditional', hiddenRule),
          { type: 'Control', scope: '#/properties/show', options: { part: 'switch-control' } },
          { type: 'Button', label: 'Use slot', action: 'test', options: { part: 'button-slot' } },
        ],
      },
    ],
  });
  await form.getByText('Part sample 0', { exact: true }).waitFor();
  // The same authored index remains wired to the native column when a slot becomes visible.
  await form.locator('[data-part="switch-control"]').waitFor();
  const normalized = normalization.expected.normalizedParts.filter(Boolean);
  await expectSlots(form, [
    ...normalized,
    'nested-layout',
    'nested-label',
    'switch-control',
    'button-slot',
  ]);
  const nested = form.locator('[data-part="nested-layout"]');
  await nested
    .locator('[data-part="nested-label"]')
    .getByText('Nested label', { exact: true })
    .waitFor();
  await nested
    .locator('[data-part="button-slot"]')
    .getByRole('button', { name: 'Use slot' })
    .waitFor();
  assert.equal(await nested.getByText('Conditional label', { exact: true }).count(), 0);

  await form.evaluate((el) => (el.data = { show: true }));
  await nested
    .locator('[data-part="conditional"]')
    .getByText('Conditional label', { exact: true })
    .waitFor();
  await expectSlots(form, [
    ...normalized,
    'nested-layout',
    'nested-label',
    'conditional',
    'switch-control',
    'button-slot',
  ]);
  await form.evaluate((el) => el.remove());
}

async function testLayoutVariants(page, tag) {
  for (const type of ['HorizontalLayout', 'SplitLayout', 'Group']) {
    const form = await mount(page, tag, {
      type,
      label: 'Wrapper',
      options: { part: 'root-no-slot' },
      elements: [
        label('Leading slot', placement.input.part),
        label('Hidden slot', 'hidden-pane', hiddenRule),
        label('Trailing slot', 'trailing-slot'),
      ],
    });
    await form.getByText('Trailing slot', { exact: true }).waitFor();
    await expectSlots(form, [placement.input.part, 'trailing-slot']);
    if (type === 'Group' && tag.endsWith('vuetify')) {
      await form
        .locator('.v-card-text[data-part="trailing-slot"]')
        .getByText('Trailing slot')
        .waitFor();
    }
    assert.equal(await form.getByText('Hidden slot', { exact: true }).count(), 0);
    if (type === 'SplitLayout') {
      await form.evaluate((el) => (el.data = { show: true }));
      await form.locator('[data-part="hidden-pane"]').getByText('Hidden slot').waitFor();
      await expectSlots(form, [placement.input.part, 'hidden-pane', 'trailing-slot']);
    }
    await form.evaluate((el) => el.remove());
  }
}

async function testPortableRow(page, tag) {
  const { width, gridColumns, gap, span } = spanGap.input;
  const parts = visibleChildren.input.visible.map((_, index) => `item-${index}`);
  const form = await mount(
    page,
    tag,
    {
      type: 'HorizontalLayout',
      elements: visibleChildren.input.visible.map((visible, index) => ({
        ...label(parts[index], parts[index], visible ? undefined : hiddenRule),
        options: {
          part: parts[index],
          layout: index === 0 ? { span } : { weight: index },
        },
      })),
    },
    { jsonformsExtended: { layoutDefaults: { gridColumns, gap, wrap: false } } },
  );
  await form.evaluate(
    (el, size) => Object.assign(el.style, { width: `${size}px`, display: 'block' }),
    width,
  );
  const first = form.locator('[data-part="item-0"]');
  await first.getByText(parts[0]).waitFor();
  const measure = () =>
    form.locator('[data-part]').evaluateAll((elements) =>
      elements.map((el) => {
        const { x, width } = el.getBoundingClientRect();
        return { x, width };
      }),
    );
  await expectSlots(
    form,
    visibleChildren.expected.participatingIndices.map((index) => parts[index]),
  );
  const initial = await measure();
  assert.equal(initial.length - 1, visibleChildren.expected.gapCount);
  assert.equal(initial[0].width, spanGap.expected.width);
  assert.equal(initial[1].x - initial[0].x - initial[0].width, gap);
  assert.equal(initial[1].width, width - initial[0].width - gap);

  const original = await first.elementHandle();
  await form.evaluate((el) => (el.data = { show: true }));
  await form.locator('[data-part="item-1"]').getByText(parts[1]).waitFor();
  await expectSlots(form, parts);
  const shown = await measure();
  assert.equal(shown[0].width, initial[0].width);
  assert.ok(Math.abs(shown[2].width - shown[1].width * 2) < 0.1);
  assert.equal(await first.evaluate((el, before) => el === before, original), true);
  await form.evaluate((el) => el.remove());
}

async function testPortableWrap(page, tag) {
  const form = await mount(
    page,
    tag,
    {
      type: 'HorizontalLayout',
      options: { gridColumns: 8, gap: 0, wrap: true, minItemWidth: 150 },
      elements: [
        { ...label('Full span', 'full'), options: { part: 'full', layout: { span: 12 } } },
        { type: 'Spacer', size: 32, options: { part: 'space', layout: { minWidth: 0 } } },
        { ...label('Minimum width', 'minimum'), options: { part: 'minimum', columns: 4 } },
      ],
    },
    { jsonformsExtended: { layoutDefaults: { gridColumns: 16, gap: 40, wrap: false } } },
  );
  await form.evaluate((el) => Object.assign(el.style, { width: '240px', display: 'block' }));
  await form.getByText('Minimum width').waitFor();
  const full = await form.locator('[data-part="full"]').boundingBox();
  const space = await form.locator('[data-part="space"]').boundingBox();
  const minimum = await form.locator('[data-part="minimum"]').boundingBox();
  assert.equal(full.width, 240);
  assert.equal(space.width, 32);
  assert.equal(space.y, full.y + full.height);
  assert.equal(minimum.y, space.y);
  assert.equal(minimum.x, space.x + space.width);
  assert.equal(minimum.width, 208);
  const diagnostics = await form.evaluate((el) => el.layoutDiagnostics);
  assert.ok(diagnostics.some((message) => message.includes('clamped to gridColumns 8')));
  assert.ok(diagnostics.some((message) => message.includes('options.columns is ignored')));
  await form.evaluate((el) => el.remove());
}

async function testVerticalWeights(page, tag) {
  const weighted = (name, part, weight) => ({
    ...label(name, part),
    options: { part, layout: { weight } },
  });
  const createLayout = (height) => ({
    type: 'VerticalLayout',
    elements: [
      {
        type: 'VerticalLayout',
        options: { part: 'allocation', layout: { width: 240, height } },
        elements: [weighted('One share', 'one', 1), weighted('Three shares', 'three', 3)],
      },
    ],
  });
  const form = await mount(page, tag, createLayout(undefined));
  const one = form.locator('[data-part="one"]');
  const three = form.locator('[data-part="three"]');
  await one.getByText('One share').waitFor();
  const allocation = form.locator('[data-part="allocation"]');
  const naturalOne = await one.boundingBox();
  const naturalThree = await three.boundingBox();
  assert.ok(naturalOne.height > 0);
  assert.equal(naturalOne.height, naturalThree.height);
  assert.equal(naturalThree.y - naturalOne.y - naturalOne.height, 16);
  assert.equal((await allocation.boundingBox()).width, 240);

  for (const height of [240, 320]) {
    await form.evaluate((el, uischema) => (el.uischema = uischema), createLayout(height));
    await page.waitForFunction(
      ([slot, expected]) => slot.getBoundingClientRect().height === expected,
      [await allocation.elementHandle(), height],
    );
    const oneHeight = (await one.boundingBox()).height;
    const threeHeight = (await three.boundingBox()).height;
    const free = height - naturalOne.height - naturalThree.height - 16;
    assert.ok(Math.abs(oneHeight - naturalOne.height - free / 4) < 0.1);
    assert.ok(Math.abs(threeHeight - naturalThree.height - (free * 3) / 4) < 0.1);
  }
  await form.evaluate((el) => el.remove());
}

async function testVerticalSpacing(page, tag) {
  const form = await mount(
    page,
    tag,
    {
      type: 'VerticalLayout',
      options: { gap: 0 },
      elements: [
        {
          ...label('Fixed', 'fixed'),
          options: { part: 'fixed', layout: { height: 48, weight: 2, span: 4 } },
        },
        label('Hidden', 'hidden', hiddenRule),
        { type: 'Spacer', size: '1rem', options: { part: 'spacer' } },
        { type: 'Control', scope: '#/properties/show', options: { part: 'last' } },
      ],
    },
    { jsonformsExtended: { layoutDefaults: { gap: 50 } } },
  );
  await form.locator('[data-part="fixed"]').getByText('Fixed', { exact: true }).waitFor();
  await expectSlots(form, ['fixed', 'spacer', 'last']);
  const fixed = await form.locator('[data-part="fixed"]').boundingBox();
  const spacer = await form.locator('[data-part="spacer"]').boundingBox();
  const last = await form.locator('[data-part="last"]').boundingBox();
  assert.equal(fixed.height, 48);
  assert.equal(spacer.y, fixed.y + fixed.height);
  assert.equal(spacer.height, 16);
  assert.equal(last.y, spacer.y + spacer.height);
  const diagnostics = await form.evaluate((el) => el.layoutDiagnostics);
  assert.ok(
    diagnostics.some((message) => message.includes('span has no effect in a vertical layout')),
  );
  await form.evaluate((el) => el.remove());
}

async function testVuetifyNativeColumn(page, tag) {
  const form = await mount(page, tag, {
    type: 'VerticalLayout',
    options: { vuetify: { 'v-container': { 'data-native-layout': 'true' } } },
    elements: [label('Native column', 'native-column')],
  });
  const native = form.locator('.v-container[data-native-layout="true"]');
  await native.locator('.v-col[data-part="native-column"]').getByText('Native column').waitFor();
  await form.evaluate((el) => el.remove());
}

const pane = (text, part, layout, rule) => ({
  ...label(text, part, rule),
  options: { part, layout },
});

async function testSplitterSizes(page, tag) {
  const form = await mount(page, tag, {
    type: 'HorizontalLayout',
    options: { variant: 'splitter', wrap: true },
    elements: [
      pane('Fixed pane', 'fixed', { width: 160, minWidth: 100 }),
      pane('Weighted pane', 'weighted', { weight: 3, minWidth: 200, maxWidth: 500 }),
      {
        type: 'Spacer',
        size: 64,
        options: { part: 'visible', layout: { span: 8, weight: 99 } },
      },
      pane('Hidden pane', 'hidden', { weight: 1 }, hiddenRule),
    ],
  });
  await form.evaluate((el) => Object.assign(el.style, { width: '800px', display: 'block' }));
  const fixed = form.locator('[data-part="fixed"]');
  const weighted = form.locator('[data-part="weighted"]');
  const divider = form.getByRole('separator').first();
  const panes = () =>
    form
      .locator('[data-part]')
      .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().width));
  await fixed.getByText('Fixed pane').waitFor();
  await expectSlots(form, ['fixed', 'weighted', 'visible']);
  assert.equal(await form.getByRole('separator').count(), 2);
  assert.deepEqual(await panes(), [160, 444, 148]);
  await form.evaluate((el) => {
    el.resizeChanges = [];
    el.addEventListener('change', ({ detail }) => el.resizeChanges.push(detail));
  });
  assert.equal(await divider.getAttribute('aria-orientation'), 'vertical');
  await divider.press('ArrowRight');
  const [afterKey, weightAfterKey, untouched] = await panes();
  assert.ok(afterKey > 160 && weightAfterKey < 444);
  assert.ok(Math.abs(untouched - 148) < 0.1);
  assert.ok(Number(await divider.getAttribute('aria-valuenow')) > 0);

  const handle = await divider.boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x - 100, handle.y + handle.height / 2, { steps: 4 });
  await page.mouse.up();
  (await panes()).forEach((width, index) =>
    assert.ok(Math.abs(width - [104, 500, 148][index]) < 0.1),
  );
  assert.equal(await divider.getAttribute('aria-controls'), await fixed.getAttribute('id'));
  await divider.press('End');
  assert.ok(Math.abs((await panes())[0] - 404) < 0.1);
  await divider.press('Home');
  assert.ok(Math.abs((await panes())[0] - 104) < 0.1);
  assert.deepEqual(await form.evaluate((el) => ({ data: el.data, changes: el.resizeChanges })), {
    data: { show: false },
    changes: [],
  });
  const original = await weighted.elementHandle();
  await form.evaluate((el) => (el.data = { show: true }));
  await form.locator('[data-part="hidden"]').getByText('Hidden pane').waitFor();
  assert.equal(await form.getByRole('separator').count(), 3);
  assert.equal(await weighted.evaluate((el, before) => el === before, original), true);
  assert.ok(Math.abs((await panes())[0] - 104) < 0.1);
  const diagnostics = await form.evaluate((el) => el.layoutDiagnostics);
  assert.ok(diagnostics.some((message) => message.includes('wrap is unsupported')));
  assert.ok(diagnostics.some((message) => message.includes('span has no effect in a splitter')));
  await form.evaluate((el) => el.remove());
}

async function testStaticVerticalSplitter(page, tag) {
  const definition = (height) => ({
    type: 'VerticalLayout',
    options: { variant: 'splitter', height, resizable: false },
    elements: [
      pane('Fixed height', 'fixed', { height: 80 }),
      pane('One share', 'one', { weight: 1 }),
      pane('Three shares', 'three', { weight: 3 }),
    ],
  });
  const form = await mount(page, tag, definition(360));
  const divider = form.getByRole('separator').first();
  await divider.waitFor();
  assert.equal(await divider.getAttribute('aria-orientation'), 'horizontal');
  assert.equal(await divider.getAttribute('tabindex'), null);
  const sizes = () =>
    form
      .locator('[data-part]')
      .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().height));
  const [fixed, one, three] = await sizes();
  assert.equal(fixed, 80);
  const handle = await divider.boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + 60, { steps: 3 });
  await page.mouse.up();
  await divider.dispatchEvent('keydown', { key: 'ArrowDown' });
  assert.deepEqual(await sizes(), [fixed, one, three]);
  await form.evaluate((el, uischema) => (el.uischema = uischema), definition(440));
  await page.waitForFunction(
    ([node, before]) => Math.abs(node.getBoundingClientRect().height - before - 60) < 0.1,
    [await form.locator('[data-part="three"]').elementHandle(), three],
  );
  const [nextFixed, nextOne] = await sizes();
  assert.equal(nextFixed, 80);
  assert.ok(Math.abs(nextOne - one - 20) < 0.1);
  await form.evaluate((el) => el.remove());
}

async function testGroupSizingDiagnostics(page, tag) {
  const form = await mount(page, tag, {
    type: 'Group',
    label: 'Sizing hints',
    elements: [
      { ...label('Visible child', 'visible'), options: { layout: { span: 4 } } },
      {
        ...label('Conditional child', 'conditional', hiddenRule),
        options: { layout: { span: 2 } },
      },
    ],
  });
  const messages = () => form.evaluate((el) => el.layoutDiagnostics);
  const first = 'Layout child 1: span has no effect in a vertical layout.';
  const second = 'Layout child 2: span has no effect in a vertical layout.';
  try {
    await form.getByText('Visible child', { exact: true }).waitFor();
    assert.deepEqual(
      (await messages()).filter((message) => message.includes('span')),
      [first],
    );
    await form.evaluate((el) => (el.data = { show: true }));
    await form.getByText('Conditional child', { exact: true }).waitFor();
    assert.deepEqual(
      (await messages()).filter((message) => message.includes('span')),
      [first, second],
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testLayoutParts(page, tag) {
  await testNormalization(page, tag);
  await testLayoutVariants(page, tag);
  await testGroupSizingDiagnostics(page, tag);
  await testPortableRow(page, tag);
  await testPortableWrap(page, tag);
  await testVerticalWeights(page, tag);
  await testVerticalSpacing(page, tag);
  if (tag.endsWith('-vuetify')) await testVuetifyNativeColumn(page, tag);
  await testSplitterSizes(page, tag);
  await testStaticVerticalSplitter(page, tag);
  const form = await mount(page, tag, {
    type: 'Categorization',
    elements: [
      {
        type: 'Category',
        label: 'Category',
        options: { part: 'category-no-slot' },
        elements: [label('Direct content', placement.input.part)],
      },
    ],
  });
  await form.getByText('Direct content', { exact: true }).waitFor();
  await expectSlots(form, [placement.input.part]);
  await form.evaluate((el) => el.remove());
}

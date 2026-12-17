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

async function testSpacerDimensions(page, tag) {
  const spacer = (part, size, layout, rule) => ({
    type: 'Spacer',
    size,
    options: { part, layout },
    rule,
  });
  const form = await mount(
    page,
    tag,
    {
      type: 'HorizontalLayout',
      options: { gap: '-8px' },
      elements: [
        spacer('default', undefined),
        spacer('invalid', '-12px'),
        spacer('zero', 0),
        spacer('hidden', 64, undefined, hiddenRule),
        spacer('push', 0, { weight: 2 }),
        {
          ...label('Remaining space', 'last'),
          options: { part: 'last', layout: { width: '12p' } },
        },
      ],
    },
    { jsonformsExtended: { layoutDefaults: { gap: '12px' } } },
  );
  try {
    await form.getByText('Remaining space').waitFor();
    await expectSlots(form, ['default', 'invalid', 'zero', 'push', 'last']);
    const items = await form.locator('[data-part]').evaluateAll((elements) =>
      elements.map((element) => {
        const { left, right, width } = element.getBoundingClientRect();
        return { left, right, width };
      }),
    );
    assert.deepEqual(
      items.slice(0, 3).map(({ width }) => width),
      [32, 32, 0],
    );
    assert.deepEqual(
      items.slice(1).map(({ left }, index) => left - items[index].right),
      [12, 12, 12, 12],
    );
    assert.ok(Math.abs(items[3].width - 2 * items[4].width) < 0.1);
    assert.equal(await form.locator('.jsonforms-spacer[aria-hidden="true"]').count(), 4);
    const diagnostics = await form.evaluate((element) => element.layoutDiagnostics);
    assert.ok(diagnostics.some((message) => message.includes('options.gap is invalid')));
    assert.ok(
      diagnostics.some((message) => message.includes('width must be a non-negative dimension')),
    );
    assert.ok(diagnostics.some((message) => message.includes('Spacer size')));
  } finally {
    await form.evaluate((element) => element.remove());
  }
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

  await dragDivider(divider, (handle) =>
    page.mouse.move(handle.x - 100, handle.y + handle.height / 2, { steps: 4 }),
  );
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

async function testWeightedSplitterVisibility(page, tag) {
  const form = await mount(page, tag, {
    type: 'HorizontalLayout',
    options: { variant: 'splitter', gap: 0 },
    elements: [
      pane('Small pane', 'small', { weight: 1 }),
      pane('Conditional pane', 'conditional', { weight: 10 }, hiddenRule),
      pane('Large pane', 'large', { weight: 9 }),
    ],
  });
  await form.evaluate((el) => Object.assign(el.style, { width: '640px', display: 'block' }));
  const small = form.locator('[data-part="small"]');
  const conditional = form.locator('[data-part="conditional"]');
  const widths = () =>
    form
      .locator('[data-split-pane]')
      .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().width));
  const assertShares = async (shares) => {
    const sizes = await widths();
    const total = sizes.reduce((sum, width) => sum + width, 0);
    assert.equal(sizes.length, shares.length);
    shares.forEach((share, index) => {
      assert.ok(Math.abs(sizes[index] - total * share) < 1, `Unexpected pane widths: ${sizes}`);
    });
  };
  try {
    await small.waitFor();
    if (tag.endsWith('-shadcn')) {
      await form.locator('[data-slot="resizable-panel-group"]').waitFor();
    }
    await assertShares([0.1, 0.9]);
    const original = await small.elementHandle();
    try {
      await form.evaluate((el) => (el.data = { show: true }));
      await conditional.waitFor();
      await assertShares([0.05, 0.5, 0.45]);
      await form.evaluate((el) => (el.data = { show: false }));
      await conditional.waitFor({ state: 'hidden' });
      await assertShares([0.1, 0.9]);
      assert.equal(await small.evaluate((el, before) => el === before, original), true);
    } finally {
      await original.dispose();
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testSplitterRtl(page, tag) {
  const form = await mount(page, tag, {
    type: 'HorizontalLayout',
    options: { variant: 'splitter', gap: 0 },
    elements: [
      pane('Inline start', 'start', { weight: 1 }),
      pane('Middle pane', 'middle', { weight: 1 }),
      pane('Inline end', 'end', { weight: 1 }),
    ],
  });
  await form.evaluate((el) => {
    Object.assign(el.style, { width: '640px', display: 'block' });
    el.setAttribute('rtl', 'true');
  });
  const start = form.locator('[data-part="start"]');
  const divider = form.getByRole('separator').first();
  const widths = () =>
    form
      .locator('[data-split-pane]')
      .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().width));
  try {
    await divider.waitFor();
    assert.equal(await divider.evaluate((el) => getComputedStyle(el).direction), 'rtl');
    assert.ok((await start.boundingBox()).x > (await divider.boundingBox()).x);
    const [initial, middle, end] = await widths();
    await divider.press('ArrowRight');
    assert.ok((await widths())[0] < initial);
    await divider.press('ArrowLeft');
    assert.ok(Math.abs((await widths())[0] - initial) < 1);

    await dragDivider(divider, async (handle) => {
      await page.mouse.move(handle.x - 20, handle.y + handle.height / 2, { steps: 4 });
    });
    assert.ok((await widths())[0] > initial);

    await divider.press('Home');
    const home = await widths();
    assert.ok(home[0] < 1, `Home pane widths: ${home}`);
    assert.ok(Math.abs(home[2] - end) < 1);
    await divider.press('End');
    const maximum = await widths();
    assert.ok(Math.abs(maximum[0] - initial - middle) < 1, `End pane widths: ${maximum}`);
    assert.ok(Math.abs(maximum[2] - end) < 1);
    assert.deepEqual(await form.evaluate((el) => el.data), { show: false });
  } finally {
    await form.evaluate((el) => el.remove());
  }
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
  await dragDivider(divider, (handle) =>
    page.mouse.move(handle.x + handle.width / 2, handle.y + 60, { steps: 3 }),
  );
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

async function testVerticalSplitterContentBasis(page, tag) {
  const definition = (height) => ({
    type: 'VerticalLayout',
    options: { variant: 'splitter', height, resizable: false },
    elements: [
      pane('Natural height', 'natural'),
      pane('One share', 'one', { weight: 1 }),
      pane('Three shares', 'three', { weight: 3 }),
    ],
  });
  const form = await mount(page, tag, definition(320));
  const heightOf = async (part) =>
    (await form.locator(`[data-part="${part}"]`).boundingBox()).height;
  try {
    await form.getByText('Natural height', { exact: true }).waitFor();
    const natural = await heightOf('natural');
    const one = await heightOf('one');
    const three = await heightOf('three');
    await form.evaluate((el, uischema) => (el.uischema = uischema), definition(400));
    const splitter = form.locator('[data-split-layout="column"]');
    await splitter.and(form.locator('[style*="height: 400px"]')).waitFor();
    assert.ok(Math.abs((await heightOf('natural')) - natural) < 0.1);
    assert.ok(Math.abs((await heightOf('one')) - one - 20) < 0.1);
    assert.ok(Math.abs((await heightOf('three')) - three - 60) < 0.1);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testSplitterHostUpdates(page, tag) {
  const definition = {
    type: 'HorizontalLayout',
    options: { variant: 'splitter', gap: 0 },
    elements: [
      { type: 'Spacer', size: 96, options: { part: 'spacer' } },
      pane('Original pane', 'remaining', { weight: 1 }),
    ],
  };
  const form = await mount(page, tag, definition);
  await form.evaluate((element) =>
    Object.assign(element.style, { width: '480px', display: 'block' }),
  );
  const divider = form.getByRole('separator');
  const spacer = form.locator('[data-part="spacer"]');
  const width = async () => (await spacer.boundingBox()).width;
  const replace = (uischema) =>
    form.evaluate((element, next) => (element.uischema = next), uischema);
  try {
    await divider.waitFor();
    assert.equal(await width(), 96);
    await divider.press('ArrowRight');
    const resized = await width();
    assert.ok(resized > 96);
    await replace(definition);
    assert.equal(await width(), resized);

    await dragDivider(divider, async (handle) => {
      await replace({
        ...definition,
        elements: [{ ...definition.elements[0], size: 144 }, definition.elements[1]],
      });
      assert.equal(await width(), 144);
      await page.mouse.move(handle.x + 40, handle.y + handle.height / 2);
      assert.equal(await width(), 144);
    });

    await divider.press('ArrowRight');
    const adjusted = await width();
    assert.ok(adjusted > 144);
    const resizedSpacer = { ...definition.elements[0], size: 144 };
    await replace({
      ...definition,
      elements: [resizedSpacer, pane('Renamed pane', 'remaining', { weight: 1 })],
    });
    await form.getByText('Renamed pane').waitFor();
    assert.equal(await width(), adjusted);

    await replace({
      ...definition,
      elements: [resizedSpacer, pane('Replacement pane', 'replacement', { weight: 1 })],
    });
    await form.getByText('Replacement pane').waitFor();
    assert.equal(await width(), 144);
    assert.deepEqual(await form.evaluate((element) => element.data), { show: false });
  } finally {
    await form.evaluate((element) => element.remove());
  }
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

async function testAntdvLegacyColumns(page, tag) {
  const form = await mount(page, tag, {
    type: 'HorizontalLayout',
    options: { cols: [30, 8], antdv: { 'Col[1]': { span: 4 } } },
    elements: [label('Clamped span', 'legacy'), label('Native span', 'native')],
  });
  try {
    await form.locator('.ant-col-24[data-part="legacy"]').getByText('Clamped span').waitFor();
    await form.locator('.ant-col-4[data-part="native"]').getByText('Native span').waitFor();
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testVuetifyBareGroup(page, tag) {
  const form = await mount(page, tag, {
    type: 'Group',
    label: 'Native group',
    options: { bare: true, alignLeft: true },
    elements: [label('Group body', 'group-body')],
  });
  try {
    const card = form.locator('.v-card--flat').filter({ hasText: 'Native group' });
    const body = card.locator('[data-part="group-body"]');
    await body.waitFor();
    assert.equal(await card.evaluate((element) => getComputedStyle(element).boxShadow), 'none');
    assert.equal(await card.evaluate((element) => getComputedStyle(element).borderTopWidth), '0px');
    assert.deepEqual(
      await body.evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.paddingLeft, style.paddingRight];
      }),
      ['0px', '0px'],
    );
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testShadcnStyleMap(page, tag) {
  const form = await mount(page, tag, {
    type: 'VerticalLayout',
    elements: [
      { type: 'Label', text: 'Default label' },
      { type: 'Label', text: 'Host label', options: { styles: { label: { root: 'host-label' } } } },
      {
        type: 'HorizontalLayout',
        options: { breakHorizontal: true },
        elements: [
          {
            type: 'Group',
            label: 'Bare group',
            options: { bare: true },
            elements: [{ type: 'Label', text: 'Grouped label' }],
          },
          { type: 'Label', text: 'Second row' },
        ],
      },
    ],
  });
  try {
    const defaultLabel = form.getByText('Default label', { exact: true });
    assert.deepEqual(
      await defaultLabel.evaluate((node) => [
        node.classList.contains('jsonforms-shadcn-label'),
        node.parentElement.classList.contains('jsonforms-shadcn-vertical-layout-item'),
        node
          .closest('[data-slot="field-group"]')
          .classList.contains('jsonforms-shadcn-vertical-layout'),
        getComputedStyle(node).fontWeight,
      ]),
      [true, true, true, '650'],
    );
    const hostLabel = form.getByText('Host label', { exact: true });
    assert.deepEqual(
      await hostLabel.evaluate((node) => [
        node.classList.contains('host-label'),
        node.classList.contains('jsonforms-shadcn-label'),
      ]),
      [true, false],
    );

    const grouped = form.getByText('Grouped label', { exact: true });
    const second = form.getByText('Second row', { exact: true });
    assert.equal(
      await second.evaluate(
        (node) =>
          node.parentElement.classList.contains('jsonforms-shadcn-horizontal-layout-item') &&
          node.parentElement.parentElement.classList.contains('jsonforms-shadcn-horizontal-layout'),
      ),
      true,
    );
    assert.ok(
      (await second.boundingBox()).y > (await grouped.boundingBox()).y,
      'Break horizontal lays the controls out on separate rows',
    );
    assert.deepEqual(
      await grouped.evaluate((node) => {
        const group = node.closest('fieldset');
        const style = getComputedStyle(group);
        return [
          node.parentElement.classList.contains('jsonforms-shadcn-group-item'),
          group.classList.contains('jsonforms-shadcn-group-bare'),
          group.querySelector('legend').classList.contains('jsonforms-shadcn-group-label'),
          style.borderTopWidth,
          style.paddingInlineStart,
          style.backgroundColor,
        ];
      }),
      [true, true, true, '0px', '0px', 'rgba(0, 0, 0, 0)'],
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
  await testSpacerDimensions(page, tag);
  await testVerticalWeights(page, tag);
  await testVerticalSpacing(page, tag);
  if (tag.endsWith('-antdv')) await testAntdvLegacyColumns(page, tag);
  if (tag.endsWith('-shadcn')) await testShadcnStyleMap(page, tag);
  if (tag.endsWith('-vuetify')) {
    await testVuetifyNativeColumn(page, tag);
    await testVuetifyBareGroup(page, tag);
  }
  await testSplitterSizes(page, tag);
  await testWeightedSplitterVisibility(page, tag);
  await testSplitterRtl(page, tag);
  await testSplitterHostUpdates(page, tag);
  await testStaticVerticalSplitter(page, tag);
  await testVerticalSplitterContentBasis(page, tag);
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

async function dragDivider(divider, move) {
  const mouse = divider.page().mouse;
  const handle = await divider.boundingBox();
  await mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await mouse.down();
  try {
    await move(handle);
  } finally {
    await mouse.up();
  }
}

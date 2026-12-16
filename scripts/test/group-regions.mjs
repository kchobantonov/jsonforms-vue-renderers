import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import config from '@chobantonov/jsonforms-extended-spec/examples/group-layout/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/group-layout/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/group-layout/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/group-layout/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/group-layout/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const conditional = behavior.find(({ id }) => id === 'conditional-layout-regions').input;
const visibility = behavior.find(({ id }) => id === 'group-child-slot-visibility').input;
const indicators = behavior.find(({ id }) => id === 'group-child-slot-all-region-indicators').input;
const heading = behavior.find(({ id }) => id === 'group-header-accessible-name');
const placement = behavior.find(({ id }) => id === 'group-child-slot-placement');
const fallback = behavior.find(({ id }) => id === 'group-child-slot-fallback');
const cardLayout = uischema.elements[0].elements.find(({ name }) => name === 'card-regions')
  .elements[0];
const removeForm = (form) => form.evaluate((el) => el.remove());
const changeData = (form, data) => form.evaluate((el, value) => (el.data = value), data);
const area = (form, name) => form.locator(`[data-group-region="${name}"]`);
const field = (parent, name) => parent.getByRole('textbox', { name });

async function checkAccessibleHeader(page, tag) {
  const { catalog, locale, uischema } = heading.input;
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object' },
    data: {},
    uischema,
    locale,
    translations: { [locale]: catalog },
  });
  try {
    const group = form.getByRole('region', {
      name: heading.expected.groupAccessibleName,
      exact: true,
    });
    await group.getByRole('button', { name: 'Help', exact: true }).waitFor();
    await group.getByText(heading.expected.groupAccessibleName, { exact: true }).waitFor();
    assert.equal(
      (await group.getByText(uischema.label, { exact: true }).count()) > 0,
      heading.expected.groupLabelRepeatedVisually,
    );
  } finally {
    await removeForm(form);
  }
}

async function checkAuthoredSlotPlacement(page, tag) {
  const { uischema, registeredTemplateName } = placement.input;
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object' },
    data: {},
    uischema,
    uischemas: [
      { uischema: { type: 'Label', name: registeredTemplateName, text: 'Registered title' } },
    ],
  });
  try {
    const group = form.getByRole('region', {
      name: placement.expected.groupAccessibleName,
      exact: true,
    });
    await area(group, 'header').getByText('Registered title', { exact: true }).waitFor();
    const regions = await group.evaluate((el) =>
      [...el.querySelectorAll('[data-group-region]')]
        .filter((child) => child.closest('.jsonforms-group-regions') === el)
        .map((child) => child.dataset.groupRegion),
    );
    assert.deepEqual(regions, placement.expected.visualRegionOrder);
    const body = area(group, 'body').first();
    const children = body.locator(':scope > div');
    assert.equal(await children.count(), placement.expected.bodyAuthoredIndices.length);
    for (const [position, index] of placement.expected.bodyAuthoredIndices.entries()) {
      const authored = uischema.elements[index];
      for (const text of authored.elements?.map((element) => element.text) ?? [authored.text]) {
        await children.nth(position).getByText(text, { exact: true }).waitFor();
      }
    }
    await body.getByText('Nested title', { exact: true }).waitFor();
    assert.equal(
      await group.getByRole('region', { name: 'Registered title', exact: true }).count(),
      0,
    );
    assert.equal(
      await area(group, 'header').first().getByText('Nested title', { exact: true }).count(),
      0,
    );
  } finally {
    await removeForm(form);
  }
}

async function checkFallbackSlots(page, tag) {
  for (const [index, uischema] of fallback.input.cases.entries()) {
    const expected = fallback.expected.cases[index];
    const form = await mountTemplateForm(page, tag, {
      schema: { type: 'object', properties: { show: { type: 'boolean' } } },
      data: { show: true },
      uischema: {
        ...uischema,
        label: 'Fallback group',
        options: { collapsible: true },
        elements: uischema.elements.map((element, i) =>
          i === expected.headerAuthoredIndex
            ? {
                ...element,
                rule: {
                  effect: 'SHOW',
                  condition: { scope: '#/properties/show', schema: { const: true } },
                },
              }
            : element,
        ),
      },
    });
    try {
      const body = expected.bodyAuthoredIndices.map((i) =>
        form.getByText(uischema.elements[i].text, { exact: true }),
      );
      await body[0].waitFor();
      if (expected.headerAuthoredIndex !== undefined) {
        const first = uischema.elements[expected.headerAuthoredIndex].text;
        await area(form, 'header').getByText(first, { exact: true }).waitFor();
        await changeData(form, { show: false });
        await area(form, 'header').getByText(first, { exact: true }).waitFor({ state: 'hidden' });
        assert.equal(
          await area(form, 'header').getByText(uischema.elements[1].text, { exact: true }).count(),
          0,
        );
      }
      const toggle = form.locator('[aria-expanded]').first();
      await toggle.click();
      for (const label of body) {
        await label.waitFor({ state: 'hidden' });
        assert.equal(await label.count(), 1);
      }
      await toggle.click();
      for (const label of body) await label.waitFor();
      assert.equal(
        await body[0].evaluate(
          (first, second) =>
            (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
          await body[1].elementHandle(),
        ),
        fallback.expected.bodyOrderPreserved,
      );
    } finally {
      await removeForm(form);
    }
  }
}

async function checkConditionalRegions(page, tag) {
  const form = await mountTemplateForm(page, tag, conditional);
  const group = form.getByRole('region', { name: 'Customer', exact: true });
  const header = area(group, 'header');
  const footer = area(group, 'footer');
  await header.getByText('Customer', { exact: true }).waitFor();
  assert.equal(await area(group, 'cover').count(), 0);
  assert.equal(await field(header, /^nickname/i).inputValue(), 'M');
  assert.equal(await field(footer, /^nickname/i).inputValue(), 'M');
  assert.equal(await field(group, /^vat/i).count(), 0);
  await changeData(form, { ...conditional.data, kind: 'business' });
  await field(area(group, 'cover'), /^vat/i).waitFor();
  assert.equal(await field(header, /^vat/i).inputValue(), 'retained');
  assert.equal(await field(footer, /^vat/i).inputValue(), 'retained');
  assert.equal(await field(group, /^nickname/i).count(), 0);
  assert.equal(await form.evaluate((el) => el.latestData.nickname), 'M');
  await removeForm(form);
}

async function checkRegionContinuity(page, tag, region, collapsible) {
  const form = await mountTemplateForm(page, tag, {
    ...conditional,
    data: { ...conditional.data, kind: 'business', name: 'Focus' },
    uischema: {
      type: 'Group',
      label: 'Account',
      options: { conditionalFields: true, collapsible },
      elements: [
        { type: 'Control', scope: '#/properties/vat', slot: region },
        { type: 'Control', scope: '#/properties/name' },
        { type: 'Label', text: 'Duplicate in body', slot: region },
      ],
    },
  });
  const group = form.getByRole('region', { name: 'Account' });
  const name = field(area(group, 'body'), /^name/i);
  await field(area(group, region), /^vat/i).waitFor();
  await name.focus();
  await name.evaluate((input) => {
    input.dataset.retained = 'true';
    input.setSelectionRange(1, 3);
  });
  await changeData(form, { ...conditional.data, name: 'Focus' });
  await field(group, /^vat/i).waitFor({ state: 'hidden' });
  assert.equal(await area(group, 'body').getByText('Duplicate in body').count(), 1);
  assert.equal(await area(group, region).getByText('Duplicate in body').count(), 0);
  assert.deepEqual(
    await name.evaluate((input) => [
      input.dataset.retained,
      input.getRootNode().activeElement === input,
      input.selectionStart,
      input.selectionEnd,
    ]),
    ['true', true, 1, 3],
  );
  await changeData(form, { ...conditional.data, kind: 'business', name: 'Focus' });
  assert.equal(await field(area(group, region), /^vat/i).inputValue(), 'retained');
  assert.equal(await name.getAttribute('data-retained'), 'true');
  await removeForm(form);
}

async function checkPublishedCard(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    data,
    config,
    translations,
    uischema: cardLayout,
  });
  const group = form.locator('.jsonforms-group-regions');
  const disclosure = group.getByRole('button', { name: 'Hospitality partner', exact: true });
  const image = area(group, 'cover').getByRole('img', {
    name: 'Sunlit courtyard at a boutique hotel',
  });
  const footer = area(group, 'footer');
  await image.waitFor();
  assert.equal(await group.getAttribute('aria-label'), 'Hospitality partner');
  assert.equal(await disclosure.getAttribute('aria-expanded'), 'false');
  assert.equal(await footer.isVisible(), false);
  await disclosure.click();
  await footer.waitFor();
  const action = footer.getByRole('button', { name: 'Български', exact: true });
  await form.evaluate((el) => {
    el.addEventListener('handle-action', ({ detail }) => {
      el.footerAction = Array.isArray(detail) ? detail[0] : detail;
      el.locale = 'bg';
    });
  });
  await action.click();
  const localized = form.getByRole('button', {
    name: translations.bg['regions.header.title.text'],
    exact: true,
  });
  await localized.waitFor();
  assert.equal(
    await group.getAttribute('aria-label'),
    translations.bg['regions.header.title.text'],
  );
  assert.equal(await localized.getAttribute('aria-expanded'), 'true');
  assert.deepEqual(await form.evaluate((el) => el.footerAction.context.data), data);
  await localized.click();
  await footer.waitFor({ state: 'hidden' });
  await image.waitFor();
  await removeForm(form);
}

async function checkHeaderVisibility(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { showHeader: { type: 'boolean' }, notes: { type: 'string' } },
    },
    uischema: visibility.uischema,
    data: { showHeader: true, notes: 'Original' },
  });
  const group = form.locator('.jsonforms-group-regions');
  const notes = field(area(group, 'body'), /^notes/i);
  await form.getByRole('region', { name: 'Custom heading' }).waitFor();
  await notes.focus();
  await notes.evaluate((element) => element.setSelectionRange(1, 4));
  await changeData(form, { showHeader: false, notes: 'Original' });
  await form.getByRole('region', { name: 'Fallback' }).waitFor();
  assert.equal(await group.getByText('Custom heading').count(), 0);
  assert.deepEqual(
    await notes.evaluate((input) => [
      input.getRootNode().activeElement === input,
      input.selectionStart,
      input.selectionEnd,
    ]),
    [true, 1, 4],
  );
  await changeData(form, { showHeader: true, notes: 'Original' });
  await group.getByRole('button', { name: 'Custom heading' }).click();
  await notes.waitFor({ state: 'hidden' });
  await area(group, 'header').getByText('Custom heading').waitFor();
  await removeForm(form);
}

async function checkRegionIndicators(page, tag) {
  const { schema, uischema } = indicators;
  const children = uischema.elements;
  const cover = cardLayout.elements[0].elements[0];
  const form = await mountTemplateForm(page, tag, {
    schema,
    data: indicators.data,
    uischema: {
      ...uischema,
      label: 'Indicator test',
      options: { ...uischema.options, collapsible: true, collapsed: true },
      elements: [
        { ...children[0], slot: 'footer' },
        ...children
          .slice(1)
          .map((child) => (child.type === 'ImageView' ? { ...child, src: cover.src } : child)),
      ],
    },
    config,
  });
  const header = area(form, 'header');
  await header.locator('[data-group-indicator]').waitFor();
  await header.locator('[data-validation-kind="section"]').waitFor();
  assert.equal(await area(form, 'footer').isVisible(), false);
  const toggle = header.getByRole('button', { name: 'Indicator test' });
  await toggle.click();
  await area(form, 'footer')
    .getByText(/too short|at least 2|fewer than 2|shorter than 2/i)
    .waitFor();
  assert.equal(await form.evaluate((el) => el.latestErrors[0]?.instancePath), '/regionOnly');
  await changeData(form, { regionOnly: 'valid', decoration: 'Presentation only' });
  await header.locator('[data-validation-kind="section"]').waitFor({ state: 'hidden' });
  assert.equal(await header.locator('[data-group-indicator]').count(), 1);
  await changeData(form, { decoration: 'Presentation only' });
  await header.locator('[data-group-indicator]').waitFor({ state: 'hidden' });
  await removeForm(form);
}

export async function testGroupCollectionIndicators(page, tag) {
  const schema = {
    type: 'object',
    properties: {
      contacts: {
        type: 'array',
        items: { type: 'object', properties: { active: { type: 'boolean' } } },
      },
      unrelated: { type: 'string' },
    },
  };
  const form = await mountTemplateForm(page, tag, {
    schema,
    data: { contacts: [{ active: 'invalid' }], unrelated: 'Present' },
    uischema: {
      type: 'Group',
      label: 'Contacts section',
      options: {
        collapsible: true,
        collapsed: true,
        showDataIndicator: true,
        showValidationIndicator: true,
        showValidationIndicatorCount: true,
      },
      elements: [{ type: 'ListWithDetail', scope: '#/properties/contacts' }],
    },
  });
  const disclosure = form
    .getByRole('button', { name: 'Contacts section', exact: true })
    .and(form.locator('[aria-expanded]'));
  const present = form.getByRole('img', { name: 'Section contains data', exact: true });
  const validation = form.getByRole('img', { name: '1 error in this section', exact: true });
  try {
    await validation.waitFor();
    await present.waitFor({ timeout: 5000 });
    await disclosure.waitFor({ timeout: 5000 });
    assert.equal(await disclosure.getAttribute('aria-expanded'), 'false');
    if (tag.endsWith('antdv')) {
      const controls = await disclosure.getAttribute('aria-controls');
      assert.ok(controls);
      const panel = form.locator(`[id="${controls}"]`);
      await panel.waitFor({ state: 'attached' });
      assert.equal(await panel.isVisible(), false);
    }
    await form.evaluate((el) => {
      el.uischema = { ...el.uischema, label: 'Contact records' };
    });
    const renamed = form.getByRole('button', { name: 'Contact records', exact: true });
    await renamed.waitFor({ timeout: 5000 });
    assert.equal(await renamed.getAttribute('aria-expanded'), 'false');
    assert.equal(await present.count(), 1);
    assert.equal(await validation.count(), 1);
    await changeData(form, { contacts: [{ active: false }], unrelated: 'Present' });
    await validation.waitFor({ state: 'hidden' });
    assert.equal(await present.count(), 1);
    await changeData(form, { contacts: [], unrelated: 'Present' });
    await present.waitFor({ state: 'hidden' });
    assert.equal(await renamed.getAttribute('aria-expanded'), 'false');
  } finally {
    await removeForm(form);
  }
}

async function checkGroupCollapseDefaults(page, tag, withRegion) {
  const authored = {
    type: 'Group',
    label: 'Account',
    options: { collapsible: true, showDataIndicator: true },
    elements: [
      { type: 'Control', scope: '#/properties/notes', options: { part: 'notes-slot' } },
      ...(withRegion ? [{ type: 'Label', slot: 'header', text: 'Account' }] : []),
    ],
  };
  const input = { notes: 'Preserved', other: false };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { notes: { type: 'string' }, other: { type: 'boolean' } },
    },
    uischema: authored,
    config: { jsonformsExtended: { collapsed: true } },
    data: input,
  });
  const notes = field(form, 'Notes');
  const disclosure = form.locator('[aria-expanded]').first();
  const setUI = (options) =>
    form.evaluate(
      (el, options) => {
        el.uischema = { ...el.uischema, options };
      },
      { collapsible: true, ...options },
    );
  const setConfig = (global, group) =>
    form.evaluate(
      (el, jsonformsExtended) => {
        el.config = { jsonformsExtended };
      },
      { collapsed: global, group: { collapsed: group } },
    );
  async function expectState(expanded) {
    await disclosure.and(form.locator(`[aria-expanded="${expanded}"]`)).waitFor();
    await notes.waitFor({ state: expanded ? 'visible' : 'hidden' });
    if (expanded) {
      assert.equal(
        await notes.evaluate((input) =>
          input.parentElement.closest('[data-part]')?.getAttribute('data-part'),
        ),
        'notes-slot',
      );
      assert.equal(await notes.getAttribute('data-part'), null);
    }
  }

  try {
    await expectState(false);
    if (tag.endsWith('-vuetify') && !withRegion) {
      assert.equal(await form.locator('[aria-expanded]').count(), 1);
      await form.getByRole('button', { name: 'Account', exact: true }).waitFor();
      await form.locator('[data-group-indicator]').waitFor();
    }
    await disclosure.press('Space');
    await expectState(true);
    await changeData(form, { ...input, other: true });
    await setUI({}); // A replacement with the same effective value retains manual expansion.
    await expectState(true);

    await disclosure.click();
    await expectState(false);
    await setConfig(true, false);
    await expectState(true);
    await disclosure.click();
    await expectState(false);
    await setConfig(false, false);
    await expectState(false);
    await setConfig(false, true);
    await expectState(false);
    await setUI({ collapsed: false });
    await expectState(true);

    await setUI({ collapsed: null });
    await expectState(false);
    assert.deepEqual(await form.evaluate((el) => el.diagnostics), ['section.invalidCollapsed']);
    await disclosure.click();
    await expectState(true);
    await setUI({ collapsed: 'true' });
    await expectState(true);
    assert.deepEqual(await form.evaluate((el) => el.diagnostics), ['section.invalidCollapsed']);
    assert.deepEqual(await form.evaluate((el) => el.latestData), { ...input, other: true });
    assert.equal(await notes.inputValue(), 'Preserved');
    assert.equal(await form.evaluate((el) => el.uischema.options.collapsed), 'true');

    await setUI({ collapsible: false, collapsed: true });
    await disclosure.waitFor({ state: 'hidden' });
    await notes.waitFor();
  } finally {
    await removeForm(form);
  }
}

export async function testGroupRegions(page, tag) {
  await checkAccessibleHeader(page, tag);
  await checkAuthoredSlotPlacement(page, tag);
  await checkFallbackSlots(page, tag);
  await checkConditionalRegions(page, tag);
  for (const region of ['cover', 'header', 'footer']) {
    await checkRegionContinuity(page, tag, region, false);
    await checkRegionContinuity(page, tag, region, true);
  }
  await checkHeaderVisibility(page, tag);
  await checkRegionIndicators(page, tag);
  await testGroupCollectionIndicators(page, tag);
  await checkPublishedCard(page, tag);
  await checkGroupCollapseDefaults(page, tag, false);
  await checkGroupCollapseDefaults(page, tag, true);
}

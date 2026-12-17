import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const accordionClose = behavior.find(({ id }) => id === 'accordion-close');
const schema = {
  type: 'object',
  properties: { business: { type: 'boolean' }, note: { type: 'string' } },
};
const details = {
  type: 'Category',
  name: accordionClose.input.openCategory,
  label: 'Details',
  elements: [{ type: 'Control', scope: '#/properties/note', label: 'Saved note' }],
  rule: {
    effect: 'SHOW',
    condition: { scope: '#/properties/business', schema: { const: true } },
  },
};
const overview = {
  type: 'Category',
  name: 'overview',
  label: 'Overview',
  elements: [],
};

async function expanded(header, value) {
  const element = await header.elementHandle();
  try {
    await header
      .page()
      .waitForFunction(
        ([header, value]) => header.getAttribute('aria-expanded') === String(value),
        [element, value],
      );
  } finally {
    await element.dispose();
  }
}

async function testCategorizationAccordion(page, tag) {
  const uischema = {
    type: 'Categorization',
    options: { variant: 'accordion', initial: accordionClose.input.openCategory },
    elements: [overview, details],
  };
  const config = (collapsed) => ({ jsonformsExtended: { accordion: { collapsed } } });
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema,
    data: { business: true, note: 'Preserved' },
    config: config(true),
  });
  const header = (name) => form.getByRole('button', { name, exact: true });
  const detailsHeader = header('Details');
  const overviewHeader = header('Overview');
  const note = form.getByRole('textbox', { name: 'Saved note' });
  const setConfig = (collapsed) =>
    form.evaluate((el, config) => {
      el.config = config;
    }, config(collapsed));

  try {
    assert.equal(accordionClose.input.action, 'activate-details');
    await expanded(detailsHeader, true);
    assert.equal(await note.inputValue(), 'Preserved');
    const detailPanel = await detailsHeader.getAttribute('aria-controls');
    if (tag.endsWith('antdv')) {
      assert.ok(detailPanel);
      await form
        .locator(`[id="${detailPanel}"]`)
        .getByRole('textbox', { name: 'Saved note' })
        .waitFor();
    }
    await form.evaluate((el) => {
      el.countCategoryChanges = 0;
      el.addEventListener('change', () => el.countCategoryChanges++);
    });
    await detailsHeader.press('Enter');
    await expanded(detailsHeader, accordionClose.expected.openCategory !== null);
    await expanded(overviewHeader, false);
    await note.waitFor({ state: 'hidden' });
    assert.equal(
      await form.evaluate((el) => el.countCategoryChanges),
      accordionClose.expected.dataChanges,
    );
    assert.equal(await form.evaluate((el) => el.latestData.note), 'Preserved');

    await form.evaluate((el) => {
      el.data = { business: true, note: 'Host edit' };
    });
    await expanded(detailsHeader, false);
    await expanded(overviewHeader, false);
    await detailsHeader.press('Space');
    await expanded(detailsHeader, true);
    assert.equal(await note.inputValue(), 'Host edit');
    await overviewHeader.click();
    await expanded(overviewHeader, true);
    await expanded(detailsHeader, false);
    if (tag.endsWith('antdv')) {
      const controls = await overviewHeader.getAttribute('aria-controls');
      assert.ok(controls);
      assert.notEqual(controls, detailPanel);
      await form.locator(`[id="${controls}"]`).waitFor();
    }
    await detailsHeader.click();
    await expanded(detailsHeader, true);
    await form.evaluate((el, uischema) => {
      el.uischema = {
        ...uischema,
        options: { ...uischema.options, initial: 'overview' },
        elements: [...uischema.elements].reverse(),
      };
    }, uischema);
    await expanded(detailsHeader, true);
    await expanded(overviewHeader, false);
    if (tag.endsWith('antdv'))
      assert.equal(await detailsHeader.getAttribute('aria-controls'), detailPanel);

    await form.evaluate((el) => {
      el.data = { business: false, note: 'Host edit' };
    });
    await detailsHeader.waitFor({ state: 'detached' });
    await expanded(overviewHeader, true);
    await form.evaluate((el) => {
      el.data = { business: true, note: 'Host edit' };
    });
    await expanded(detailsHeader, false);
    await expanded(overviewHeader, true);
    await setConfig(false);
    await expanded(detailsHeader, true);
    await setConfig(true);
    await expanded(detailsHeader, false);
    await expanded(overviewHeader, false);

    await form.evaluate((el, uischema) => {
      el.uischema = {
        ...uischema,
        options: { variant: 'accordion' },
        elements: [uischema.elements[1]],
      };
      el.data = { business: false, note: 'Host edit' };
    }, uischema);
    await detailsHeader.waitFor({ state: 'hidden' });
    await overviewHeader.waitFor({ state: 'hidden' });
    await note.waitFor({ state: 'hidden' });
    await setConfig(false);
    await form.evaluate((el) => {
      el.data = { business: true, note: 'Host edit' };
    });
    await expanded(detailsHeader, true);
    assert.equal(await note.inputValue(), 'Host edit');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testMissingCategoryInitial(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema: {
      type: 'Categorization',
      options: { initial: 'not-a-category' },
      elements: [overview, details],
    },
    data: { business: true },
  });
  try {
    const fallback = form.getByRole('tab', { name: 'Overview', exact: true });
    assert.equal(await fallback.getAttribute('aria-selected'), 'true');
    assert.deepEqual(await form.evaluate((el) => el.diagnostics), [
      'categorization.initialNotFound',
    ]);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testPendingCategoryNavigation(page, tag, variant) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      ...schema,
      properties: { ...schema.properties, quantity: { type: 'integer' } },
      required: ['note'],
    },
    uischema: {
      type: 'Categorization',
      options: { variant, showNavButtons: true },
      elements: [
        { ...details, elements: [{ type: 'Control', scope: '#/properties/quantity' }] },
        overview,
      ],
    },
    data: { business: true, quantity: 2 },
  });
  const quantity = form.getByLabel('Quantity', { exact: true }).and(form.locator('input'));
  const destination =
    variant === 'stepper'
      ? form.getByRole('button', { name: 'Next', exact: true })
      : form.getByRole(variant === 'accordion' ? 'button' : 'tab', {
          name: 'Overview',
          exact: true,
        });
  try {
    await quantity.fill('2.5');
    await form.getByText('Enter a whole number.', { exact: true }).waitFor();
    await destination.click();
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.ok(await quantity.isVisible(), `${tag} lost its active ${variant ?? 'tab'} panel`);
    assert.equal(await quantity.inputValue(), '2.5');
    assert.equal(await form.evaluate((el) => el.latestData.quantity), 2);

    await quantity.fill('7');
    await destination.click();
    await quantity.waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), { business: true, quantity: 7 });
    assert.ok(
      await form.evaluate((el) => el.latestErrors.some(({ keyword }) => keyword === 'required')),
    );
    if (variant === undefined) {
      const detailsTab = form.getByRole('tab', { name: 'Details', exact: true });
      await detailsTab.click();
      await quantity.fill('7.5');
      await form.getByText('Enter a whole number.', { exact: true }).waitFor();
      await form.evaluate((el) => (el.data = { business: false, quantity: 7 }));
      await detailsTab.waitFor({ state: 'hidden' });
      assert.equal(await destination.getAttribute('aria-selected'), 'true');
      assert.deepEqual(await form.evaluate((el) => el.latestData), {
        business: false,
        quantity: 7,
      });
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testCategorization(page, tag) {
  for (const variant of [undefined, 'stepper', 'accordion']) {
    await testPendingCategoryNavigation(page, tag, variant);
  }
  await testMissingCategoryInitial(page, tag);
  await testCategorizationAccordion(page, tag);
  await testCategorizationStepper(page, tag);
  await testCategorizationStepper(page, tag, true);
  if (tag.endsWith('-shadcn')) await testShadcnVerticalTabs(page, tag);
}

async function testShadcnVerticalTabs(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema: {
      type: 'Categorization',
      options: { vertical: true },
      elements: [overview, details],
    },
    data: { business: true, note: 'Vertical tabs' },
  });
  try {
    await form.getByRole('tab', { name: 'Details', exact: true }).click();
    const panel = form.getByRole('tabpanel', { name: 'Details', exact: true });
    assert.equal(await panel.getByRole('textbox').inputValue(), 'Vertical tabs');
    assert.equal(await panel.evaluate((element) => getComputedStyle(element).gridColumnStart), '2');
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testCategorizationStepper(page, tag, vertical = false) {
  const form = await mountTemplateForm(page, tag, {
    schema: { ...schema, required: ['note'] },
    uischema: {
      type: 'Categorization',
      options: { variant: 'stepper', showNavButtons: true, vertical },
      elements: [overview, details, { ...details, name: 'notes', label: 'Notes', rule: undefined }],
    },
    locale: 'bg',
    translations: { bg: { 'categorization.previous': 'Назад', 'categorization.next': 'Напред' } },
    data: { business: false },
  });
  const previous = form.getByRole('button', { name: 'Назад', exact: true });
  const next = form.getByRole('button', { name: 'Напред', exact: true });
  const note = form.getByRole('textbox', { name: 'Saved note' });
  try {
    assert.ok(await previous.isDisabled());
    assert.ok(await next.isEnabled());
    assert.equal(await form.getByText('Details', { exact: true }).count(), 0);
    await next.click();
    await note.waitFor();
    assert.ok(await next.isDisabled());
    assert.ok(await previous.isEnabled());
    assert.deepEqual(await form.evaluate((el) => el.latestData), { business: false });
    assert.ok(
      await form.evaluate((el) =>
        el.latestErrors?.some(
          ({ keyword, params }) => keyword === 'required' && params.missingProperty === 'note',
        ),
      ),
    );
    await previous.click();
    await note.waitFor({ state: 'hidden' });
    assert.ok(await previous.isDisabled());
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

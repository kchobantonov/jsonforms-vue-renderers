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

export async function testCategorizationAccordion(page, tag) {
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

export async function testMissingCategoryInitial(page, tag) {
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

export async function testCategorizationStepper(page, tag, vertical = false) {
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

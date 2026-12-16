import assert from 'node:assert/strict';

const schema = {
  type: 'object',
  properties: {
    staff: {
      type: 'array',
      minItems: 1,
      maxItems: 11,
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', title: 'Staff name' },
          contact: {
            type: 'object',
            properties: { phone: { type: 'string' } },
          },
        },
      },
    },
  },
};

const items = Array.from({ length: 11 }, (_, index) => ({
  name: `Worker ${String(index + 1).padStart(2, '0')}`,
  contact: { phone: '0044' },
}));

async function mount(page, tag, type) {
  await page.evaluate(
    ({ tag, type, schema, items }) => {
      const element = Object.assign(document.createElement(tag), {
        schema,
        data: { staff: items },
        config: { restrict: true },
        translations: { en: { 'workerName.label': 'Staff member' } },
        validationMode: 'NoValidation',
        additionalErrors: [
          {
            instancePath: '/staff/10/contact/phone',
            schemaPath: '#/phone',
            keyword: 'host',
            params: {},
            message: 'Check the last worker',
          },
        ],
        uischema: {
          type,
          scope: '#/properties/staff',
          options: {
            elementLabelProp: 'name',
            hideAvatar: true,
            showValidationIndicator: false,
            initCollapsed: true,
            detail: {
              type: 'VerticalLayout',
              elements: [{ type: 'Control', scope: '#/properties/name', i18n: 'workerName' }],
            },
          },
        },
      });
      element.locale = 'en';
      document.body.append(element);
    },
    { tag, type, schema, items },
  );
  return page.locator(tag).last();
}

const itemMarkers = (form) => form.locator('[data-validation-kind="item"]');
const toolbar = (form) => form.locator('[data-validation-kind="collection"]');

function worker(form, number) {
  return form.getByText(`Worker ${String(number).padStart(2, '0')}`, { exact: true });
}

const heading = (form, number) => form.locator(`[data-array-item="${number - 1}"]`);

async function checkItems(page, tag, type) {
  const form = await mount(page, tag, type);
  await worker(form, 2).waitFor();
  assert.equal(
    await itemMarkers(heading(form, 2)).count(),
    0,
    'The tenth index must not contribute to the first index',
  );
  assert.equal(await toolbar(form).count(), 0);
  await form.evaluate((el) => {
    el.additionalErrors = [
      {
        instancePath: '/staff/1/contact/phone',
        schemaPath: '#/phone',
        keyword: 'host',
        params: {},
        message: 'Check the second worker',
      },
      {
        instancePath: '/staff/1/name',
        schemaPath: '#/name',
        keyword: 'host',
        params: {},
        message: 'Check their name',
      },
      {
        instancePath: '/staff/1',
        schemaPath: '#/item',
        keyword: 'host',
        params: {},
        message: 'Check this record',
      },
      ...el.additionalErrors,
    ];
  });
  const item = itemMarkers(heading(form, 2));
  await item.waitFor();
  assert.equal(await item.textContent(), '!');
  assert.equal(await item.getAttribute('aria-label'), 'This section contains errors');
  assert.equal(await toolbar(form).count(), 0);

  await form.evaluate((el) => {
    el.config = { ...el.config, jsonformsExtended: { showValidationIndicatorCount: true } };
  });
  await item.and(form.locator('[aria-label="3 errors in this section"]')).waitFor();
  assert.equal(await item.textContent(), '3');

  await worker(form, 2).click();
  const name = form.getByRole('textbox', { name: 'Staff member' });
  await name.waitFor();
  assert.equal(await name.inputValue(), 'Worker 02');
  await form.getByRole('button', { name: 'Show error details', exact: true }).press('Enter');
  const summary = form.getByRole('region', { name: '3 errors in this section', exact: true });
  await summary.waitFor();
  assert.deepEqual(await summary.getByRole('listitem').allTextContents(), [
    '2 / contact / phone: Check the second worker',
    '2 / Staff member: Check their name',
    '2: Check this record',
  ]);
  assert.equal(await name.inputValue(), 'Worker 02');

  await form.evaluate((el) => {
    const ui = el.uischema;
    const detail = {
      ...ui.options.detail,
      options: { showValidationIndicator: false },
    };
    el.uischema = { ...ui, options: { ...ui.options, showValidationIndicator: true, detail } };
  });
  await item.waitFor({ state: 'hidden' });
  await summary.waitFor({ state: 'hidden' });
  assert.equal((await toolbar(form).textContent()).trim(), '4 errors in items.');
  if (type === 'ListWithDetail') {
    assert.equal(await form.getByRole('button', { name: /^Add/ }).isDisabled(), true);
    await form.evaluate((el) => {
      el.validationMode = 'ValidateAndShow';
      el.additionalErrors = [];
      el.data = { staff: [] };
    });
    const message = form.locator('.jsonforms-container-own-errors');
    await message.waitFor();
    const ownError = (await message.textContent()).trim();
    assert.ok(ownError);
    await toolbar(form).waitFor({ state: 'hidden' });
    await form.evaluate((el) => {
      const ui = el.uischema;
      el.uischema = { ...ui, options: { ...ui.options, showValidationIndicator: false } };
    });
    assert.equal((await message.textContent()).trim(), ownError);
  }
  await form.evaluate((el) => el.remove());
}

export async function testCollectionItemValidation(page, tag) {
  await checkItems(page, tag, 'Control');
  await checkItems(page, tag, 'ListWithDetail');
}

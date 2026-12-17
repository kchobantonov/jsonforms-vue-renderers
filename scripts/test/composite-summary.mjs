import assert from 'node:assert/strict';

async function mount(page, tag, grid) {
  await page.evaluate(
    ({ tag, grid }) => {
      const form = document.createElement(tag);
      const contact = {
        type: 'object',
        title: 'Contact',
        properties: { city: { type: 'string', title: 'City' }, note: { type: 'string' } },
      };
      const detail = {
        type: 'VerticalLayout',
        elements: [{ type: 'Control', scope: '#/properties/city' }],
      };
      form.schema = {
        type: 'array',
        items: {
          type: 'object',
          minProperties: 1,
          properties: {
            contact,
            privateContact: { ...contact, title: 'Private contact' },
            phones: { type: 'array', title: 'Phones', items: { type: 'string' } },
          },
        },
      };
      form.data = [
        {
          contact: { city: 'Portland' },
          privateContact: { city: 'Madrid' },
          phones: ['123', '456', '789'],
        },
        { contact: { city: ' ', note: 'Call later' }, phones: [] },
        { contact: {} },
        {},
      ];
      form.uischema = {
        type: 'Control',
        scope: '#',
        options: {
          table: true,
          ...(grid ? { variant: 'ag-grid', agGridOptions: { pagination: false } } : {}),
          columnDefs: [
            { field: 'contact', width: 260 },
            { field: 'privateContact', width: 260 },
            { field: 'phones', width: 260 },
          ],
          cells: {
            contact: { detail, summary: detail.elements[0] },
            privateContact: { detail, clearable: false, showTypeIndicator: false },
            phones: {
              showTypeIndicator: true,
              summary: { type: 'Control', scope: '#' },
              detail: { type: 'Control', scope: '#' },
            },
          },
        },
      };
      form.changes = [];
      form.addEventListener('change', ({ detail }) => {
        form.changes.push((Array.isArray(detail) ? detail[0] : detail).data);
      });
      document.body.append(form);
    },
    { tag, grid },
  );
  return page.locator(tag).last();
}

function button(region, name) {
  return region.getByRole('button', { name, exact: true });
}

async function selectPreview(page, preview) {
  const textBox = await preview.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rect = range.getBoundingClientRect();
    return { left: rect.left, right: rect.right, y: rect.y + rect.height / 2 };
  });
  await page.mouse.move(textBox.left + 1, textBox.y);
  await page.mouse.down();
  await page.mouse.move(textBox.right - 1, textBox.y, { steps: 8 });
  await page.mouse.up();
  const selection = await preview.evaluate((element) =>
    (element.getRootNode().getSelection?.() ?? window.getSelection()).toString(),
  );
  assert.match(selection, /ortlan/);
}

async function setCompositeErrors(form, multiple) {
  await form.evaluate((el, multiple) => {
    el.locale = 'en';
    el.translations = { en: { 'validation.cellErrorsCount': 'Review {count} issues' } };
    el.additionalErrors = [
      {
        instancePath: '/0/contact/city',
        keyword: 'host',
        schemaPath: '#/city',
        params: {},
        message: 'Check the contact city',
      },
      {
        instancePath: '/0/contact',
        keyword: 'host',
        schemaPath: '#/contact',
        params: {},
        message: 'Confirm this contact',
      },
    ].slice(0, multiple ? 2 : 1);
  }, multiple);
}

async function verifyErrorSummary(form, activate, multiple = true) {
  await setCompositeErrors(form, multiple);
  const feedback = button(
    form,
    multiple ? 'Review 2 issues' : 'Validation error: Check the contact city',
  );
  await feedback.waitFor();
  await activate(feedback);
  if (multiple) await form.getByText('Review 2 issues', { exact: true }).waitFor();
  const summary = form.locator('.jsonforms-cell-error-summary');
  await summary.waitFor();
  assert.equal(
    await summary.textContent(),
    multiple ? 'Check the contact city\nConfirm this contact' : 'Check the contact city',
  );
  return { feedback, summary };
}

async function testVariant(page, tag, grid) {
  const form = await mount(page, tag, grid);
  const row = (index) =>
    form.locator(
      grid
        ? `.ag-center-cols-container [row-index="${index}"]`
        : `[data-array-table-row="${index}"]`,
    );
  const first = row(0);
  const preview = first.locator('[data-composite-summary]').filter({ hasText: /^Portland$/ });
  await preview.waitFor();
  const previewWidth = (await preview.boundingBox()).width;
  const cell = first.locator('[data-composite-cell]').filter({ hasText: 'Portland' });
  const actions = cell.locator('.jsonforms-composite-actions');
  const edit = button(cell, 'Edit Contact');
  const remove = button(cell, 'Remove Contact');
  const nativeAction = {
    'jsonforms-vue-antdv': '.ant-btn',
    'jsonforms-vue-shadcn': '[data-slot="button"]',
    'jsonforms-vue-vuetify': '.v-btn',
  }[tag];
  assert.equal(await edit.and(cell.locator(nativeAction)).count(), 1);
  const destructiveAction = {
    'jsonforms-vue-antdv': '.ant-btn-dangerous',
    'jsonforms-vue-shadcn': '.jsonforms-shadcn-button-danger',
    'jsonforms-vue-vuetify': '.text-error',
  }[tag];
  assert.equal(await remove.and(cell.locator(nativeAction + destructiveAction)).count(), 1);
  const color = (action) => action.evaluate((el) => getComputedStyle(el).color);
  assert.notEqual(await color(edit), await color(remove));
  await form.evaluate((el) => {
    el.config = { ...el.config, hideArraySummaryValidation: true };
  });
  const single = await verifyErrorSummary(form, (trigger) => trigger.press('Enter'), false);
  assert.ok(Math.abs((await preview.boundingBox()).width - previewWidth) < 1);
  assert.equal(await form.locator('[data-container-validation]').count(), 0);
  await page.keyboard.press('Escape');
  await single.summary.waitFor({ state: 'hidden' });
  assert.equal(await single.feedback.evaluate((el) => el.getRootNode().activeElement === el), true);
  const { feedback, summary } = await verifyErrorSummary(form, (trigger) => trigger.press('Enter'));
  await setCompositeErrors(form, false);
  await summary.getByText('Check the contact city', { exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await summary.waitFor({ state: 'hidden' });
  assert.equal(await single.feedback.evaluate((el) => el.getRootNode().activeElement === el), true);
  assert.equal(await feedback.count(), 0);
  await form.evaluate((el) => (el.additionalErrors = []));
  await single.feedback.waitFor({ state: 'hidden' });
  assert.ok(Math.abs((await preview.boundingBox()).width - previewWidth) < 1);
  assert.equal(await cell.locator('[data-composite-type]').count(), 0);
  assert.equal(await first.locator('[data-composite-type]').textContent(), '[]');
  assert.equal(
    await row(1)
      .locator('[data-composite-summary][data-generated]')
      .getByText('City not specified')
      .count(),
    1,
  );
  assert.equal(
    await row(1).locator('[data-composite-summary][data-generated]').getByText('0 items').count(),
    1,
  );
  assert.equal(await row(2).getByText('Empty object', { exact: true }).count(), 1);
  assert.equal(await row(3).locator('[data-composite-summary]').getByText('Not set').count(), 3);
  assert.equal(
    await first
      .locator('[data-composite-summary][data-generated]')
      .getByText('Private contact', { exact: true })
      .count(),
    1,
  );
  assert.equal(await first.getByText('123, 456 (+1 more)', { exact: true }).count(), 1);
  assert.equal(await button(first, 'Remove Private contact').count(), 0);
  assert.equal(await button(row(2), 'Remove Contact').isDisabled(), true);
  assert.equal(await button(row(3), 'Remove Contact').count(), 0);
  await page.mouse.move(1, 1);
  const initialOpacity = await page.evaluate(() =>
    matchMedia('(hover: none), (any-pointer: coarse)').matches ? '1' : '0',
  );
  assert.equal(await actions.evaluate((el) => getComputedStyle(el).opacity), initialOpacity);

  await edit.focus();
  assert.equal(await actions.evaluate((el) => getComputedStyle(el).opacity), '1');
  await preview.click();
  assert.equal(await form.getByRole('dialog').count(), 0);
  await selectPreview(page, preview);
  assert.equal(await form.getByRole('dialog').count(), 0);
  assert.equal(await actions.evaluate((el) => getComputedStyle(el).opacity), '1');

  await edit.press('Enter');
  const dialog = form.getByRole('dialog', { name: 'Edit Contact' });
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await edit.evaluate((el) => el.getRootNode().activeElement === el), true);

  await form.evaluate((el) => {
    el.config = { showTypeIndicator: true };
  });
  await cell.locator('[data-composite-type]').waitFor();
  assert.equal(await first.locator('[data-composite-type]').count(), 2);
  const count = await form.evaluate((el) => el.changes.length);
  await remove.press('Enter');
  const confirm = form.getByRole('dialog', { name: 'Delete this value?' });
  await confirm.waitFor();
  if (tag.endsWith('-vuetify')) {
    await confirm.and(form.locator('.v-dialog')).waitFor();
    await button(confirm, 'Cancel').and(form.locator(':focus')).waitFor();
  } else {
    assert.equal(await confirm.evaluate((el) => getComputedStyle(el).borderTopStyle), 'solid');
  }
  await page.keyboard.press('Escape');
  await confirm.waitFor({ state: 'hidden' });
  assert.equal(await form.evaluate((el) => el.changes.length), count);

  await remove.click();
  await confirm.waitFor();
  await form.evaluate((el) => {
    const [first, ...rest] = el.changes.at(-1);
    el.data = [{ ...first, contact: { city: 'Oakland' } }, ...rest];
  });
  await row(0).getByText('Oakland', { exact: true }).waitFor();
  await confirm.waitFor({ state: 'hidden' });
  const beforeRemoval = await form.evaluate((el) => el.changes.length);

  const updatedCell = row(0).locator('[data-composite-cell]').filter({ hasText: 'Oakland' });
  await button(updatedCell, 'Remove Contact').click();
  await confirm.waitFor();
  await button(confirm, 'Cancel').and(form.locator(':focus')).waitFor();
  await page.keyboard.press('Tab');
  const accept = button(confirm, 'Confirm');
  assert.equal(await accept.evaluate((el) => el.getRootNode().activeElement === el), true);
  await page.keyboard.press('Enter');
  await row(0).getByText('Not set', { exact: true }).waitFor();
  assert.equal(await form.evaluate((el) => el.changes.length), beforeRemoval + 1);
  assert.deepEqual(await form.evaluate((el) => el.changes.at(-1)[0]), {
    privateContact: { city: 'Madrid' },
    phones: ['123', '456', '789'],
  });
  await form.evaluate((el) => el.remove());
}

export async function testCompositeSummary(page, tag) {
  await testVariant(page, tag, false);
  if (tag === 'jsonforms-vue-vuetify') await testVariant(page, tag, true);
}

export async function testCompositeSummaryTouch(page, tag) {
  const form = await mount(page, tag, tag === 'jsonforms-vue-vuetify');
  const { summary } = await verifyErrorSummary(form, (trigger) => trigger.tap(), false);
  await setCompositeErrors(form, true);
  await form.getByText('Review 2 issues', { exact: true }).waitFor();
  assert.equal(await summary.textContent(), 'Check the contact city\nConfirm this contact');
  await form.evaluate((el) => (el.additionalErrors = []));
  await summary.waitFor({ state: 'hidden' });
  const cell = form.locator('[data-composite-cell]').filter({ hasText: 'Portland' });
  const actions = cell.locator('.jsonforms-composite-actions');
  await actions.waitFor();
  assert.equal(await actions.evaluate((el) => getComputedStyle(el).opacity), '1');
  await cell.locator('[data-composite-summary]').tap();
  assert.equal(await form.getByRole('dialog').count(), 0);
  await button(cell, 'Edit Contact').tap();
  const editor = form.getByRole('dialog', { name: 'Edit Contact' });
  await button(editor.locator('footer'), 'Cancel').tap();
  await editor.waitFor({ state: 'hidden' });
  await button(cell, 'Remove Contact').tap();
  const confirmation = form.getByRole('dialog', { name: 'Delete this value?' });
  await button(confirmation, 'Cancel').tap();
  await confirmation.waitFor({ state: 'hidden' });
  await cell.getByText('Portland', { exact: true }).waitFor();
  await form.evaluate((el) => el.remove());
}

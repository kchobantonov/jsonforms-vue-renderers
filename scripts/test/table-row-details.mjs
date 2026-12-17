import { selectTableRow, tableRowDelete } from './table-row-removal.mjs';
import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/schema.json' with { type: 'json' };
import fixture from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';
import { assertDialogActionHint } from './composite-dialog-actions.mjs';

async function mount(page, tag, name, options = {}, readonly = false) {
  const ui = fixture.elements.find(({ label }) => label === name).elements[0];
  await page.evaluate(
    ({ tag, schema, ui, data, config, options, readonly }) => {
      const element = Object.assign(document.createElement(tag), {
        schema,
        data,
        config,
        readonly,
      });
      element.uischema = { ...ui, options: { ...ui.options, ...options } };
      if (ui.options.variant === 'ag-grid') {
        element.uischema.options.agGridOptions = {
          ...element.uischema.options.agGridOptions,
          onFirstDataRendered: ({ api }) => (element.detailGrid = api),
        };
      }
      element.rowChanges = [];
      element.addEventListener('change', ({ detail }) => {
        element.rowChanges.push((Array.isArray(detail) ? detail[0] : detail).data);
      });
      document.body.append(element);
    },
    { tag, schema, ui, data, config, options, readonly },
  );
  return page.locator(tag).last();
}

const button = (form, index) =>
  form.getByRole('button', { name: `Edit details for row ${index}`, exact: true });
const dialog = (form, index) => form.getByRole('dialog', { name: `Row ${index} details` });
const pane = (form, index) => form.getByRole('complementary', { name: `Row ${index} details` });
const notes = (section) => section.locator('textarea');
const rows = (form) => form.locator('[data-array-table-row]');
const remove = (form) => form.evaluate((el) => el.remove());
const waitForFocus = (locator) => locator.and(locator.page().locator(':focus')).waitFor();
const nativeButtons = {
  'jsonforms-vue-antdv': 'button.ant-btn',
  'jsonforms-vue-shadcn': 'button[data-slot="button"]',
  'jsonforms-vue-vuetify': 'button.v-btn',
};
const nativeDialogAction = (modal, tag, name) =>
  modal.getByRole('button', { name, exact: true }).and(modal.locator(nativeButtons[tag]));
async function testObjectRowRemoval(page, tag) {
  const form = await mount(page, tag, 'Side panel');
  await button(form, 1).click();
  await pane(form, 1).waitFor();
  const action = tableRowDelete(form, rows(form).first(), tag);
  await selectTableRow(rows(form).first(), tag);
  const prompt = form.getByRole('dialog', { name: 'Delete row?' });
  const current = () => form.evaluate((el) => el.rowChanges.at(-1).applicants);

  await action.click();
  await prompt.getByRole('button', { name: 'Cancel' }).click();
  await prompt.waitFor({ state: 'hidden' });
  await waitForFocus(action);
  assert.deepEqual(await current(), data.applicants);
  assert.ok(await pane(form, 1).isVisible());

  await action.click();
  const replacement = { ...data.applicants[0], name: 'Host replacement' };
  await form.evaluate((el, replacement) => {
    const latest = el.rowChanges.at(-1);
    el.data = { ...latest, applicants: [replacement, ...latest.applicants.slice(1)] };
  }, replacement);
  await prompt.getByRole('button', { name: 'Confirm' }).click();
  await prompt.waitFor({ state: 'hidden' });
  assert.deepEqual(await current(), [replacement, ...data.applicants.slice(1)]);

  await selectTableRow(rows(form).first(), tag);
  await action.click();
  await prompt.getByRole('button', { name: 'Confirm' }).click();
  await prompt.waitFor({ state: 'hidden' });
  assert.deepEqual(await current(), data.applicants.slice(1));
  await remove(form);
}

async function testScalarRowRemoval(page, tag) {
  const control = (options) => ({ type: 'Control', scope: '#/properties/values', options });
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { values: { type: 'array', minItems: 1, items: { type: 'integer' } } },
    },
    uischema: control({}),
    config: {
      jsonformsExtended: {
        confirmation: { default: 'never', renderers: { arrayTable: { delete: 'always' } } },
      },
    },
    data: { values: [0, 2] },
  });
  const action = tableRowDelete(form, rows(form).first(), tag);
  await selectTableRow(rows(form).first(), tag);
  const prompt = form.getByRole('dialog', { name: 'Delete row?' });
  await action.click();
  await prompt.getByRole('button', { name: 'Cancel' }).click();
  await prompt.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.latestData.values), [0, 2]);

  await form.evaluate(
    (el, uischema) => {
      el.uischema = uischema;
    },
    control({ confirmation: { delete: 'never' } }),
  );
  await action.click();
  await rows(form).nth(1).waitFor({ state: 'detached' });
  assert.deepEqual(await form.evaluate((el) => el.latestData.values), [2]);
  await selectTableRow(rows(form).first(), tag);
  assert.ok(await action.isDisabled());
  assert.equal(await prompt.count(), 0);
  await remove(form);
}

async function testVuetifyBulkRowRemoval(page, tag) {
  const form = await mount(page, tag, 'Side panel', {
    pagination: { pageSize: 2 },
    confirmation: { delete: 'always' },
  });
  const bulk = form.getByRole('button', { name: 'Delete selected rows', exact: true });
  const selectPage = form.getByRole('checkbox', { name: 'Select all rows on this page' });
  const checkbox = (index) =>
    form.getByRole('checkbox', { name: `Select row ${index}`, exact: true });
  const prompt = form.getByRole('dialog', { name: 'Delete selected rows?' });
  const current = () => form.evaluate((el) => el.rowChanges.at(-1).applicants);
  try {
    await button(form, 1).press('Enter');
    await pane(form, 1).waitFor();
    assert.equal(
      await rows(form)
        .getByRole('button', { name: /^(Remove item|Delete)/i })
        .count(),
      0,
    );
    assert.ok(await bulk.isDisabled());
    assert.equal(await checkbox(1).isChecked(), false);
    await checkbox(2).press('Space');
    assert.ok(await pane(form, 1).isVisible());
    assert.ok(await selectPage.evaluate((input) => input.indeterminate));
    await selectPage.press('Space');
    assert.ok(await checkbox(1).isChecked());
    assert.ok(await checkbox(2).isChecked());
    await selectPage.press('Space');
    await checkbox(2).press('Space');

    await form.getByRole('button', { name: 'Next page', exact: true }).press('Enter');
    await checkbox(3).press('Space');
    await bulk.press('Enter');
    await prompt.getByRole('button', { name: 'Cancel', exact: true }).press('Enter');
    await prompt.waitFor({ state: 'hidden' });
    await waitForFocus(bulk);
    assert.deepEqual(await current(), data.applicants);

    await bulk.press('Enter');
    await prompt.getByRole('button', { name: 'Confirm', exact: true }).press('Enter');
    await prompt.waitFor({ state: 'hidden' });
    assert.deepEqual(
      await current(),
      data.applicants.filter((_, index) => index !== 1 && index !== 2),
    );
    assert.ok(await bulk.isDisabled());

    await form.evaluate((el) => {
      el.uischema = {
        ...el.uischema,
        options: { ...el.uischema.options, confirmation: { delete: 'never' } },
      };
    });
    await selectPage.press('Space');
    await bulk.press('Enter');
    await page.waitForFunction(
      ({ tag, remaining }) =>
        [...document.querySelectorAll(tag)].at(-1).rowChanges.at(-1).applicants.length ===
        remaining,
      { tag, remaining: data.applicants.length - 4 },
    );
    assert.equal(await prompt.count(), 0);
  } finally {
    await remove(form);
  }
}

const swapFirstRows = (form, replace = false) =>
  form.evaluate((el, cloneRows) => {
    const latest = el.rowChanges.at(-1);
    const [first, second, ...rest] = latest.applicants;
    const applicants = [second, first, ...rest];
    el.data = {
      ...latest,
      applicants: cloneRows ? applicants.map((row) => ({ ...row })) : applicants,
    };
  }, replace);

async function open(form, index) {
  const trigger = button(form, index);
  await trigger.press('Enter');
  const modal = dialog(form, index);
  await modal.waitFor();
  return modal;
}

async function expectChange(page, tag, index, expected) {
  await page.waitForFunction(
    ({ tag, index, expected }) =>
      [...document.querySelectorAll(tag)].at(-1).rowChanges.at(-1)?.applicants[index]?.notes ===
      expected,
    { tag, index, expected },
  );
}

async function testExperienceValidationHint(form, tag) {
  await rows(form).first().getByRole('button', { name: 'Edit Experience', exact: true }).click();
  const modal = form.getByRole('dialog', { name: 'Edit Experience', exact: true });
  const years = modal.getByRole('textbox', { name: 'Years', exact: true }).first();
  const message = 'Enter a complete number.';
  const indicator = modal.getByRole('button', {
    name: `Validation error: ${message}`,
    exact: true,
  });
  await years.fill('not a number');
  await indicator.hover();
  await assertDialogActionHint(modal, tag, message);
  await years.fill('2');
  await indicator.waitFor({ state: 'hidden' });
  await modal.getByRole('button', { name: 'Cancel', exact: true }).click();
  await modal.waitFor({ state: 'hidden' });
}

async function testDialog(page, tag) {
  const form = await mount(page, tag, 'Dialog');
  if (tag.endsWith('-vuetify')) await testExperienceValidationHint(form, tag);
  const contact = rows(form).first().getByRole('button', { name: 'Edit Contact', exact: true });
  await contact.click();
  const cell = form.getByRole('dialog');
  await cell.waitFor();
  assert.ok(Math.abs((await cell.boundingBox()).width - 720) < 2);
  const city = cell.locator('input').first();
  await city.fill('Cancelled city');
  await cell.getByRole('button', { name: 'Cancel' }).click();
  await cell.waitFor({ state: 'hidden' });
  assert.equal(
    await form.evaluate((el) => el.rowChanges.at(-1).applicants[0].contact.city),
    'Boston',
  );
  await contact.click();
  await cell.waitFor();
  await city.fill('Updated city');
  await cell.getByRole('button', { name: 'Apply' }).click();
  await cell.waitFor({ state: 'hidden' });
  assert.equal(
    await form.evaluate((el) => el.rowChanges.at(-1).applicants[0].contact.city),
    'Updated city',
  );
  const originalNotes = data.applicants[0].notes;
  const currentNotes = () => form.evaluate((el) => el.rowChanges.at(-1)?.applicants[0].notes);
  assert.equal(await currentNotes(), originalNotes);

  await button(form, 1).and(form.locator(nativeButtons[tag])).waitFor();
  let modal = await open(form, 1);
  for (const name of ['Apply', 'Cancel']) {
    await nativeDialogAction(modal, tag, name).waitFor();
  }
  assert.equal(await notes(modal).inputValue(), data.applicants[0].notes);
  const contentFocus = await modal.evaluate(
    (element) => element.getRootNode().activeElement === element,
  );
  assert.equal(contentFocus, true);
  const bounds = await modal.boundingBox();
  assert.ok(Math.abs(bounds.width - 900) < 2);
  assert.ok(Math.abs(bounds.height - page.viewportSize().height * 0.75) < 2);
  const maximize = nativeDialogAction(modal, tag, 'Maximize');
  assert.equal(await maximize.getAttribute('title'), 'Maximize');
  await maximize.press('Enter');
  assert.equal(await modal.getAttribute('data-maximized'), 'true');
  const resize = nativeDialogAction(modal, tag, 'Resize details dialog');
  await resize.waitFor({ state: 'hidden' });
  await nativeDialogAction(modal, tag, 'Restore').press('Space');
  assert.equal((await modal.boundingBox()).width, bounds.width);
  const heading = await modal.getByRole('heading', { name: 'Row 1 details' }).boundingBox();
  await page.mouse.move(heading.x + 20, heading.y + heading.height / 2);
  await page.mouse.down();
  await page.mouse.move(heading.x + 50, heading.y + heading.height / 2 + 15, { steps: 4 });
  await page.mouse.up();
  const moved = await modal.boundingBox();
  assert.ok(moved.x > bounds.x + 20 && moved.y > bounds.y + 10);
  assert.equal(
    await resize.getAttribute('aria-keyshortcuts'),
    'ArrowLeft ArrowRight ArrowUp ArrowDown',
  );
  await resize.press('ArrowRight');
  assert.ok((await modal.boundingBox()).width > bounds.width);
  await notes(modal).fill('Cancelled draft');
  await modal.getByRole('button', { name: 'Cancel', exact: true }).click();
  await modal.waitFor({ state: 'hidden' });
  assert.equal(await currentNotes(), originalNotes);
  await waitForFocus(button(form, 1));

  modal = await open(form, 1);
  assert.equal((await modal.boundingBox()).x, bounds.x);
  const changesBeforeApply = await form.evaluate((el) => el.rowChanges.length);
  await notes(modal).fill('Committed whole-row draft');
  await modal.getByRole('button', { name: 'Apply', exact: true }).click();
  await modal.waitFor({ state: 'hidden' });
  await expectChange(page, tag, 0, 'Committed whole-row draft');
  assert.equal(await form.evaluate((el) => el.rowChanges.length), changesBeforeApply + 1);

  modal = await open(form, 1);
  await notes(modal).fill('Stale draft');
  await form.evaluate((el) => {
    const latest = el.rowChanges.at(-1);
    el.data = {
      ...latest,
      applicants: latest.applicants.map((item, index) =>
        index === 0 ? { ...item, notes: 'Host updated' } : item,
      ),
    };
  });
  await modal.getByRole('status').waitFor();
  assert.equal(await modal.getByRole('button', { name: 'Apply' }).isDisabled(), true);
  await modal.press('Escape');
  await modal.waitFor({ state: 'hidden' });
  await expectChange(page, tag, 0, 'Host updated');

  await form.getByRole('button', { name: 'Page 2: 1 error' }).press('Enter');
  modal = dialog(form, 7);
  await modal.waitFor();
  assert.equal(await notes(modal).inputValue(), '');
  const applicantTab = modal.getByRole('tab', { name: /^Applicant/ });
  const tabMarker = applicantTab.locator('[data-container-validation]');
  await tabMarker.waitFor();
  await modal.getByRole('tab', { name: /^Contact/ }).click();
  await tabMarker.waitFor();
  await applicantTab.click();
  await notes(modal).fill('Repaired applicant notes');
  await notes(modal).press('Tab');
  await tabMarker.waitFor({ state: 'hidden' });
  await modal.getByRole('button', { name: 'Apply', exact: true }).click();
  await expectChange(page, tag, 6, 'Repaired applicant notes');
  await remove(form);
}

async function testCellDialogGeometry(page, tag, grid = false) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 1050, height: 710 });
  const options = fixture.elements[0].elements[0].options;
  const local = { width: 440, maximizable: false, draggable: false, resizable: false };
  const form = await mount(page, tag, grid ? 'AG Grid: Dialog' : 'Dialog', {
    cells: {
      ...options.cells,
      contact: {
        ...options.cells.contact,
        dialog: local,
        detail: {
          type: 'VerticalLayout',
          elements: [
            { type: 'Control', scope: '#/properties/city' },
            ...Array.from({ length: 20 }, (_, index) => ({
              type: 'Label',
              text: `Contact instructions ${index + 1}`,
            })),
          ],
        },
      },
    },
  });
  try {
    await form.evaluate((host) => {
      host.config = {
        ...host.config,
        jsonformsExtended: {
          ...host.config.jsonformsExtended,
          dialog: {
            width: 820,
            height: '48vh',
            maximizable: true,
            draggable: true,
            resizable: true,
          },
        },
      };
    });
    const trigger = (
      grid
        ? form.locator('.ag-center-cols-container [row-index="0"] [col-id="contact"]')
        : rows(form).first()
    ).getByRole('button', { name: 'Edit Contact', exact: true });
    const modal = form.getByRole('dialog');
    const resize = nativeDialogAction(modal, tag, 'Resize details dialog');
    const toggle = nativeDialogAction(modal, tag, 'Maximize');
    const heading = modal.getByRole('heading');
    const city = modal.getByRole('textbox', { name: 'City' });
    await trigger.press('Enter');
    await waitForFocus(modal);
    assert.equal(await toggle.count(), 0);
    assert.equal(await resize.count(), 0);
    assert.equal(await heading.getAttribute('data-draggable'), null);
    const initial = await modal.boundingBox();
    assert.ok(Math.abs(initial.width - 440) < 2);
    assert.ok(Math.abs(initial.height - 710 * 0.48) < 2);
    await modal.press('Escape');
    await modal.waitFor({ state: 'hidden' });
    await waitForFocus(trigger);

    await form.evaluate((host) => {
      const ui = host.uischema;
      const cells = ui.options.cells;
      host.uischema = {
        ...ui,
        options: {
          ...ui.options,
          cells: { ...cells, contact: { ...cells.contact, dialog: { width: 440 } } },
        },
      };
    });
    await trigger.press('Enter');
    await waitForFocus(modal);
    const beforeKeyboardMove = await modal.boundingBox();
    assert.equal(await heading.getAttribute('tabindex'), '0');
    assert.match(await heading.getAttribute('aria-keyshortcuts'), /ArrowDown/);
    await heading.press('ArrowDown');
    await heading.press('ArrowLeft');
    const keyboardMoved = await modal.boundingBox();
    assert.ok(Math.abs(keyboardMoved.y - beforeKeyboardMove.y - 16) < 1);
    assert.ok(Math.abs(keyboardMoved.x - beforeKeyboardMove.x + 16) < 1);
    const changesBefore = await form.evaluate((host) => host.rowChanges.length);
    await city.fill('Unapplied city');
    const title = await heading.boundingBox();
    await page.mouse.move(title.x + 20, title.y + title.height / 2);
    await page.mouse.down();
    await page.mouse.move(1045, title.y + title.height / 2, { steps: 5 });
    await page.mouse.up();
    const atEdge = await modal.boundingBox();
    assert.ok(Math.abs(atEdge.x + atEdge.width - 1038) < 2);
    await resize.press('ArrowRight');
    const resized = await modal.boundingBox();
    assert.ok(resized.width > atEdge.width);
    assert.ok(resized.x + resized.width <= 1038.5, 'keyboard resize keeps the viewport margin');

    await toggle.click();
    assert.equal(await modal.getAttribute('data-maximized'), 'true');
    assert.equal(await resize.count(), 0);
    assert.equal(await heading.getAttribute('data-draggable'), null);
    assert.equal(await heading.getAttribute('tabindex'), null);
    assert.equal(await city.inputValue(), 'Unapplied city');
    await nativeDialogAction(modal, tag, 'Restore').click();
    assert.deepEqual(await modal.boundingBox(), resized);

    await page.setViewportSize({ width: 420, height: 540 });
    const dialogElement = await modal.elementHandle();
    try {
      await page.waitForFunction((dialog) => {
        const { left, top, right, bottom } = dialog.getBoundingClientRect();
        return left >= 11 && top >= 11 && right <= innerWidth - 11 && bottom <= innerHeight - 11;
      }, dialogElement);
    } finally {
      await dialogElement.dispose();
    }
    const body = modal.locator('.jsonforms-detail-dialog-body');
    assert.ok(await body.evaluate((node) => node.scrollHeight > node.clientHeight));
    const apply = modal.getByRole('button', { name: 'Apply', exact: true });
    const cancel = modal.getByRole('button', { name: 'Cancel', exact: true });
    const footer = await apply.boundingBox();
    assert.ok((await cancel.boundingBox()).x < footer.x);
    await body.evaluate((node) => (node.scrollTop = node.scrollHeight));
    assert.ok(await body.evaluate((node) => node.scrollTop > 0));
    assert.deepEqual(await apply.boundingBox(), footer);
    assert.equal(await form.evaluate((host) => host.rowChanges.length), changesBefore);
    const close = nativeDialogAction(modal, tag, 'Close');
    assert.equal(await close.getAttribute('title'), 'Close');
    await close.press('Enter');
    await modal.waitFor({ state: 'hidden' });
    await waitForFocus(trigger);
    await page.setViewportSize({ width: 1050, height: 710 });
    await trigger.press('Enter');
    await waitForFocus(modal);
    assert.deepEqual(await modal.boundingBox(), initial);
    assert.equal(await city.inputValue(), data.applicants[0].contact.city);
    await modal.evaluate((node) => (node.dir = 'rtl'));
    const corner = await resize.boundingBox();
    assert.ok(corner.x - initial.x < 8, 'RTL uses the bottom-left corner');
    await page.mouse.move(corner.x + corner.width / 2, corner.y + corner.height / 2);
    await page.mouse.down();
    await page.mouse.move(corner.x - 40, corner.y + corner.height + 20, { steps: 4 });
    await page.mouse.up();
    const rtlSize = await modal.boundingBox();
    assert.ok(rtlSize.width > initial.width + 40);
    assert.ok(rtlSize.height > initial.height + 20);
    assert.ok(Math.abs(rtlSize.x + rtlSize.width - initial.x - initial.width) < 1);
    assert.ok(Math.abs(rtlSize.y - initial.y) < 1);
    await resize.press('ArrowLeft');
    const rtlKeyboardSize = await modal.boundingBox();
    assert.ok(rtlKeyboardSize.width > rtlSize.width);
    assert.ok(Math.abs(rtlKeyboardSize.x + rtlKeyboardSize.width - rtlSize.x - rtlSize.width) < 1);
    await city.fill('Applied city');
    await apply.click();
    await modal.waitFor({ state: 'hidden' });
    assert.equal(
      await form.evaluate((host) => host.rowChanges.at(-1).applicants[0].contact.city),
      'Applied city',
    );
  } finally {
    await remove(form);
    await page.setViewportSize(viewport);
  }
}

async function testLongDialogLabels(page, tag) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 540 });
  const form = await mount(page, tag, 'Dialog');
  const title = 'LongTranslatedDetailHeading'.repeat(5);
  const applyLabel = 'Apply updated application details'.repeat(4);
  const cancelLabel = 'Discard changes to this application'.repeat(4);
  try {
    await form.evaluate(
      (host, { title, applyLabel, cancelLabel }) => {
        host.translations = {
          en: {
            'collection.rowDetails': title,
            'composite.apply': applyLabel,
            'composite.cancel': cancelLabel,
          },
        };
        host.locale = 'en';
      },
      { title, applyLabel, cancelLabel },
    );
    const trigger = button(form, 1);
    await trigger.press('Enter');
    const modal = form.getByRole('dialog', { name: title, exact: true });
    await waitForFocus(modal);
    assert.equal(await modal.getByRole('heading').getAttribute('title'), title);
    const maximize = nativeDialogAction(modal, tag, 'Maximize');
    const close = nativeDialogAction(modal, tag, 'Close');
    const apply = nativeDialogAction(modal, tag, applyLabel);
    const cancel = nativeDialogAction(modal, tag, cancelLabel);
    const box = await modal.boundingBox();
    for (const [name, action] of [
      ['Maximize', maximize],
      ['Close', close],
      ['Apply', apply],
      ['Cancel', cancel],
    ]) {
      const bounds = await action.boundingBox();
      assert.ok(
        bounds.x >= box.x && bounds.x + bounds.width <= box.x + box.width,
        `${tag} keeps ${name} inside the dialog`,
      );
    }
    for (const action of [apply, cancel]) {
      const bounds = await action.locator('.jsonforms-detail-action-label').evaluate((label) => ({
        button: label.closest('button').getBoundingClientRect().toJSON(),
        text: label.getBoundingClientRect().toJSON(),
        display: getComputedStyle(label).display,
      }));
      assert.ok(
        bounds.text.left >= bounds.button.left && bounds.text.right <= bounds.button.right,
        `${tag} contains the visible label within its button: ${JSON.stringify(bounds)}`,
      );
    }
    await maximize.click();
    await nativeDialogAction(modal, tag, 'Restore').click();
    await notes(modal).fill('Discarded from the narrow dialog');
    await cancel.click();
    await waitForFocus(trigger);
    await trigger.press('Enter');
    await waitForFocus(modal);
    assert.equal(await notes(modal).inputValue(), data.applicants[0].notes);
    await notes(modal).fill('Saved from the narrow dialog');
    await apply.click();
    await expectChange(page, tag, 0, 'Saved from the narrow dialog');
    await waitForFocus(trigger);
  } finally {
    await remove(form);
    await page.setViewportSize(viewport);
  }
}

async function testVuetifyRowEditTooltip(page, tag) {
  const form = await mount(page, tag, 'Dialog');
  const label = 'Редактиране на ред 1';
  try {
    await form.evaluate((host) => {
      host.translations = {
        bg: { 'collection.editRowDetails': 'Редактиране на ред {index}' },
      };
      host.locale = 'bg';
    });
    const edit = form.getByRole('button', { name: label, exact: true });
    await edit.locator('.mdi-pencil').waitFor({ timeout: 5000 });
    const tooltip = form.locator('.v-tooltip .v-overlay__content').filter({ hasText: label });
    await edit.hover();
    await tooltip.waitFor({ timeout: 5000 });
    await page.mouse.move(0, 0);
    await tooltip.waitFor({ state: 'hidden', timeout: 5000 });
    await edit.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await waitForFocus(edit);
    await tooltip.waitFor({ timeout: 5000 });
  } finally {
    await remove(form);
  }
}

async function testPanel(page, tag) {
  const form = await mount(page, tag, 'Side panel');
  await form.getByText('Select an item to view details', { exact: true }).waitFor();
  await rows(form).first().getByRole('textbox').first().click();
  await pane(form, 1).waitFor();
  assert.equal(await rows(form).first().getAttribute('aria-current'), 'true');
  const divider = form.getByRole('separator', { name: 'Resize table and details' });
  assert.equal(await divider.getAttribute('aria-orientation'), 'vertical');
  await assertControlsTable(divider);
  await divider.press('ArrowRight');
  assert.equal(await divider.getAttribute('aria-valuenow'), '63');
  await notes(pane(form, 1)).fill('Updated in panel');
  await expectChange(page, tag, 0, 'Updated in panel');
  assert.equal(await divider.getAttribute('aria-valuenow'), '63');

  await swapFirstRows(form);
  await pane(form, 2).waitFor();
  assert.equal(await rows(form).nth(1).getAttribute('aria-current'), 'true');
  assert.equal(await notes(pane(form, 2)).inputValue(), 'Updated in panel');
  assert.equal(await divider.getAttribute('aria-valuenow'), '63');
  await swapFirstRows(form);
  await pane(form, 1).waitFor();

  await form
    .getByRole('button', { name: 'Hide details' })
    .and(form.locator(nativeButtons[tag]))
    .click();
  await pane(form, 1).waitFor({ state: 'hidden' });
  assert.equal(await rows(form).first().getAttribute('aria-current'), null);
  await rows(form).nth(1).getByRole('textbox').first().click();
  await pane(form, 2).waitFor({ state: 'hidden' });
  await form.getByRole('button', { name: 'Show details' }).click();
  await pane(form, 2).waitFor();
  await assertControlsTable(divider);
  assert.equal(await rows(form).nth(1).getAttribute('aria-current'), 'true');
  assert.equal(await divider.getAttribute('aria-valuenow'), '63');
  if (tag !== 'jsonforms-vue-antdv') await testResponsiveSplitter(page, form, divider, tag);
  await remove(form);

  const bottom = await mount(page, tag, 'Bottom panel', {
    rowDetail: {
      ...fixture.elements[2].elements[0].options.rowDetail,
      collapsed: true,
      resizable: false,
    },
  });
  await bottom.getByRole('button', { name: 'Show details' }).waitFor();
  await button(bottom, 1).click();
  await pane(bottom, 1).waitFor();
  assert.equal(
    await bottom.locator('.jsonforms-detail-frame[data-placement]').getAttribute('data-placement'),
    'bottom',
  );
  assert.equal(
    await bottom.getByRole('separator', { name: 'Resize table and details' }).count(),
    0,
  );
  await remove(bottom);

  const resizableBottom = await mount(page, tag, 'Bottom panel');
  const horizontal = resizableBottom.getByRole('separator', { name: 'Resize table and details' });
  await horizontal.waitFor();
  assert.equal(await horizontal.getAttribute('aria-orientation'), 'horizontal');
  await assertControlsTable(horizontal);
  assert.equal(await horizontal.getAttribute('aria-valuenow'), '60');
  const position = { x: 25, y: (await horizontal.boundingBox()).height / 2 };
  await horizontal.hover({ position });
  const bounds = await horizontal.boundingBox();
  await page.mouse.down();
  await page.mouse.move(bounds.x + position.x, bounds.y + position.y + 18, { steps: 4 });
  await page.mouse.up();
  assert.ok(Number(await horizontal.getAttribute('aria-valuenow')) > 60);
  await remove(resizableBottom);
}

async function assertControlsTable(separator) {
  assert.equal(
    await separator.evaluate((element) => {
      const id = element.getAttribute('aria-controls');
      const table = id && element.getRootNode().getElementById(id);
      return Boolean(table && table.classList.contains('jsonforms-detail-table-region'));
    }),
    true,
  );
}

async function testResponsiveSplitter(page, form, divider, tag) {
  const splitter =
    tag === 'jsonforms-vue-vuetify' ? '.splitpanes.v-splitpanes' : '[data-panel-group]';
  assert.equal(await form.locator('.jsonforms-detail-frame').locator(splitter).count(), 1);
  await form.evaluate((el) => (el.rtl = true));
  await divider.press('ArrowLeft');
  assert.equal(await divider.getAttribute('aria-valuenow'), '66');
  await divider.press('End');
  assert.equal(await divider.getAttribute('aria-valuenow'), '75');
  await divider.press('Home');
  assert.equal(await divider.getAttribute('aria-valuenow'), '25');

  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 420, height: 850 });
  try {
    const frame = form.locator('.jsonforms-detail-frame[data-placement="bottom"]');
    await frame.waitFor();
    assert.equal(await divider.getAttribute('aria-orientation'), 'horizontal');
    const width = await frame.evaluate((el) => el.getBoundingClientRect().width);
    assert.ok(width <= 420, `Compact detail frame fits the viewport, measured ${width}px`);
    const table = frame.locator('.jsonforms-detail-table-region');
    assert.equal(await table.evaluate((el) => getComputedStyle(el).overflow), 'auto');
    assert.equal(await divider.getAttribute('aria-valuenow'), '25');
    await divider.press('ArrowDown');
    assert.equal(await divider.getAttribute('aria-valuenow'), '28');
    await pane(form, 2).waitFor();
  } finally {
    await page.setViewportSize(viewport);
  }
}

async function testReadonly(page, tag) {
  const form = await mount(page, tag, 'Dialog', {}, true);
  const modal = await open(form, 1);
  assert.equal(await modal.getByRole('button', { name: 'Apply', exact: true }).count(), 0);
  assert.equal(await notes(modal).isEditable(), false);
  await modal.getByRole('button', { name: 'Close', exact: true }).click();
  await modal.waitFor({ state: 'hidden' });
  await remove(form);
}

async function testLiveTablePermissions(page, tag) {
  const ui = fixture.elements.find(({ label }) => label === 'Dialog').elements[0];
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema: { ...ui, options: { ...ui.options, showSortButtons: true } },
    config: { ...config, separateReadonlyFromDisabled: true },
    data,
  });
  const add = form.getByRole('button', { name: /^Add to .* button$/ });
  const firstRow = rows(form).first();
  const move = firstRow.getByRole('button', { name: 'Move item down', exact: true });
  const deletion = tableRowDelete(form, firstRow, tag);
  try {
    await move.waitFor();
    await selectTableRow(firstRow, tag);
    assert.ok(await move.isEnabled());
    assert.ok(await deletion.isEnabled());
    await form.evaluate((element) => (element.readonly = true));
    await move.waitFor({ state: 'hidden' });
    await deletion.waitFor({ state: 'hidden' });
    assert.ok(await add.isDisabled());

    const modal = await open(form, 1);
    assert.equal(await notes(modal).inputValue(), data.applicants[0].notes);
    assert.equal(await notes(modal).isEditable(), false);
    await modal.getByRole('button', { name: 'Close', exact: true }).press('Enter');
    await modal.waitFor({ state: 'hidden' });
    await waitForFocus(button(form, 1));
    assert.deepEqual(await form.evaluate((element) => element.latestData), data);

    await form.evaluate((element) => (element.readonly = false));
    await move.waitFor();
    await selectTableRow(firstRow, tag);
    assert.ok(await move.isEnabled());
    assert.ok(await deletion.isEnabled());
    assert.ok(await add.isEnabled());
  } finally {
    await remove(form);
  }
}

async function testDetailReadonlyPrecedence(page, tag) {
  const ui = fixture.elements.find(({ label }) => label === 'Dialog').elements[0];
  const form = await mountTemplateForm(page, tag, {
    schema: {
      ...schema,
      properties: {
        ...schema.properties,
        applicants: { ...schema.properties.applicants, readOnly: true },
      },
    },
    uischema: {
      ...ui,
      options: {
        ...ui.options,
        readonly: false,
        rowDetail: {
          ...ui.options.rowDetail,
          detail: {
            type: 'Control',
            scope: '#/properties/notes',
            options: { multi: true, readonly: false },
          },
        },
      },
    },
    config: { ...config, separateReadonlyFromDisabled: true },
    data,
  });
  try {
    const modal = await open(form, 1);
    const field = notes(modal);
    await field.fill('Private draft');
    await modal.getByRole('button', { name: 'Apply', exact: true }).waitFor();
    await form.evaluate((element) => {
      const current = element.latestData;
      const [first, ...rest] = current.applicants;
      element.data = { ...current, applicants: [{ ...first, notes: 'Host replacement' }, ...rest] };
    });
    await modal.getByText('This row changed.', { exact: false }).waitFor();
    await field.and(modal.locator('[readonly]')).waitFor();
    assert.equal(await field.isEditable(), false);
    assert.equal(
      await modal.getByRole('button', { name: 'Apply', exact: true }).isDisabled(),
      true,
    );
    await modal.getByRole('button', { name: 'Cancel', exact: true }).click();
    await modal.waitFor({ state: 'hidden' });
    await open(form, 1);
    assert.equal(await field.inputValue(), 'Host replacement');
    await field.fill('Applied after reopening');
    await modal.getByRole('button', { name: 'Apply', exact: true }).click();
    await modal.waitFor({ state: 'hidden' });
    assert.equal(
      await form.evaluate((element) => element.latestData.applicants[0].notes),
      'Applied after reopening',
    );
  } finally {
    await remove(form);
  }
}

async function testGrid(page, tag) {
  const form = await mount(page, tag, 'AG Grid: Side panel');
  await page.waitForFunction((tag) => [...document.querySelectorAll(tag)].at(-1).detailGrid, tag);
  const row = form.locator('.ag-center-cols-container [row-index="0"]');
  await row.locator('[col-id="name"] input').click();
  await pane(form, 1).waitFor();
  const divider = form.getByRole('separator', { name: 'Resize table and details' });
  await divider.press('ArrowRight');
  assert.equal(await divider.getAttribute('aria-valuenow'), '63');
  await row.and(form.locator('[aria-current="true"]')).waitFor();
  assert.deepEqual(await form.evaluate((el) => el.detailGrid.getSelectedRows()), []);
  await form.evaluate((el) => el.detailGrid.getDisplayedRowAtIndex(1).setSelected(true));
  await pane(form, 1).waitFor();
  await form.evaluate((el) =>
    el.detailGrid.applyColumnState({ state: [{ colId: 'name', sort: 'desc' }] }),
  );
  await pane(form, 1).waitFor();
  assert.equal(await notes(pane(form, 1)).inputValue(), data.applicants[0].notes);
  await notes(pane(form, 1)).fill('Grid detail on original row');
  await expectChange(page, tag, 0, 'Grid detail on original row');
  assert.equal(await divider.getAttribute('aria-valuenow'), '63');
  await form.evaluate((el) =>
    el.detailGrid.setGridOption('quickFilterText', 'applicant12@example.com'),
  );
  await form.getByRole('button', { name: 'Go to first filtered error' }).waitFor();
  await form.getByRole('button', { name: 'Go to first filtered error' }).press('Enter');
  await pane(form, 7).waitFor();
  assert.equal(await notes(pane(form, 7)).inputValue(), '');
  assert.equal(
    await form.evaluate((el) => el.detailGrid.getGridOption('quickFilterText')),
    'applicant12@example.com',
  );
  assert.equal(
    await form.evaluate((el) => el.detailGrid.getSelectedRows()[0].name),
    'Applicant 02',
  );
  await remove(form);

  const gridDialog = await mount(page, tag, 'AG Grid: Dialog');
  await button(gridDialog, 1).and(gridDialog.locator(nativeButtons[tag])).waitFor();
  const modal = await open(gridDialog, 1);
  await notes(modal).fill('Staged grid dialog');
  await modal.getByRole('button', { name: 'Apply', exact: true }).click();
  await expectChange(page, tag, 0, 'Staged grid dialog');
  await remove(gridDialog);
}

export async function testGridDetailToggle(page, tag) {
  const form = await mount(page, tag, 'AG Grid: Side panel');
  const currentRow = form.locator('.ag-row[aria-current="true"]');
  try {
    await button(form, 1).press('Enter');
    await pane(form, 1).waitFor();
    await currentRow.first().waitFor();
    if (tag.endsWith('-vuetify')) {
      await form.evaluate((el) => {
        el.translations = {
          bg: {
            'collection.hideDetails': 'Скрий подробностите',
            'collection.showDetails': 'Покажи подробностите',
          },
        };
        el.locale = 'bg';
      });
      const hide = form.getByRole('button', { name: 'Скрий подробностите', exact: true });
      await hide.locator('.mdi-eye-off').waitFor({ timeout: 5000 });
      assert.equal(await hide.getAttribute('aria-expanded'), 'true');
      await hide.hover();
      await form
        .locator('.v-tooltip .v-overlay__content')
        .filter({ hasText: 'Скрий подробностите' })
        .waitFor({ timeout: 5000 });
      await hide.press('Enter');
      await pane(form, 1).waitFor({ state: 'hidden' });
      await currentRow.first().waitFor({ state: 'detached' });
      const show = form.getByRole('button', { name: 'Покажи подробностите', exact: true });
      await show.locator('.mdi-eye').waitFor();
      assert.equal(await show.getAttribute('aria-expanded'), 'false');
      await waitForFocus(show);
      await show.hover();
      await form
        .locator('.v-tooltip .v-overlay__content')
        .filter({ hasText: 'Покажи подробностите' })
        .waitFor({ timeout: 5000 });
      await show.press('Enter');
      await pane(form, 1).waitFor();
      await currentRow.first().waitFor();
      await button(form, 1).locator('.mdi-pencil').waitFor({ timeout: 5000 });
    }
    await form.evaluate((el) => {
      const options = { ...el.uischema.options };
      delete options.rowDetail;
      el.uischema = { ...el.uischema, options };
    });
    await pane(form, 1).waitFor({ state: 'hidden' });
    await form.locator('.ag-center-cols-container [row-index="0"]').waitFor();
    await currentRow.first().waitFor({ state: 'detached' });
    assert.equal(await form.locator('.jsonforms-detail-current-row').count(), 0);
  } finally {
    await remove(form);
  }
}

async function testRowDetailIdentity(page, tag, grid = false) {
  const form = await mount(page, tag, grid ? 'AG Grid: Dialog' : 'Dialog');
  const target = data.applicants[0];
  const neighbor = data.applicants[1];
  let modal = await open(form, 1);
  await notes(modal).fill('Draft follows moved applicant');
  await swapFirstRows(form);
  await expectChange(page, tag, 1, target.notes);
  modal = dialog(form, 2);
  await modal.waitFor();
  assert.equal(await notes(modal).inputValue(), 'Draft follows moved applicant');
  assert.equal(await modal.getByRole('button', { name: 'Apply' }).isEnabled(), true);
  await modal.getByRole('button', { name: 'Apply' }).click();
  await modal.waitFor({ state: 'hidden' });
  await expectChange(page, tag, 1, 'Draft follows moved applicant');
  assert.equal(
    await form.evaluate((el) => el.rowChanges.at(-1).applicants[0].notes),
    neighbor.notes,
  );
  await waitForFocus(button(form, 2));

  const replacement = await open(form, 2);
  await notes(replacement).fill('Never publish this draft');
  await swapFirstRows(form, true);
  await replacement.getByRole('status').waitFor();
  assert.equal(await replacement.getByRole('button', { name: 'Apply' }).isDisabled(), true);
  await replacement.getByRole('button', { name: 'Cancel', exact: true }).click();
  await replacement.waitFor({ state: 'hidden' });
  await expectChange(page, tag, 0, 'Draft follows moved applicant');
  const frame = form.locator('.jsonforms-detail-frame');
  await waitForFocus(frame);
  await remove(form);
}

export async function testEqualGridRows(page, tag) {
  const form = await mount(page, tag, 'AG Grid: Dialog');
  const host = await form.elementHandle();
  try {
    await page.waitForFunction((el) => el.detailGrid, host);
    await form.evaluate((el) => {
      const row = el.rowChanges.at(-1).applicants[0];
      el.data = { applicants: [{ ...row }, { ...row }] };
    });
    await page.waitForFunction((el) => el.detailGrid.getDisplayedRowCount() === 2, host);
    const id = await form.evaluate((el) => {
      const row = el.detailGrid.getDisplayedRowAtIndex(0);
      row.setSelected(true);
      return row.id;
    });
    await form
      .locator(`.ag-pinned-right-cols-container [row-id="${id}"]`)
      .getByRole('button', { name: 'Edit details for row 1', exact: true })
      .press('Enter');
    const modal = dialog(form, 1);
    await modal.waitFor();
    await notes(modal).fill('Draft for the retained row');
    await swapFirstRows(form);
    const moved = dialog(form, 2);
    await moved.waitFor();
    assert.equal(await notes(moved).inputValue(), 'Draft for the retained row');
    await moved.getByRole('button', { name: 'Apply', exact: true }).click();
    await moved.waitFor({ state: 'hidden' });
    await expectChange(page, tag, 1, 'Draft for the retained row');
    await page.waitForFunction(
      (el) => el.detailGrid.getDisplayedRowAtIndex(1).data.notes === 'Draft for the retained row',
      host,
    );
    assert.deepEqual(
      await form.evaluate((el) => el.detailGrid.getSelectedNodes().map(({ id }) => id)),
      [id],
    );
    assert.equal(
      await form.evaluate((el) => el.rowChanges.at(-1).applicants[0].notes),
      data.applicants[0].notes,
    );

    await form.evaluate((el) => {
      const [first, selected] = el.rowChanges.at(-1).applicants;
      el.previousGridRow = el.detailGrid.getDisplayedRowAtIndex(1).data;
      el.data = { applicants: [first, { ...selected }] };
    });
    await page.waitForFunction(
      (el) => el.detailGrid.getDisplayedRowAtIndex(1).data !== el.previousGridRow,
      host,
    );
    assert.deepEqual(await form.evaluate((el) => el.detailGrid.getSelectedNodes()), []);
  } finally {
    await host.dispose();
    await remove(form);
  }
}

export async function testTableRowDetails(page, tag) {
  await testDialog(page, tag);
  await testLongDialogLabels(page, tag);
  await testCellDialogGeometry(page, tag);
  await testRowDetailIdentity(page, tag);
  await testPanel(page, tag);
  await testReadonly(page, tag);
  await testLiveTablePermissions(page, tag);
  await testDetailReadonlyPrecedence(page, tag);
  await testObjectRowRemoval(page, tag);
  await testScalarRowRemoval(page, tag);
  if (tag === 'jsonforms-vue-vuetify') {
    await testVuetifyBulkRowRemoval(page, tag);
    await testVuetifyRowEditTooltip(page, tag);
    await testGrid(page, tag);
    await testGridDetailToggle(page, tag);
    await testCellDialogGeometry(page, tag, true);
    await testRowDetailIdentity(page, tag, true);
    await testEqualGridRows(page, tag);
  }
}

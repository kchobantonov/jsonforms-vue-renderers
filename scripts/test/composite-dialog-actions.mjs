import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { finishComposition, startComposition } from './text.mjs';
import data from '@chobantonov/jsonforms-extended-spec/examples/array-controls/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/array-controls/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/array-controls/uischema.json' with { type: 'json' };

const staffControls = uischema.elements
  .find(({ type }) => type === 'Categorization')
  .elements.flatMap(({ elements }) => elements)
  .filter(({ scope }) => scope === '#/properties/staff');

async function mount(page, tag, { grid, ...overrides } = {}) {
  const control = staffControls.find(({ options }) =>
    grid ? options.variant === 'ag-grid' : options.table === true,
  );
  await page.evaluate(
    ({ tag, schema, data, control, overrides, grid }) => {
      const element = Object.assign(document.createElement(tag), {
        schema,
        data,
        uischema: control,
        ...overrides,
      });
      if (grid) {
        element.uischema.options.agGridOptions.onFirstDataRendered = ({ api }) => {
          api.ensureColumnVisible('phoneNumbers');
        };
      }
      element.changes = [];
      element.addEventListener('change', ({ detail }) => {
        element.changes.push((Array.isArray(detail) ? detail[0] : detail).data);
      });
      document.body.append(element);
    },
    { tag, schema, data, control, overrides, grid },
  );
  const form = page.locator(tag).last();
  await form.evaluate(
    (element) =>
      element.changes.length ||
      new Promise((done) => {
        element.addEventListener('change', () => done(true), { once: true });
      }),
  );
  return form;
}

const button = (root, name) => root.getByRole('button', { name, exact: true });
const action = (dialog, name) => button(dialog.locator(':scope > footer'), name);
const nativeButtons = {
  'jsonforms-vue-antdv': 'button.ant-btn',
  'jsonforms-vue-shadcn': 'button[data-slot="button"]',
  'jsonforms-vue-vuetify': 'button.v-btn',
};
const detailHintSelectors = {
  'jsonforms-vue-antdv': '.ant-tooltip-inner',
  'jsonforms-vue-shadcn': '[data-slot="tooltip-content"]',
  'jsonforms-vue-vuetify': '.v-tooltip .v-overlay__content',
};
const destructiveButtons = {
  'jsonforms-vue-antdv': '.ant-btn-dangerous',
  'jsonforms-vue-shadcn': '.jsonforms-shadcn-button-danger',
  'jsonforms-vue-vuetify': '.text-error',
};
const confirmation = (form) => form.getByRole('dialog', { name: 'Delete this value?' });
const changes = (form) => form.evaluate((element) => element.changes);
const cleanup = (form) => form.evaluate((element) => element.remove());

async function assertHintInsideDialog(dialog, hint) {
  const handle = await hint.elementHandle();
  try {
    await dialog.page().waitForFunction(
      (element) => {
        const frame = element.closest('dialog')?.getBoundingClientRect();
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return (
          frame &&
          left >= frame.left - 1 &&
          right <= frame.right + 1 &&
          top >= frame.top - 1 &&
          bottom <= frame.bottom + 1
        );
      },
      handle,
      { timeout: 3000 },
    );
  } catch (error) {
    const bounds = await hint.evaluate((element) => ({
      hint: element.getBoundingClientRect().toJSON(),
      dialog: element.closest('dialog')?.getBoundingClientRect().toJSON(),
    }));
    throw new Error(`Dialog tooltip outside the dialog: ${JSON.stringify(bounds)}`, {
      cause: error,
    });
  } finally {
    await handle.dispose();
  }
}

export async function assertDialogActionHint(dialog, tag, message) {
  const hint = dialog.locator(detailHintSelectors[tag]).filter({ hasText: message });
  await hint.waitFor({ timeout: 5000 });
  await assertHintInsideDialog(dialog, hint);
  const { background, foreground, scheme } = await hint.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      background: style.backgroundColor,
      foreground: style.color,
      scheme: style.colorScheme,
    };
  });
  assert.notEqual(background, 'rgba(0, 0, 0, 0)');
  assert.notEqual(background, foreground);
  return scheme;
}

async function open(form, label) {
  await button(form, `Edit ${label}`).first().press('Enter');
  const dialog = form.getByRole('dialog', { name: `Edit ${label}` });
  await dialog.waitFor();
  return dialog;
}

async function testPublishedCancel(page, tag, grid) {
  const { input, expected } = behavior.find(({ id }) => id === 'dialog-cancel');
  const { edit } = input.actions.find((action) => typeof action === 'object');
  const form = await mount(page, tag, {
    grid,
    data: { staff: [{ ...data.staff[0], address: input.data }] },
  });
  const before = await changes(form);
  try {
    const dialog = await open(form, 'Address');
    for (const name of ['Cancel', 'Apply']) {
      await action(dialog, name).and(dialog.locator(nativeButtons[tag])).waitFor();
    }
    const city = dialog.getByRole('textbox', { name: 'City', exact: true });
    assert.equal(await city.inputValue(), input.data.city);
    await city.fill(edit.city);
    await city.press('Tab');
    assert.equal(await city.inputValue(), edit.city);
    assert.deepEqual(await changes(form), before);
    await action(dialog, 'Cancel').click();
    await dialog.waitFor({ state: 'hidden' });
    const after = await changes(form);
    assert.equal(after.length - before.length, expected.changes);
    assert.deepEqual(after.at(-1).staff[0].address, expected.data);
    await open(form, 'Address');
    assert.equal(await city.inputValue(), expected.data.city);
    await action(dialog, 'Cancel').click();
  } finally {
    await cleanup(form);
  }
}

async function testReadonlyTransition(page, tag, grid) {
  const form = await mount(page, tag, {
    grid,
    config: { separateReadonlyFromDisabled: true },
    data: { staff: [data.staff[0]] },
  });
  const before = await changes(form);
  const trigger = button(form, 'Edit Address');
  const focus = page.locator(':focus');
  try {
    await form.evaluate((element) => {
      element.addEventListener('validity-change', ({ detail }) => {
        element.validity = Array.isArray(detail) ? detail[0] : detail;
      });
    });
    const dialog = await open(form, 'Address');
    const city = dialog.getByRole('textbox', { name: 'City', exact: true });
    await city.fill('Draft before locking');
    await city.press('Tab');
    await form.evaluate((element) => (element.readonly = true));
    await dialog.waitFor({ state: 'detached', timeout: 5000 });
    await trigger.and(focus).waitFor({ timeout: 5000 });
    assert.deepEqual(await changes(form), before);

    await open(form, 'Address');
    assert.equal(await city.inputValue(), data.staff[0].address.city);
    assert.equal(await city.isEditable(), false);
    assert.equal(await action(dialog, 'Apply').count(), 0);
    assert.equal(await form.evaluate((element) => element.validity.pending), false);
    await action(dialog, 'Cancel').press('Enter');
    await dialog.waitFor({ state: 'detached' });
    await trigger.and(focus).waitFor({ timeout: 5000 });
    assert.deepEqual(await changes(form), before);
  } finally {
    await cleanup(form);
  }
}

async function testClear(page, tag, grid) {
  const form = await mount(page, tag, { grid });
  const before = await changes(form);
  const dialog = await open(form, 'Phone numbers');
  const clear = action(dialog, 'Clear').and(dialog.locator(nativeButtons[tag]));
  assert.equal(await action(dialog, 'Remove').count(), 0);
  const cancel = action(dialog, 'Cancel');
  await cancel.hover();
  await clear.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const hints = dialog.locator(detailHintSelectors[tag]);
  const tooltip = hints.filter({ hasText: 'Clear contents, keeping the object or array.' });
  await tooltip.waitFor({ timeout: 5000 });
  await assertHintInsideDialog(dialog, tooltip);
  assert.match(await tooltip.textContent(), /Clear contents, keeping the object or array\./);
  assert.equal(
    await clear.getAttribute('aria-description'),
    'Clear contents, keeping the object or array.',
  );
  await page.keyboard.press('Tab');
  await tooltip.waitFor({ state: 'hidden', timeout: 5000 });
  await cancel.blur();
  await clear.hover();
  await tooltip.waitFor();
  await hints.filter({ hasText: 'Discard changes' }).waitFor({ state: 'hidden', timeout: 5000 });
  assert.equal(await hints.filter({ visible: true }).count(), 1);
  await clear.click();
  const confirm = confirmation(form);
  await confirm.waitFor();
  assert.equal(await dialog.locator('[data-primary]').isDisabled(), true);
  await button(confirm, 'Confirm').click();
  assert.equal(await clear.isDisabled(), true);
  await action(dialog, 'Cancel').press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual(await changes(form), before);

  await open(form, 'Phone numbers');
  await clear.click();
  await button(confirm, 'Confirm').click();
  assert.deepEqual(await changes(form), before);
  const after = await applySingleChange(dialog, form, before);
  assert.deepEqual(after.at(-1).staff[0], { ...before.at(-1).staff[0], phoneNumbers: [] });
  await cleanup(form);
}

async function applySingleChange(dialog, form, before) {
  await action(dialog, 'Apply').click();
  await dialog.waitFor({ state: 'hidden' });
  const after = await changes(form);
  assert.equal(after.length, before.length + 1);
  return after;
}

async function testRemove(page, tag) {
  const control = staffControls.find(({ options }) => options.table);
  const address = control.options.cells.address;
  const form = await mount(page, tag, {
    data: { staff: [data.staff[0]] },
    config: { showEmptyButton: true, showRemoveButton: true },
    translations: {
      en: {
        'address.unset': 'Unset address',
        'composite.removeTooltip': 'Remove the saved address.',
      },
    },
    uischema: {
      ...control,
      options: {
        ...control.options,
        cells: {
          ...control.options.cells,
          address: { ...address, showEmptyButton: false, removeLabel: 'address.unset' },
        },
      },
    },
  });
  const before = await changes(form);
  const dialog = await open(form, 'Address');
  assert.equal(await action(dialog, 'Clear').count(), 0);
  const unset = action(dialog, 'Unset address').and(
    dialog.locator(nativeButtons[tag] + destructiveButtons[tag]),
  );
  assert.equal(await unset.getAttribute('data-destructive'), '');
  assert.equal(await unset.getAttribute('aria-description'), 'Remove the saved address.');
  await unset.hover();
  await assertDialogActionHint(dialog, tag, 'Remove the saved address.');
  await unset.click();
  const confirm = confirmation(form);
  await button(confirm, 'Cancel').click();
  assert.equal(await unset.isEnabled(), true);
  await unset.click();
  await button(confirm, 'Confirm').click();
  await unset.waitFor({ state: 'hidden' });
  assert.deepEqual(await changes(form), before);
  await action(dialog, 'Cancel').click();
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual(await changes(form), before);

  await open(form, 'Address');
  await unset.click();
  await button(confirm, 'Confirm').click();
  const after = await applySingleChange(dialog, form, before);
  const { address: removed, ...remaining } = before.at(-1).staff[0];
  assert.deepEqual(removed, data.staff[0].address);
  assert.deepEqual(after.at(-1).staff, [remaining]);
  await cleanup(form);
}

async function testPendingDraft(page, tag) {
  const form = await mount(page, tag, {
    data: { staff: [data.staff[0]] },
    config: { jsonformsExtended: { confirmation: { default: 'never' } } },
  });
  const before = await changes(form);
  const dialog = await open(form, 'Address');
  const street = dialog.getByRole('textbox', { name: 'Street' });
  await startComposition(street, 'Pending street');
  await action(dialog, 'Apply').click();
  await dialog.waitFor();
  assert.deepEqual(await changes(form), before);
  await action(dialog, 'Clear').click();
  assert.equal(await confirmation(form).count(), 0);
  await finishComposition(street, 'Late street');
  assert.equal(await street.inputValue(), '');
  await action(dialog, 'Apply').click();
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual((await changes(form)).at(-1).staff[0].address, {});
  await cleanup(form);
}

async function testRestrictions(page, tag) {
  const row = schema.properties.staff.items;
  const control = staffControls.find(({ options }) => options.table);
  const form = await mount(page, tag, {
    data: { staff: [{ name: 'Ada', phoneNumbers: ['123'] }] },
    config: { showEmptyButton: true, showRemoveButton: true },
    schema: {
      ...schema,
      properties: {
        ...schema.properties,
        staff: {
          ...schema.properties.staff,
          items: {
            ...row,
            minProperties: 2,
            properties: {
              ...row.properties,
              phoneNumbers: { ...row.properties.phoneNumbers, minItems: 1 },
            },
          },
        },
      },
    },
    uischema: {
      ...control,
      options: {
        ...control.options,
        columnDefs: [{ field: 'phoneNumbers' }],
        cells: { phoneNumbers: { detail: control.options.cells.phoneNumbers.detail } },
      },
    },
  });
  const before = await changes(form);
  const dialog = await open(form, 'Phone numbers');
  assert.equal(await action(dialog, 'Clear').isDisabled(), true);
  assert.equal(await action(dialog, 'Remove').count(), 0);
  await action(dialog, 'Apply').click();
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual(await changes(form), before);
  await cleanup(form);
}

const objectTable = (scope, field, detail) => ({
  type: 'Control',
  scope,
  options: { table: true, columnDefs: [{ field }], cells: { [field]: { detail } } },
});
const nestedLayout = objectTable('#/properties/channels', 'address', {
  type: 'Control',
  scope: '#/properties/street',
});
const nestedTable = objectTable('#/properties/rows', 'card', nestedLayout);
const nestedSchema = {
  type: 'object',
  $defs: { street: { type: 'string' } },
  properties: {
    rows: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          card: {
            title: 'Card',
            type: 'object',
            properties: {
              channels: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    address: {
                      title: 'Address',
                      type: 'object',
                      properties: { street: { $ref: '#/$defs/street' } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};
const nestedData = (street) => ({ rows: [{ card: { channels: [{ address: { street } }] } }] });

async function testNestedDraft(page, tag, grid = false) {
  const form = await mount(page, tag, {
    data: nestedData('Original street'),
    schema: nestedSchema,
    uischema: grid
      ? { ...nestedTable, options: { ...nestedTable.options, variant: 'ag-grid' } }
      : nestedTable,
  });
  const before = await changes(form);
  const outer = form.getByRole('dialog', { name: 'Edit Card', exact: true });
  const inner = outer.getByRole('dialog', { name: 'Edit Address', exact: true });
  const editor = inner.getByRole('textbox', { name: 'Street' });
  const outerTrigger = button(form, 'Edit Card');
  const innerTrigger = button(outer, 'Edit Address');
  const focused = page.locator(':focus');
  try {
    if (grid) await form.locator('.ag-root').waitFor();
    await open(form, 'Card');
    await open(outer, 'Address');
    await editor.fill('Inner draft');
    await action(inner, 'Apply').click();
    await inner.waitFor({ state: 'detached' });
    await innerTrigger.and(focused).waitFor();
    assert.deepEqual(await changes(form), before);
    await open(outer, 'Address');
    assert.equal(await editor.inputValue(), 'Inner draft');
    await editor.fill('Discard inner change');
    await editor.press('Escape');
    await inner.waitFor({ state: 'detached' });
    await outer.waitFor();
    await outer.press('Escape');
    await outer.waitFor({ state: 'detached' });
    await outerTrigger.and(focused).waitFor();
    assert.deepEqual(await changes(form), before);

    await open(form, 'Card');
    await open(outer, 'Address');
    assert.equal(await editor.inputValue(), 'Original street');
    await editor.fill('Commit nested change');
    await action(inner, 'Apply').click();
    await inner.waitFor({ state: 'detached' });
    await action(outer, 'Apply').click();
    await outer.waitFor({ state: 'detached' });
    await outerTrigger.and(focused).waitFor();
    assert.deepEqual(await changes(form), [...before, nestedData('Commit nested change')]);
  } finally {
    await cleanup(form);
  }
}

async function testBackdropAndSchemaChanges(page, tag) {
  const form = await mount(page, tag, {
    data: nestedData('Original street'),
    schema: nestedSchema,
    uischema: nestedTable,
  });
  const before = await changes(form);
  const trigger = button(form, 'Edit Card');
  const focused = page.locator(':focus');
  try {
    const dialog = await open(form, 'Card');
    let inner = await open(dialog, 'Address');
    await inner.getByRole('textbox', { name: 'Street' }).fill('Discarded by backdrop');
    await action(inner, 'Apply').click();
    await inner.waitFor({ state: 'detached' });
    const heading = await dialog.getByRole('heading').boundingBox();
    await page.mouse.move(heading.x + 8, heading.y + 8);
    await page.mouse.down();
    await page.mouse.move(2, 2);
    await page.mouse.up();
    await dialog.waitFor();
    await page.mouse.click(2, 2);
    await dialog.waitFor({ state: 'detached' });
    await trigger.and(focused).waitFor();
    assert.deepEqual(await changes(form), before);

    await open(form, 'Card');
    inner = await open(dialog, 'Address');
    assert.equal(
      await inner.getByRole('textbox', { name: 'Street' }).inputValue(),
      'Original street',
    );
    await inner.getByRole('textbox', { name: 'Street' }).press('Escape');
    await inner.waitFor({ state: 'detached' });
    await form.evaluate((el) => {
      el.schema = { ...el.schema, $defs: { street: { type: 'string', minLength: 2 } } };
    });
    await dialog.getByRole('status').filter({ hasText: 'This value changed.' }).waitFor();
    assert.ok(await action(dialog, 'Apply').isDisabled());
    await button(dialog, 'Close').click();
    await dialog.waitFor({ state: 'detached' });
    assert.ok(
      (await changes(form)).every(
        (entry) => entry.rows[0].card.channels[0].address.street === 'Original street',
      ),
    );

    await open(form, 'Card');
    await form.evaluate((el, data) => {
      el.data = data;
    }, nestedData('Changed by host'));
    await dialog.getByRole('status').filter({ hasText: 'This value changed.' }).waitFor();
    assert.ok(await action(dialog, 'Apply').isDisabled());
    await button(dialog, 'Close').click();
    assert.deepEqual((await changes(form)).at(-1), nestedData('Changed by host'));
  } finally {
    await cleanup(form);
  }
}

async function testSharedCellAfterRowMove(page, tag) {
  const form = await mount(page, tag, { data: { staff: data.staff.slice(0, 2) } });
  const changeRows = (operation) =>
    form.evaluate(async (element, operation) => {
      const {
        staff: [first, second],
      } = element.changes.at(-1);
      const updated = new Promise((done) => {
        element.addEventListener('change', () => done(element.changes.at(-1).staff), {
          once: true,
        });
      });
      switch (operation) {
        case 'share':
          element.data = { staff: [first, { ...second, address: first.address }] };
          break;
        case 'rename':
          element.data = { staff: [first, { ...second, name: 'Updated elsewhere' }] };
          break;
        case 'swap':
          element.data = { staff: [second, first] };
          break;
      }
      const rows = await updated;
      if (rows[0].address !== rows[1].address) throw new Error('Fixture must share the address');
      return rows;
    }, operation);
  try {
    const [first, second] = await changeRows('share');
    const dialog = await open(form, 'Address');
    const city = dialog.getByRole('textbox', { name: 'City', exact: true });
    await city.fill('Draft city');
    await changeRows('rename');
    assert.equal(await action(dialog, 'Apply').isEnabled(), true);
    const swapped = await changeRows('swap');
    await dialog.getByRole('status').filter({ hasText: 'This value changed.' }).waitFor();
    assert.equal(await action(dialog, 'Apply').isDisabled(), true);
    await action(dialog, 'Cancel').click();
    await dialog.waitFor({ state: 'detached' });
    assert.deepEqual(swapped, [{ ...second, name: 'Updated elsewhere' }, first]);
    assert.deepEqual((await changes(form)).at(-1).staff, swapped);

    await button(form, 'Remove Address').first().press('Enter');
    const confirm = confirmation(form);
    await confirm.waitFor();
    const restored = await changeRows('swap');
    await confirm.waitFor({ state: 'detached' });
    assert.deepEqual((await changes(form)).at(-1).staff, restored);
  } finally {
    await cleanup(form);
  }
}

async function testDialogTheme(page, tag) {
  const viewport = page.viewportSize();
  const vuetify = tag === 'jsonforms-vue-vuetify';
  const form = await mount(page, tag, {
    data: { staff: [data.staff[0]] },
    mode: 'light',
    ...(vuetify && {
      vuetifyOptions: {
        theme: {
          defaultTheme: 'berry',
          themes: {
            berry: { dark: false, colors: { surface: '#fcf2eb', 'on-surface': '#252122' } },
            berryDark: { dark: true, colors: { surface: '#242735', 'on-surface': '#f8fafc' } },
          },
        },
      },
    }),
  });
  try {
    await page.setViewportSize({ width: 390, height: 600 });
    const dialog = await open(form, 'Address');
    const street = dialog.getByRole('textbox', { name: 'Street' });
    const before = await changes(form);
    const palette = () =>
      dialog.evaluate((element) => {
        const css = getComputedStyle(element);
        return {
          background: css.backgroundColor,
          foreground: css.color,
        };
      });
    const light = await palette();
    assert.ok(light.background !== light.foreground);
    if (vuetify) assert.equal(light.background, 'rgb(252, 242, 235)');
    await street.fill('Keep this draft across mode changes');
    await form.evaluate((el) => {
      el.mode = 'dark';
    });
    const element = await dialog.elementHandle();
    try {
      await page.waitForFunction((dialog) => {
        const css = getComputedStyle(dialog);
        const channels = (value) => value.match(/\d+/g).slice(0, 3).map(Number);
        return (
          channels(css.backgroundColor).every((value) => value < 80) &&
          channels(css.color).every((value) => value > 180)
        );
      }, element);
    } finally {
      await element.dispose();
    }
    const dark = await palette();
    if (vuetify)
      assert.deepEqual(
        [dark.background, dark.foreground],
        ['rgb(36, 39, 53)', 'rgb(248, 250, 252)'],
      );
    await button(dialog, 'Maximize').click();
    assert.deepEqual(await palette(), dark);
    const apply = action(dialog, 'Apply');
    await apply.hover();
    const hintScheme = await assertDialogActionHint(dialog, tag, 'Apply changes');
    assert.equal(hintScheme, 'dark');
    assert.equal(await street.inputValue(), 'Keep this draft across mode changes');
    await action(dialog, 'Cancel').click();
    await dialog.waitFor({ state: 'detached' });
    assert.deepEqual(await changes(form), before);
  } finally {
    await cleanup(form);
    await page.setViewportSize(viewport);
  }
}

export async function testCompositeDialogActions(page, tag) {
  await testPublishedCancel(page, tag, false);
  await testReadonlyTransition(page, tag, false);
  await testClear(page, tag, false);
  await testRemove(page, tag);
  await testPendingDraft(page, tag);
  await testRestrictions(page, tag);
  await testNestedDraft(page, tag);
  await testBackdropAndSchemaChanges(page, tag);
  await testSharedCellAfterRowMove(page, tag);
  await testDialogTheme(page, tag);
  if (tag === 'jsonforms-vue-vuetify') {
    await testPublishedCancel(page, tag, true);
    await testReadonlyTransition(page, tag, true);
    await testClear(page, tag, true);
    await testNestedDraft(page, tag, true);
  }
}

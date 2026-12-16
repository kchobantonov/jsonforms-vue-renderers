import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { selectOneOf } from './oneof-select.mjs';
import { finishComposition, startComposition } from './text.mjs';

const widgets = {
  'jsonforms-vue-antdv': { input: '.ant-input', button: '.ant-btn' },
  'jsonforms-vue-shadcn': { input: '[data-slot="input"]', button: '[data-slot="button"]' },
  'jsonforms-vue-vuetify': { input: '.v-text-field input', button: '.v-btn' },
};

export async function testDurationExample(page, url, tag, webcomponent) {
  await page.setViewportSize({ width: 420, height: 880 });
  await page.goto(
    `${url}#/examples/spec-temporal-controls?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const field = page.locator(
    'input[id*="/properties/schemaBased/properties/duration"][id$="-input"]',
  );
  await field.waitFor();
  assert.equal(await field.inputValue(), 'PT1H30M');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  const trigger = page.getByRole('button', { name: 'Choose duration', exact: true }).first();
  await trigger.click();
  const panel = page.getByRole('group', { name: 'Choose duration', exact: true });
  const minutes = panel.getByRole('textbox', { name: 'Minutes', exact: true });
  await minutes.and(panel.locator(widgets[tag].input)).fill('90');
  const removeHours = panel.getByRole('button', { name: 'Remove Hours', exact: true });
  const hours = panel.getByRole('textbox', { name: 'Hours', exact: true });
  const rowControls = await Promise.all(
    [hours, minutes, removeHours].map((control) => control.elementHandle()),
  );
  try {
    await page.waitForFunction(
      ([hours, minutes, remove]) => {
        // Measure all three controls in the same frame while the popup is opening.
        const box = (input) => (input.closest('.v-field') ?? input).getBoundingClientRect();
        const hoursBox = box(hours);
        const minutesBox = box(minutes);
        const removeBox = remove.getBoundingClientRect();
        return (
          Math.abs(hoursBox.right - minutesBox.right) < 2 &&
          removeBox.left >= hoursBox.right &&
          Math.abs(hoursBox.y + hoursBox.height / 2 - removeBox.y - removeBox.height / 2) < 3
        );
      },
      rowControls,
      { timeout: 4000 },
    );
  } finally {
    await Promise.all(rowControls.map((control) => control.dispose()));
  }
  await removeHours.click();
  await minutes.and(page.locator(':focus')).waitFor({ timeout: 4000 });
  assert.equal(await panel.getByRole('button', { name: 'Remove Minutes', exact: true }).count(), 0);
  assert.equal(await field.inputValue(), 'PT1H30M');
  await panel.getByRole('button', { name: 'OK', exact: true }).click();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await field.inputValue(), 'PT90M');
  await field.fill('P1Y2M3DT4H5M6S');
  await page.setViewportSize({ width: 420, height: 340 });
  await trigger.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await trigger.click();
  await waitForDurationBounds(panel, trigger, { scroll: true });
  const apply = panel.getByRole('button', { name: 'OK', exact: true });
  await apply.focus();
  await assertActionInViewport(apply);
  await apply.press('Enter');
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await field.inputValue(), 'P1Y2M3DT4H5M6S');
}

export async function testDuration(page, tag) {
  await testDurationPopupSizing(page, tag);
  await testDurationControl(page, tag);
  await testDurationComposition(page, tag);
  await testDurationCell(page, tag);
  if (tag.endsWith('vuetify')) await testDurationCell(page, tag, true);
}

async function testDurationPopupSizing(page, tag) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 420, height: 880 });
  const form = await mountDuration(page, tag, { initial: 'P1Y2M3DT4H5M6S' });
  const trigger = form.getByRole('button', { name: 'Choose duration', exact: true });
  const panel = form.getByRole('group', { name: 'Choose duration', exact: true });
  const apply = panel.getByRole('button', { name: 'OK', exact: true });
  try {
    await form.evaluate((el) => {
      Object.assign(el.style, {
        position: 'fixed',
        top: '16px',
        insetInlineStart: '12px',
        width: '300px',
      });
    });
    await trigger.click();
    await waitForDurationBounds(panel, trigger, { scroll: false, above: false });
    await page.setViewportSize({ width: 420, height: 320 });
    await waitForDurationBounds(panel, trigger, { scroll: true, above: false });
    await apply.focus();
    await assertActionInViewport(apply);
    await apply.press('Enter');
    await panel.waitFor({ state: 'hidden' });

    await form.evaluate((el) => (el.style.top = '238px'));
    await trigger.click();
    await waitForDurationBounds(panel, trigger, { scroll: true, above: true });
    await panel.getByRole('button', { name: 'Remove Seconds', exact: true }).click();
    await addDurationUnit(panel, 'Seconds');
    await panel.getByRole('textbox', { name: 'Seconds', exact: true }).fill('61');
    await apply.focus();
    await assertActionInViewport(apply);
    await apply.press('Enter');
    await panel.waitFor({ state: 'hidden' });
    assert.equal(await form.getByPlaceholder('P1Y2M3DT4H5M6S').inputValue(), 'P1Y2M3DT4H5M61S');
  } finally {
    await form.evaluate((el) => el.remove());
    await page.setViewportSize(viewport);
  }
}

async function waitForDurationBounds(panel, trigger, expected) {
  const [element, anchor] = await Promise.all([panel.elementHandle(), trigger.elementHandle()]);
  try {
    await panel.page().waitForFunction(
      ({ element, anchor, scroll, above }) => {
        const isScrollable = (node) =>
          ['auto', 'scroll'].includes(getComputedStyle(node).overflowY) &&
          node.scrollHeight > node.clientHeight + 1;
        let parent = element;
        while (parent && !isScrollable(parent)) parent = parent.parentElement;
        const { top, bottom, height } = (parent ?? element).getBoundingClientRect();
        const triggerBox = anchor.getBoundingClientRect();
        const fits = height > 1 && Math.min(top, innerHeight - bottom) >= -1;
        return (
          fits &&
          !!parent === scroll &&
          (above === undefined ||
            (above ? bottom <= triggerBox.top + 1 : top >= triggerBox.bottom - 1))
        );
      },
      { element, anchor, ...expected },
      { timeout: 4000 },
    );
  } finally {
    await Promise.all([element.dispose(), anchor.dispose()]);
  }
}

async function assertActionInViewport(button) {
  assert.ok(
    await button.evaluate((el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    }),
  );
}

async function testDurationComposition(page, tag) {
  const form = await mountDuration(page, tag, { initial: 'PT1H' });
  const input = form.getByPlaceholder('P1Y2M3DT4H5M6S');
  const action = form.getByRole('button', { name: 'Read duration' });
  const state = () =>
    form.evaluate((el) => ({
      elapsed: el.durationState.data.elapsed,
      actions: el.durationActions,
    }));
  try {
    await startComposition(input, 'PT3H');
    await action.evaluate(async (button) => {
      button.click();
      await new Promise(requestAnimationFrame);
    });
    assert.deepEqual(await state(), { elapsed: 'PT1H', actions: [] });

    await finishComposition(input, 'PT4H');
    await action.click();
    assert.deepEqual(await state(), { elapsed: 'PT4H', actions: ['PT4H'] });

    await startComposition(input, 'PT5H');
    await form.getByRole('button', { name: 'Clear duration' }).click();
    await finishComposition(input, 'PT6H');
    assert.equal(await input.inputValue(), '');
    assert.deepEqual(await state(), { elapsed: undefined, actions: ['PT4H'] });

    await startComposition(input, 'PT7H');
    await form.evaluate((el) => (el.data = { elapsed: 'legacy' }));
    await finishComposition(input, 'PT8H');
    await action.click();
    assert.equal(await input.inputValue(), 'legacy');
    assert.deepEqual(await state(), { elapsed: 'legacy', actions: ['PT4H', 'legacy'] });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function mountDuration(page, tag, { initial, table = false, grid = false } = {}) {
  await page.evaluate(
    ({ tag, initial, table, grid }) => {
      const form = document.createElement(tag);
      const property = { type: 'string', ...(table ? {} : { format: 'duration' }) };
      const row = { type: 'object', properties: { elapsed: property } };
      form.schema = table ? { type: 'array', items: row } : row;
      form.uischema = table
        ? {
            type: 'Control',
            scope: '#',
            options: {
              table: true,
              ...(grid ? { variant: 'ag-grid' } : {}),
              cells: { elapsed: { format: 'duration', showActions: false } },
            },
          }
        : {
            type: 'VerticalLayout',
            elements: [
              {
                type: 'Control',
                scope: '#/properties/elapsed',
                options: {
                  antdv: { Input: { disabled: false, readonly: false } },
                  shadcn: { input: { disabled: false, readonly: false } },
                  vuetify: { 'v-text-field': { disabled: false, readonly: false } },
                },
              },
              { type: 'Button', action: 'readDuration', label: 'Read duration' },
            ],
          };
      form.data = table ? [{ elapsed: initial }] : { elapsed: initial };
      form.durationActions = [];
      form.durationChanges = [];
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        form.durationState = change;
        const value = (table ? change.data[0] : change.data).elapsed;
        const changes = form.durationChanges;
        if (value !== (changes.length ? changes.at(-1) : initial)) changes.push(value);
      });
      form.addEventListener('handle-action', ({ detail }) => {
        const [action] = Array.isArray(detail) ? detail : [detail];
        form.durationActions.push(action.context.data.elapsed);
      });
      document.body.append(form);
    },
    { tag, initial, table, grid },
  );
  const form = page.locator(tag).last();
  await form.getByPlaceholder('P1Y2M3DT4H5M6S').waitFor();
  return form;
}

async function testDurationControl(page, tag) {
  const { input, expected } = behavior.find(({ id }) => id === 'duration-unchanged');
  const form = await mountDuration(page, tag, { initial: input.data });
  const text = form.getByPlaceholder('P1Y2M3DT4H5M6S');
  const picker = form.getByRole('button', { name: 'Choose duration' });
  const panel = form.getByRole('group', { name: 'Choose duration' });
  const apply = panel.getByRole('button', { name: 'OK', exact: true });
  const units = panel.getByRole('combobox', { name: 'Duration units' });
  const changes = () => form.evaluate((el) => el.durationChanges);
  const editComponents = async () => {
    await picker.click();
    await units.waitFor();
    await selectOneOf(page, units, 'Date and time');
    await addDurationUnit(panel, 'Minutes');
  };

  await picker.click();
  const weeks = panel.getByRole('textbox', { name: 'Weeks', exact: true });
  await weeks.and(panel.locator(widgets[tag].input)).waitFor();
  await apply.and(panel.locator(widgets[tag].button)).waitFor();
  assert.equal(await weeks.inputValue(), '0');
  await apply.click();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await text.inputValue(), expected.data);
  assert.equal((await changes()).length, expected.changes);

  await editComponents();
  await panel.getByRole('textbox', { name: 'Minutes', exact: true }).fill('30');
  await inspectReadonlyDuration(form, panel, text, expected.data);
  assert.deepEqual(await changes(), []);
  await form.evaluate((el) => {
    el.readonly = false;
    el.config = { ...el.config, separateReadonlyFromDisabled: false };
  });
  await picker.click();
  assert.equal(await weeks.inputValue(), '0');
  await panel.getByRole('button', { name: 'Cancel' }).click();
  await panel.waitFor({ state: 'hidden' });

  await editComponents();
  await panel.getByRole('textbox', { name: 'Minutes', exact: true }).fill('90');
  await panel.getByRole('button', { name: 'Cancel' }).click();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await text.inputValue(), expected.data);
  assert.deepEqual(await changes(), []);

  await editComponents();
  const minutes = panel.getByRole('textbox', { name: 'Minutes', exact: true });
  await minutes.fill('9007199254740992');
  assert.ok(await apply.isDisabled());
  await minutes.fill('90');
  await panel.getByRole('textbox', { name: 'Hours', exact: true }).fill('25');
  assert.deepEqual(await changes(), []);
  await apply.click();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await text.inputValue(), 'PT25H90M');

  await testDurationDraft(form, text, picker, panel);
  await form.evaluate((el) => el.remove());
}

async function testDurationDraft(form, text, picker, panel) {
  const action = form.getByRole('button', { name: 'Read duration' });
  await text.fill('PT90');
  const invalid = await text.getAttribute('aria-invalid');
  assert.equal(invalid, 'true');
  assert.equal(await form.evaluate((el) => el.durationState.data.elapsed), 'PT25H90M');
  assert.deepEqual(await form.evaluate((el) => el.durationState.errors), []);
  assert.equal(
    await text
      .evaluate((el) =>
        Array.from(
          el.getRootNode().getElementById(el.getAttribute('list')).options,
          ({ value }) => value,
        ),
      )
      .then((values) => values.join(',')),
    'PT90M,PT90H,PT90S',
  );
  await action.evaluate(async (el) => {
    el.click();
    await new Promise(requestAnimationFrame);
  });
  assert.deepEqual(await form.evaluate((el) => el.durationActions), []);

  await text.fill('PT0090M');
  await action.evaluate((el) => el.click());
  await form.evaluate(async (el) => {
    await new Promise(requestAnimationFrame);
    if (el.durationActions.at(-1) !== 'PT0090M')
      throw new Error('Duration did not reach the action');
  });
  await picker.click();
  await panel.getByRole('button', { name: 'OK', exact: true }).click();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await text.inputValue(), 'PT0090M');
  assert.deepEqual(await form.evaluate((el) => el.durationChanges), ['PT25H90M', 'PT0090M']);

  await text.focus();
  await form.getByRole('button', { name: 'Clear duration' }).click();
  await text.and(form.page().locator(':focus')).waitFor();
  assert.equal(await text.inputValue(), '');
  assert.deepEqual(await form.evaluate((el) => el.durationState.data), {});

  await text.fill('PT90');
  await form.evaluate((el) => {
    el.data = { elapsed: 'legacy' };
  });
  assert.equal(await text.inputValue(), 'legacy');
  assert.equal(await text.getAttribute('aria-invalid'), 'true');
  assert.deepEqual(
    await form.evaluate((el) => el.durationState.errors.map(({ keyword }) => keyword)),
    ['format'],
  );
  await text.fill('P0D');
  assert.deepEqual(await form.evaluate((el) => el.durationState.errors), []);
  await form.evaluate((el) => {
    el.setAttribute('readonly', 'true');
  });
  assert.ok(await picker.isDisabled());
  assert.ok(await text.isDisabled());
  assert.equal(await form.getByRole('button', { name: 'Clear duration' }).count(), 0);
}

async function testDurationCell(page, tag, grid = false) {
  const form = await mountDuration(page, tag, { initial: 'P12M', table: true, grid });
  await form.getByRole('button', { name: 'Choose duration' }).click();
  const panel = form.getByRole('group', { name: 'Choose duration' });
  assert.equal(await panel.getByRole('button', { name: 'OK', exact: true }).count(), 0);
  const months = panel.getByRole('textbox', { name: 'Months', exact: true });
  assert.equal(await months.inputValue(), '12');
  await months.fill('120');
  assert.equal(await form.getByPlaceholder('P1Y2M3DT4H5M6S').inputValue(), 'P120M');
  await addDurationUnit(panel, 'Hours');
  await panel.getByRole('textbox', { name: 'Hours', exact: true }).fill('25');
  assert.equal(await form.getByPlaceholder('P1Y2M3DT4H5M6S').inputValue(), 'P120MT25H');
  await panel.getByRole('button', { name: 'Remove Hours', exact: true }).click();
  await inspectReadonlyDuration(form, panel, form.getByPlaceholder('P1Y2M3DT4H5M6S'), 'P120M');
  assert.deepEqual(await form.evaluate((el) => el.durationState.data), [{ elapsed: 'P120M' }]);
  await form.evaluate((el) => el.remove());
}

async function addDurationUnit(panel, unit) {
  const add = panel.getByRole('combobox', { name: 'Add unit', exact: true });
  await selectOneOf(panel.page(), add, unit);
  await panel
    .getByRole('textbox', { name: unit, exact: true })
    .and(panel.page().locator(':focus'))
    .waitFor({ timeout: 4000 });
}

async function inspectReadonlyDuration(form, panel, input, stored) {
  await form.evaluate((el) => {
    el.config = { ...el.config, separateReadonlyFromDisabled: true };
    el.readonly = true;
  });
  await panel.waitFor({ state: 'hidden', timeout: 5000 });
  await input.and(form.page().locator(':focus')).waitFor({ timeout: 5000 });
  assert.ok(await input.isEnabled());
  assert.equal(await input.isEditable(), false);
  await input.press('Backspace');
  await input.press('9');
  assert.equal(await input.inputValue(), stored);
  assert.equal(await form.getByRole('button', { name: 'Clear duration' }).count(), 0);
}

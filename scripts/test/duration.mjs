import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { selectOneOf } from './oneof-select.mjs';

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
  await page.getByRole('button', { name: 'Choose duration', exact: true }).first().click();
  const panel = page.getByRole('group', { name: 'Choose duration', exact: true });
  const minutes = panel.getByRole('textbox', { name: 'Minutes', exact: true });
  await minutes.and(panel.locator(widgets[tag].input)).fill('90');
  assert.equal(await field.inputValue(), 'PT1H30M');
  await panel.getByRole('button', { name: 'OK', exact: true }).click();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await field.inputValue(), 'PT1H90M');
}

export async function testDuration(page, tag) {
  await testDurationControl(page, tag);
  await testDurationCell(page, tag);
  if (tag.endsWith('vuetify')) await testDurationCell(page, tag, true);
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
              { type: 'Control', scope: '#/properties/elapsed' },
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
  assert.deepEqual(await form.evaluate((el) => el.durationState.data), [{ elapsed: 'P120M' }]);
  await form.evaluate((el) => el.remove());
}

import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const { input, expected } = behavior.find(({ id }) => id === 'adapter-operation-policy');
const scriptDefault = behavior.find(({ id }) => id === 'script-default-closed');

async function testDefaultScriptPolicy(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object' },
    data: {},
    config: scriptDefault.input.config,
    uischema: { ...scriptDefault.input.button, label: 'Inline script' },
  });
  const button = form.getByRole('button', { name: 'Inline script', exact: true });
  try {
    await button.waitFor();
    assert.equal(await button.isEnabled(), scriptDefault.expected.executed);
    assert.deepEqual(await form.evaluate((el) => el.diagnostics), [
      scriptDefault.expected.diagnostic,
    ]);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testButtonWidth(page, tag) {
  const uischema = {
    type: 'HorizontalLayout',
    options: { gridColumns: 12, gap: 8 },
    elements: ['Fill', 'Off', 'Auto'].map((label, index) => ({
      type: 'Button',
      label,
      options: { part: label.toLowerCase(), layout: { span: 4 }, fullWidth: [true, false][index] },
    })),
  };
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object' },
    uischema,
    data: {},
  });
  const measure = () =>
    form.locator('[data-part]').evaluateAll((cells) =>
      cells.map((cell) => ({
        width: cell.getBoundingClientRect().width,
        button: cell.querySelector('button').getBoundingClientRect().width,
      })),
    );
  try {
    await form.getByRole('button', { name: 'Auto', exact: true }).waitFor();
    for (const width of [600, 360]) {
      await form.evaluate(
        (el, width) => Object.assign(el.style, { display: 'block', width }),
        `${width}px`,
      );
      const [fill, off, auto] = await measure();
      assert.ok(Math.abs(fill.width - fill.button) < 1, 'fullWidth fills its own cell');
      assert.ok(
        auto.button < auto.width && off.button < off.width,
        'default sizing stays intrinsic',
      );
      assert.ok(
        Math.abs(fill.width - off.width) < 1 && Math.abs(fill.width - auto.width) < 1,
        'button sizing preserves grid spans',
      );
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testButtonPresentation(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object' },
    data: {},
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Button', color: 'alternative', icon: '◐', action: 'Toggle theme' },
        { type: 'Button', color: 'warning', label: 'Review changes' },
        { type: 'Button', color: 'error', label: 'Delete draft' },
        {
          type: 'Button',
          color: 'error',
          label: 'Custom variant',
          options: { button: { variant: 'ghost' } },
        },
      ],
    },
  });
  try {
    const theme = form.getByRole('button', { name: 'Toggle theme', exact: true });
    await theme.waitFor({ timeout: 5000 });
    assert.equal(await theme.getAttribute('title'), 'Toggle theme');
    assert.match(await theme.textContent(), /◐/);
    const review = form.getByRole('button', { name: 'Review changes', exact: true });
    const remove = form.getByRole('button', { name: 'Delete draft', exact: true });
    if (tag.endsWith('-antdv')) {
      assert.match(await theme.getAttribute('class'), /\bant-btn-dashed\b/);
      assert.match(await review.getAttribute('class'), /\bant-btn-dangerous\b/);
      assert.match(await remove.getAttribute('class'), /\bant-btn-primary\b/);
    } else if (tag.endsWith('-shadcn')) {
      assert.match(await theme.getAttribute('class'), /\bjsonforms-shadcn-button-secondary\b/);
      assert.doesNotMatch(await theme.getAttribute('class'), /\bjsonforms-shadcn-button-primary\b/);
      assert.match(await review.getAttribute('class'), /\bjsonforms-shadcn-button-warning\b/);
      assert.match(await remove.getAttribute('class'), /\bjsonforms-shadcn-button-danger\b/);
      const custom = form.getByRole('button', { name: 'Custom variant', exact: true });
      assert.match(await custom.getAttribute('class'), /\bjsonforms-shadcn-button-ghost\b/);
      assert.doesNotMatch(await custom.getAttribute('class'), /\bjsonforms-shadcn-button-danger\b/);
    } else {
      assert.match(await theme.getAttribute('class'), /\bv-btn--variant-tonal\b/);
      assert.match(await review.getAttribute('class'), /\bbg-warning\b/);
      assert.match(await remove.getAttribute('class'), /\bbg-error\b/);
    }
    await form.evaluate((element) => {
      element.addEventListener('handle-action', ({ detail }) => {
        const [event] = Array.isArray(detail) ? detail : [detail];
        event.callback = ({ action }) => (element.activatedAction = action);
      });
    });
    await theme.press('Enter');
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1)?.activatedAction === 'Toggle theme',
      tag,
    );
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testButtonCommandSemantics(page, tag) {
  const linkOptions = {
    href: '/should-not-navigate',
    to: '/should-not-navigate',
    target: '_blank',
  };
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object' },
    data: {},
    uischema: {
      type: 'Button',
      label: 'Run command',
      action: 'run',
      options: {
        button: { ...linkOptions, as: 'a', asChild: true, type: 'submit', variant: 'ghost' },
        vuetify: { 'v-btn': { ...linkOptions, tag: 'a', type: 'submit', variant: 'text' } },
      },
    },
  });
  try {
    const control = form.getByText('Run command', { exact: true });
    await control.waitFor();
    assert.equal(
      await control.evaluate((element) => element.closest('button, a')?.tagName),
      'BUTTON',
    );
    const button = form.getByRole('button', { name: 'Run command', exact: true });
    assert.equal(await button.getAttribute('href'), null);
    assert.equal(await button.getAttribute('target'), null);
    assert.equal(await button.getAttribute('type'), 'button');
    if (tag.endsWith('-shadcn'))
      assert.match(await button.getAttribute('class'), /\bjsonforms-shadcn-button-ghost\b/);
    if (tag.endsWith('-vuetify'))
      assert.match(await button.getAttribute('class'), /\bv-btn--variant-text\b/);
    await form.evaluate((element) => {
      element.addEventListener('handle-action', ({ detail }) => {
        const [event] = Array.isArray(detail) ? detail : [detail];
        event.callback = () => (element.commandRuns = (element.commandRuns ?? 0) + 1);
      });
    });
    const before = page.url();
    await button.press('Enter');
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1)?.commandRuns === 1,
      tag,
    );
    assert.equal(page.url(), before);
    if (!tag.endsWith('-antdv')) {
      await form.evaluate((element) => {
        const { options } = element.uischema;
        element.uischema = {
          ...element.uischema,
          options: {
            button: { ...options.button, disabled: true },
            vuetify: { 'v-btn': { ...options.vuetify['v-btn'], disabled: true } },
          },
        };
      });
      await button.and(form.locator('button:disabled')).waitFor();
      await button.evaluate((element) => element.click());
      assert.equal(await form.evaluate((element) => element.commandRuns), 1);
    }
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testButtonPolicy(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object' },
    data: {},
    config: {
      jsonformsExtended: {
        security: { allowScriptEvaluation: input.script.allowScriptEvaluation },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Button', label: 'Save', action: input.button.action, script: input.script.body },
        { type: 'Button', label: 'Lookup', name: 'lookup' },
        {
          type: 'Button',
          label: 'Script',
          name: 'script-fallback',
          script: `this.$el.dataset.scriptRan = 'true'; ${input.script.body}`,
        },
      ],
    },
  });
  const save = form.locator('button').first();
  const script = form.getByRole('button', { name: 'Script', exact: true });
  try {
    await form.getByRole('button', { name: 'Save', exact: true }).waitFor();
    await form.evaluate((element) => {
      element.actions = [];
      element.addEventListener('handle-action', ({ detail }) => {
        const event = Array.isArray(detail) ? detail[0] : detail;
        element.actions.push({ action: event.action, params: event.params });
        if (event.action === 'save') {
          event.callback = () =>
            new Promise((resolve) => {
              element.finishSave = resolve;
            });
        }
      });
    });
    await save.evaluate((button) => {
      button.click();
      button.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    });
    await save.and(form.locator('button:disabled')).waitFor();
    assert.equal(await save.isDisabled(), expected.buttonBusyUntilHandlerSettles);
    const host = await form.elementHandle();
    try {
      await page.waitForFunction((el) => typeof el.finishSave === 'function', host);
    } finally {
      await host.dispose();
    }
    const actions = await form.evaluate((el) => el.actions);
    assert.equal(actions.length === 1, expected.duplicateActivationDoesNotRepeatAction);
    assert.deepEqual(actions, [{ action: input.button.action, params: expected.buttonParams }]);
    await form.evaluate((el) => el.finishSave());
    await save.and(form.locator('button:enabled')).waitFor();
    assert.equal(await save.isEnabled(), true);

    assert.equal(await script.isDisabled(), true);
    await script.evaluate((button) =>
      button.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })),
    );
    assert.equal(
      (await script.getAttribute('data-script-ran')) === null,
      expected.stringScriptNotExecuted,
    );
    assert.equal(
      await form.evaluate(
        (el, code) => el.diagnostics.includes(code),
        scriptDefault.expected.diagnostic,
      ),
      expected.scriptDisabledDiagnostic,
    );
    assert.equal(
      await form.evaluate(
        (el) => el.diagnostics.filter((code) => code === 'button.actionAndScript').length,
      ),
      1,
    );
    const lookup = form.getByRole('button', { name: 'Lookup', exact: true });
    await lookup.click();
    assert.deepEqual((await form.evaluate((el) => el.actions)).at(-1), {
      action: 'lookup',
      params: {},
    });
    await lookup.and(form.locator('button:enabled')).waitFor();
    await lookup.click();
    await lookup.and(form.locator('button:enabled')).waitFor();
    assert.equal(
      await form.evaluate(
        (el) => el.diagnostics.filter((code) => code === 'action.unhandled').length,
      ),
      1,
    );

    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);

    await form.evaluate((el) => {
      el.config = { jsonformsExtended: { security: { allowScriptEvaluation: true } } };
    });
    await script.click();
    await form.locator('button[data-script-ran="true"]').waitFor();
    assert.equal(
      await form.evaluate((el) => el.actions.some(({ action }) => action === 'script-fallback')),
      false,
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testFunctionButtonScript(page, tag) {
  const form = await mountTemplateForm(page, tag, { schema: { type: 'object' }, data: {} });
  await form.evaluate((el) => {
    el.addEventListener('handle-action', () => (el.actions = (el.actions ?? 0) + 1));
    el.uischema = {
      type: 'Button',
      label: 'Native script',
      name: 'unused-name',
      params: { sample: 'trusted' },
      async script(event) {
        event.$el.dataset.scriptStarted = 'true';
        el.nativeInvocation = {
          sameEvent: this === event,
          params: event.params,
          source: event.$el.matches('button'),
          data: event.context.data,
        };
        el.scriptRuns = (el.scriptRuns ?? 0) + 1;
        await new Promise((resolve) => (el.finishScript = resolve));
      },
    };
  });
  const button = form.locator('button').filter({ hasText: 'Native script' });
  try {
    await button.evaluate((el) => {
      el.click();
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    });
    await button.and(form.locator('button[aria-busy="true"]')).waitFor();
    await button.and(form.locator('[data-script-started="true"]')).waitFor();
    assert.deepEqual(await form.evaluate((el) => el.nativeInvocation), {
      sameEvent: true,
      params: { sample: 'trusted' },
      source: true,
      data: {},
    });
    assert.equal(await form.evaluate((el) => el.scriptRuns), 1);
    await form.evaluate((el) => el.finishScript());
    await button.and(form.locator('button:enabled')).waitFor();
    assert.deepEqual(await form.evaluate((el) => [el.actions, el.diagnostics]), [undefined, []]);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testGridDeletePolicy(page, tag) {
  const { catalogId, confirmation, selectedRows } = input.delete;
  const retained = { name: 'Retain this row' };
  const rows = [...selectedRows, retained];
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: {
        entries: {
          $ref: '#/$defs/rows',
          contains: { required: ['name'], properties: { name: { const: retained.name } } },
        },
      },
      $defs: {
        rows: {
          type: 'array',
          minItems: 1,
          items: { type: 'object', properties: { name: { type: 'string' } } },
        },
      },
    },
    data: { entries: rows },
    config: {
      restrict: true,
      jsonformsExtended: { confirmation: { renderers: { [catalogId]: { delete: confirmation } } } },
    },
    uischema: { type: 'Control', scope: '#/properties/entries', options: { variant: 'ag-grid' } },
  });
  const grid = form.locator('.ag-root');
  const rowCheckbox = grid.locator('.ag-row .ag-selection-checkbox input');
  const remove = form.getByRole('button', { name: /delete|remove/i });
  const confirm = page.getByRole('dialog', { name: 'Delete selected rows?', exact: true });
  const currentRows = () => form.evaluate((el) => el.latestData.entries);
  try {
    await rowCheckbox.last().check();
    assert.equal(await remove.isDisabled(), true);
    await rowCheckbox.last().uncheck();
    await rowCheckbox.nth(0).check();
    await rowCheckbox.nth(1).check();
    await remove.click();
    await confirm.waitFor();
    assert.equal((await confirm.count()) === 1, expected.batchDeletePromptsOnce);
    await confirm.getByRole('button', { name: 'Cancel', exact: true }).click();
    await confirm.waitFor({ state: 'hidden' });
    assert.deepEqual(await currentRows(), rows);
    assert.equal(await rowCheckbox.nth(0).isChecked(), expected.cancelPreservesRows);
    assert.equal(await rowCheckbox.nth(1).isChecked(), true);

    await remove.click();
    await confirm.waitFor();
    const replacement = [{ name: 'Replacement' }, selectedRows[1], retained];
    const host = await form.elementHandle();
    await form.evaluate((el, entries) => (el.data = { entries }), replacement);
    try {
      await page.waitForFunction((el) => el.latestData?.entries?.[0]?.name === 'Replacement', host);
    } finally {
      await host.dispose();
    }
    await confirm.getByRole('button', { name: 'Confirm', exact: true }).click();
    await confirm.waitFor({ state: 'hidden' });
    assert.deepEqual(await currentRows(), replacement);

    await rowCheckbox.nth(0).check();
    await rowCheckbox.nth(1).check();
    await remove.click();
    await confirm.getByRole('button', { name: 'Confirm', exact: true }).click();
    await confirm.waitFor({ state: 'hidden' });
    await grid.locator('.ag-center-cols-container .ag-row').nth(1).waitFor({ state: 'detached' });
    const remaining = await currentRows();
    assert.equal(remaining.length === 1, expected.acceptDeletesOnlySelectedRows);
    assert.deepEqual(remaining, [retained]);
  } finally {
    if (await confirm.isVisible())
      await confirm.getByRole('button', { name: 'Cancel', exact: true }).click();
    await form.evaluate((el) => el.remove());
  }
}

async function testGridRootReference(page, tag) {
  const retained = { name: 'Keep' };
  const spare = { name: 'Spare' };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $ref: '#/$defs/rows',
      $defs: {
        rows: {
          type: 'array',
          items: { type: 'object', properties: { name: { type: 'string' } } },
        },
      },
      contains: { required: ['name'], properties: { name: { const: retained.name } } },
      allOf: [{ minItems: 1, maxItems: 2 }],
    },
    data: [retained, spare],
    config: { restrict: true, jsonformsExtended: { confirmation: { default: 'never' } } },
    uischema: { type: 'Control', scope: '#', options: { variant: 'ag-grid' } },
  });
  const selection = form.locator('.ag-row .ag-selection-checkbox input');
  const add = form.getByRole('button', { name: /^Add/ });
  const remove = form.getByRole('button', { name: /delete|remove/i });
  try {
    await selection.first().check();
    assert.equal(await add.isDisabled(), true);
    assert.equal(await remove.isDisabled(), true);
    await selection.first().uncheck();
    await selection.last().check();
    await remove.click();
    await selection.nth(1).waitFor({ state: 'detached' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), [retained]);
    assert.equal(await add.isEnabled(), true);
    await form.evaluate((el, row) => (el.data = [row]), spare);
    await page.waitForFunction(
      ({ tag, name }) => [...document.querySelectorAll(tag)].at(-1)?.latestData[0]?.name === name,
      { tag, name: spare.name },
    );
    await selection.first().check();
    assert.equal(await remove.isDisabled(), true);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testAdapterOperationPolicy(page, tag) {
  await testDefaultScriptPolicy(page, tag);
  await testButtonPolicy(page, tag);
  await testButtonWidth(page, tag);
  await testButtonPresentation(page, tag);
  await testButtonCommandSemantics(page, tag);
  await testFunctionButtonScript(page, tag);
  if (tag.endsWith('-vuetify')) {
    await testGridDeletePolicy(page, tag);
    await testGridRootReference(page, tag);
  }
}

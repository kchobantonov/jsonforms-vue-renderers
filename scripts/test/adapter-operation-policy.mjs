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
    await form.getByRole('button', { name: 'Lookup', exact: true }).click();
    assert.deepEqual((await form.evaluate((el) => el.actions)).at(-1), {
      action: 'lookup',
      params: {},
    });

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

async function testGridDeletePolicy(page, tag) {
  const { catalogId, confirmation, selectedRows } = input.delete;
  const retained = { name: 'Retain this row' };
  const rows = [...selectedRows, retained];
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      minItems: 1,
      items: { type: 'object', properties: { name: { type: 'string' } } },
    },
    data: rows,
    config: {
      restrict: true,
      jsonformsExtended: { confirmation: { renderers: { [catalogId]: { delete: confirmation } } } },
    },
    uischema: { type: 'Control', scope: '#', options: { variant: 'ag-grid' } },
  });
  const grid = form.locator('.ag-root');
  const rowCheckbox = grid.locator('.ag-row .ag-selection-checkbox input');
  const remove = form.getByRole('button', { name: /delete|remove/i });
  const confirm = page.getByRole('dialog', { name: 'Delete selected rows?', exact: true });
  try {
    await rowCheckbox.nth(0).check();
    await rowCheckbox.nth(1).check();
    await remove.click();
    await confirm.waitFor();
    assert.equal((await confirm.count()) === 1, expected.batchDeletePromptsOnce);
    await confirm.getByRole('button', { name: 'Cancel', exact: true }).click();
    await confirm.waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), rows);
    assert.equal(await rowCheckbox.nth(0).isChecked(), expected.cancelPreservesRows);
    assert.equal(await rowCheckbox.nth(1).isChecked(), true);

    await remove.click();
    await confirm.waitFor();
    const replacement = [{ name: 'Replacement' }, selectedRows[1], retained];
    const host = await form.elementHandle();
    await form.evaluate((el, data) => (el.data = data), replacement);
    try {
      await page.waitForFunction((el) => el.latestData?.[0]?.name === 'Replacement', host);
    } finally {
      await host.dispose();
    }
    await confirm.getByRole('button', { name: 'Confirm', exact: true }).click();
    await confirm.waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), replacement);

    await rowCheckbox.nth(0).check();
    await rowCheckbox.nth(1).check();
    await remove.click();
    await confirm.getByRole('button', { name: 'Confirm', exact: true }).click();
    await confirm.waitFor({ state: 'hidden' });
    await grid.locator('.ag-center-cols-container .ag-row').nth(1).waitFor({ state: 'detached' });
    const remaining = await form.evaluate((el) => el.latestData);
    assert.equal(remaining.length === 1, expected.acceptDeletesOnlySelectedRows);
    assert.deepEqual(remaining, [retained]);
  } finally {
    if (await confirm.isVisible())
      await confirm.getByRole('button', { name: 'Cancel', exact: true }).click();
    await form.evaluate((el) => el.remove());
  }
}

export async function testAdapterOperationPolicy(page, tag) {
  await testDefaultScriptPolicy(page, tag);
  await testButtonPolicy(page, tag);
  await testButtonWidth(page, tag);
  if (tag.endsWith('-vuetify')) await testGridDeletePolicy(page, tag);
}

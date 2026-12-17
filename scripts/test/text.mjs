import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };

const nativeText = behavior.find(({ id }) => id === 'native-input-original-text').expected;

async function queueTextAndActivate(button, editor, value) {
  return button.evaluate(
    (element, { editor, value }) => {
      editor.focus();
      editor.value = value;
      editor.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
      const before = document.body.dataset.pendingActionData;
      element.click();
      return before;
    },
    { editor, value },
  );
}

export async function testPendingAction(page, tag) {
  await page.evaluate((tag) => {
    const form = document.createElement(tag);
    form.schema = {
      type: 'object',
      properties: {
        title: { type: 'string', minLength: 5 },
        count: { type: 'integer' },
        symbol: { type: 'string', maxLength: 1 },
        note: { type: 'string', maxLength: 1 },
      },
    };
    form.uischema = {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/title' },
        { type: 'Control', scope: '#/properties/count' },
        { type: 'Control', scope: '#/properties/symbol' },
        { type: 'Control', scope: '#/properties/note', options: { multi: true } },
        { type: 'Button', action: 'readCurrentData', label: 'Read current data' },
      ],
    };
    form.data = { title: 'Before', count: 2 };
    form.additionalErrors = [
      {
        instancePath: '/count',
        schemaPath: '',
        keyword: 'server',
        params: {},
        message: 'Check count',
      },
    ];
    form.addEventListener('change', ({ detail }) => {
      const [change] = Array.isArray(detail) ? detail : [detail];
      document.body.dataset.pendingActionData = JSON.stringify(change.data);
    });
    form.addEventListener('handle-action', ({ detail }) => {
      const [action] = Array.isArray(detail) ? detail : [detail];
      document.body.dataset.actionData = JSON.stringify(action.context.data);
      document.body.dataset.actionElement = action.$el?.tagName;
      document.body.dataset.actionErrors = JSON.stringify(
        action.context.errors?.map(({ keyword }) => keyword),
      );
      document.body.dataset.actionAdditionalErrors = JSON.stringify(
        action.context.additionalErrors?.map(({ keyword }) => keyword),
      );
      document.body.dataset.actionCount = String(
        Number(document.body.dataset.actionCount ?? 0) + 1,
      );
    });
    document.body.append(form);
  }, tag);

  const form = page.locator(tag).last();
  const button = form.getByRole('button', { name: 'Read current data' });
  const expectBlockedAction = async (count) => {
    await button.evaluate(async (el) => {
      el.click();
      await new Promise(requestAnimationFrame);
    });
    assert.equal(await page.locator('body').getAttribute('data-action-count'), String(count));
  };
  const title = await form.getByLabel('Title', { exact: true }).elementHandle();
  // Queue the edit and trigger the command in the same task without blurring.
  const beforeAction = await queueTextAndActivate(button, title, 'Go');
  assert.equal(beforeAction, '{"title":"Before","count":2}');
  await page.waitForFunction(() => document.body.dataset.actionData === '{"title":"Go","count":2}');
  assert.equal(await page.locator('body').getAttribute('data-action-errors'), '["minLength"]');
  assert.equal(
    await page.locator('body').getAttribute('data-action-additional-errors'),
    '["server"]',
  );
  assert.equal(await page.locator('body').getAttribute('data-action-element'), 'BUTTON');
  const amount = form.getByLabel('Count', { exact: true });
  await amount.fill('2.5');
  await form.getByText('Enter a whole number.', { exact: true }).waitFor();
  await expectBlockedAction(1);
  await amount.fill('7');
  await button.evaluate((el) => el.click());
  await page.waitForFunction(() => document.body.dataset.actionData === '{"title":"Go","count":7}');

  const symbol = form.getByLabel('Symbol', { exact: true });
  await symbol.fill('😀');
  await symbol.press('Tab');
  await page.waitForFunction(
    () => JSON.parse(document.body.dataset.pendingActionData).symbol === '😀',
  );
  await symbol.fill('😀x');
  assert.equal((await symbol.inputValue()) === '😀', nativeText.lengthCountsCodePoints);
  await expectRejectedPasteSelection(symbol);

  const note = form.getByLabel('Note', { exact: true });
  await startComposition(note, 'draft');
  assert.equal(
    await page.evaluate(() => !('note' in JSON.parse(document.body.dataset.pendingActionData))),
    nativeText.compositionNotPrematurelyCommitted,
  );
  await expectBlockedAction(2);
  assert.equal(await note.inputValue(), 'draft');
  await finishComposition(note, '猫');
  await button.evaluate((el) => el.click());
  await page.waitForFunction(() => JSON.parse(document.body.dataset.actionData).note === '猫');
  await selectBackward(note);
  await startComposition(note, 'long draft');
  await finishComposition(note, '犬猫');
  await expectBackwardSelection(note, '猫');

  await startComposition(note, 'stale draft');
  await form.evaluate((element) => {
    element.data = { symbol: 'abcd' };
  });
  await page.waitForFunction(
    () => JSON.parse(document.body.dataset.pendingActionData).symbol === 'abcd',
  );
  assert.equal(await symbol.inputValue(), 'abcd');
  await finishComposition(note, '犬');
  assert.equal(await note.inputValue(), '');
  await symbol.fill('abc');
  await symbol.press('Tab');
  await page.waitForFunction(
    () => JSON.parse(document.body.dataset.pendingActionData).symbol === 'abc',
  );
  await form.evaluate((element) => {
    element.data = { count: 2.5 };
  });
  await form.getByText('Enter a whole number.', { exact: true }).waitFor();
  await button.evaluate((el) => el.click());
  await page.waitForFunction(() => document.body.dataset.actionData === '{"count":2.5}');
  assert.equal(await page.locator('body').getAttribute('data-action-errors'), '["type"]');

  const count = await page.locator('body').getAttribute('data-action-count');
  const replacement = { title: 'Host replacement', count: 42 };
  await form.evaluate((element, next) => {
    function replaceAfterFlush({ detail }) {
      const [change] = Array.isArray(detail) ? detail : [detail];
      if (change.data.title !== 'Buffered') return;
      element.removeEventListener('change', replaceAfterFlush);
      element.data = next;
    }
    element.addEventListener('change', replaceAfterFlush);
  }, replacement);
  await queueTextAndActivate(button, title, 'Buffered');
  await page.waitForFunction(
    (expected) => document.body.dataset.pendingActionData === JSON.stringify(expected),
    replacement,
  );
  assert.equal(await page.locator('body').getAttribute('data-action-count'), count);
  await button.evaluate((el) => el.click());
  await page.waitForFunction(
    (expected) => document.body.dataset.actionData === JSON.stringify(expected),
    replacement,
  );
  await form.evaluate((element) => {
    element.addEventListener(
      'change',
      ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        element.data = { ...change.data };
      },
      { once: true },
    );
  });
  await queueTextAndActivate(button, title, 'Host echo');
  await page.waitForFunction(
    () => JSON.parse(document.body.dataset.actionData).title === 'Host echo',
  );
  await form.evaluate((element) => element.remove());
}

async function selectBackward(editor) {
  await editor.evaluate((input) => {
    input.focus();
    input.setSelectionRange(0, input.value.length, 'backward');
  });
}

async function expectBackwardSelection(editor, text) {
  assert.deepEqual(
    await editor.evaluate((input) => [
      input.value,
      input.selectionStart,
      input.selectionEnd,
      input.selectionDirection,
    ]),
    [text, 0, text.length, 'backward'],
  );
}

async function expectRejectedPasteSelection(editor) {
  await selectBackward(editor);
  await editor.evaluate((input) => {
    const options = { bubbles: true, composed: true, inputType: 'insertFromPaste', data: '😀x' };
    input.dispatchEvent(new InputEvent('beforeinput', options));
    input.value = options.data;
    input.dispatchEvent(new InputEvent('input', options));
  });
  await expectBackwardSelection(editor, '😀');
}

export function startComposition(editor, text) {
  return editor.evaluate((input, text) => {
    input.focus();
    input.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true, composed: true }),
    );
    input.value = text;
    input.dispatchEvent(
      new InputEvent('input', { bubbles: true, composed: true, isComposing: true }),
    );
  }, text);
}

export function finishComposition(editor, text) {
  return editor.evaluate((input, text) => {
    input.value = text;
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, composed: true }));
  }, text);
}

export async function watchReadAction(form) {
  const button = form.getByRole('button', { name: 'Read current data', exact: true });
  await form.evaluate((element) => {
    element.addEventListener('handle-action', ({ detail }) => {
      const action = Array.isArray(detail) ? detail[0] : detail;
      element.dataRead = action.context.data;
    });
  });
  const received = () => form.evaluate((element) => element.dataRead);
  return {
    button,
    received,
    async expectBlocked() {
      await form.evaluate((element) => delete element.dataRead);
      await button.evaluate(async (element) => {
        element.click();
        await new Promise(requestAnimationFrame);
      });
      assert.equal(await received(), undefined);
    },
    async expectData(data) {
      assert.deepEqual(await form.evaluate((element) => element.latestData), data);
      await button.click();
      assert.deepEqual(await received(), data);
    },
  };
}

export async function testTextTable(page, tag) {
  await page.evaluate((tag) => {
    const form = document.createElement(tag);
    form.schema = {
      type: 'array',
      items: { type: 'object', properties: { glyph: { type: 'string', maxLength: 1 } } },
    };
    form.uischema = {
      type: 'Control',
      scope: '#',
      options: { table: true, cells: { glyph: { placeholder: 'One character' } } },
    };
    form.data = [{ glyph: '' }];
    form.addEventListener('change', ({ detail }) => {
      [form.glyphChange] = Array.isArray(detail) ? detail : [detail];
    });
    document.body.append(form);
  }, tag);
  const form = page.locator(tag).last();
  const glyph = form.locator('tbody').getByRole('textbox');
  await glyph.fill('😀');
  await glyph.press('Tab');
  await page.waitForFunction(
    (element) => element.glyphChange?.data[0].glyph === '😀',
    await form.elementHandle(),
  );
  await glyph.fill('😀😀');
  assert.equal(await glyph.inputValue(), '😀');
  if (tag.endsWith('vuetify')) {
    assert.deepEqual(
      await glyph.evaluate(
        async (input) => {
          const root = input.getRootNode();
          const host = root.host;
          input.focus();
          input.value = 'A';
          input.setSelectionRange(0, 1);
          input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
          const afterUpdate = new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              observer.disconnect();
              reject(new Error('The host configuration did not reach the text cell'));
            }, 2000);
            const observer = new MutationObserver(() => {
              if (!root.querySelector('[data-cell-host-update]')) return;
              observer.disconnect();
              clearTimeout(timeout);
              resolve({
                draft: input.value,
                committed: host.glyphChange.data[0].glyph,
                focused: root.activeElement === input,
                selection: [input.selectionStart, input.selectionEnd],
              });
            });
            observer.observe(root, { attributes: true, childList: true, subtree: true });
          });
          host.config = { vuetify: { 'v-text-field': { 'data-cell-host-update': 'true' } } };
          return await afterUpdate;
        },
        undefined,
        { timeout: 5000 },
      ),
      { draft: 'A', committed: '😀', focused: true, selection: [0, 1] },
    );
    await page.waitForFunction(
      (element) => element.glyphChange?.data[0].glyph === 'A',
      await form.elementHandle(),
    );
  }
  const committed = await glyph.inputValue();
  await glyph.evaluate((input) => {
    input.focus();
    input.value = 'B';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    const host = input.getRootNode().host;
    host.config = {
      antdv: { Input: { disabled: true } },
      shadcn: { Input: { disabled: true } },
      vuetify: { 'v-text-field': { disabled: true } },
    };
  });
  await glyph.and(form.locator(':disabled')).waitFor({ timeout: 5000 });
  assert.equal(await glyph.inputValue(), committed);
  assert.equal(await form.getByRole('button', { name: 'Clear value' }).count(), 0);
  assert.equal(await form.evaluate((el) => el.glyphChange.data[0].glyph), committed);
  await form.evaluate((element) => element.remove());
}

async function checkTableEditorNames(form, glyphCell, amountCell, amountRole) {
  const glyph = glyphCell.getByRole('textbox', { name: 'Glyph entry', exact: true });
  const amountName = (name) => amountCell.getByRole(amountRole, { name, exact: true });
  await glyph.waitFor({ timeout: 8000 });
  await amountName('Количество').waitFor({ timeout: 8000 });
  await form.evaluate((el) => (el.locale = 'en'));
  await amountName('Amount').waitFor({ timeout: 8000 });
  await form.evaluate((el) => (el.locale = 'bg'));
  await amountName('Количество').waitFor({ timeout: 8000 });
}

async function checkVuetifyCellClearLayout(tag, label, cells) {
  if (!tag.endsWith('vuetify')) return;
  for (const cell of cells) {
    const field = cell.locator('.v-field--variant-plain');
    const input = field.locator('input');
    const button = field.getByRole('button', { name: label, exact: true });
    const icon = button.locator('.mdi-close-circle');
    await input.focus();
    const [inputCenter, buttonBox, iconBox] = await Promise.all([
      input.evaluate((input) => {
        const { y, height } = input.getBoundingClientRect();
        const { paddingTop, paddingBottom } = getComputedStyle(input);
        return y + (height + parseFloat(paddingTop) - parseFloat(paddingBottom)) / 2;
      }),
      button.boundingBox(),
      icon.boundingBox(),
    ]);
    assert.ok(buttonBox.width >= iconBox.width && buttonBox.height >= iconBox.height);
    const iconCenter = iconBox.y + iconBox.height / 2;
    assert.ok(
      Math.abs(inputCenter - iconCenter) <= 2,
      `Clear icon center offset: ${iconCenter - inputCenter}px`,
    );
  }
}

export async function testTableTextClear(page, tag, grid = false) {
  const label = 'Изчистване на стойността';
  const rows = [
    { order: 2, glyph: '😀', locked: 'first', amount: 0 },
    { order: 1, glyph: 'B', locked: 'second', amount: 0 },
  ];
  await page.evaluate(
    ({ tag, grid, label, rows }) => {
      const form = document.createElement(tag);
      form.schema = {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            order: { type: 'integer' },
            glyph: { type: 'string', minLength: 1 },
            locked: { type: 'string' },
            amount: { type: 'number', i18n: 'table.amount' },
          },
          required: ['glyph'],
        },
      };
      const columns = [
        { field: 'order' },
        { field: 'glyph', headerName: 'Glyph entry' },
        { field: 'locked' },
        { field: 'amount' },
      ];
      form.uischema = {
        type: 'Control',
        scope: '#',
        options: {
          table: true,
          ...(grid
            ? {
                variant: 'ag-grid',
                agGridOptions: {
                  columnDefs: [{ field: 'order', sort: 'asc' }, ...columns.slice(1)],
                },
              }
            : { columnDefs: columns }),
          cells: { locked: { clearable: false } },
        },
      };
      form.data = rows;
      form.locale = 'bg';
      form.translations = {
        en: { 'control.clearValue': label },
        bg: { 'control.clearValue': label, 'table.amount.label': 'Количество' },
      };
      form.addEventListener('change', ({ detail }) => {
        [form.glyphChange] = Array.isArray(detail) ? detail : [detail];
      });
      document.body.append(form);
    },
    { tag, grid, label, rows },
  );
  const form = page.locator(tag).last();
  const row = grid
    ? form.locator('.ag-center-cols-container [row-index="0"]')
    : form.locator('[data-array-table-row="0"]');
  const column = (key, index) =>
    grid
      ? row.locator(`[col-id="${key}"]`)
      : row.locator('td:not([data-row-selection])').nth(index);
  const glyphCell = column('glyph', 1);
  const glyph = glyphCell.getByRole('textbox');
  const amountCell = column('amount', 3);
  const amount = amountCell.locator('input');
  const amountRole = tag.endsWith('vuetify') ? 'textbox' : 'spinbutton';
  const clear = glyphCell.getByRole('button', { name: label, exact: true });
  const sourceIndex = grid ? 1 : 0;
  const editorState = () =>
    glyph.evaluate((input) => ({
      focused: input.getRootNode().activeElement === input,
      selection: [input.selectionStart, input.selectionEnd],
      width: input.closest('[data-cell-content]').getBoundingClientRect().width,
    }));
  try {
    await checkTableEditorNames(form, glyphCell, amountCell, amountRole);
    await checkVuetifyCellClearLayout(tag, label, [glyphCell, amountCell]);
    assert.equal(await glyph.inputValue(), rows[sourceIndex].glyph);
    assert.equal(
      await column('locked', 2).getByRole('button', { name: label, exact: true }).count(),
      0,
    );
    await glyph.focus();
    await glyph.evaluate((input) => input.setSelectionRange(0, input.value.length));
    const beforeError = await editorState();
    const originalDescription = await glyph.getAttribute('aria-describedby');
    assert.equal(beforeError.focused, true);
    await form.evaluate((el, index) => {
      el.additionalErrors = [
        {
          instancePath: `/${index}/glyph`,
          schemaPath: '#/glyph',
          keyword: 'host',
          params: {},
          message: 'Check the value',
        },
      ];
    }, sourceIndex);
    const hostError = glyphCell.getByRole('button', {
      name: 'Validation error: Check the value',
      exact: true,
    });
    await hostError.waitFor();
    assert.equal(await glyph.getAttribute('aria-invalid'), 'true', `${tag} (AG Grid: ${grid})`);
    const descriptions = await glyph.evaluate((input) =>
      input
        .getAttribute('aria-describedby')
        ?.split(/\s+/)
        .map((id) => ({
          id,
          text: input.getRootNode().getElementById(id)?.textContent,
        })),
    );
    assert.ok(
      descriptions?.some(({ text }) => text === 'Check the value'),
      JSON.stringify(descriptions),
    );
    assert.deepEqual(await editorState(), beforeError);
    await form.evaluate((el) => (el.additionalErrors = []));
    await hostError.waitFor({ state: 'hidden' });
    assert.notEqual(await glyph.getAttribute('aria-invalid'), 'true');
    assert.equal(await glyph.getAttribute('aria-describedby'), originalDescription);
    assert.deepEqual(await editorState(), beforeError);
    await clearCellFromKeyboard(glyph, clear);
    assert.equal(await glyph.inputValue(), '');
    await page.waitForFunction(
      ({ tag, sourceIndex }) => {
        const latest = [...document.querySelectorAll(tag)].at(-1)?.glyphChange;
        return latest?.errors.some(
          ({ instancePath }) => instancePath.split('/')[1] === String(sourceIndex),
        );
      },
      { tag, sourceIndex },
    );
    const result = await form.evaluate((element) => element.glyphChange.data);
    assert.deepEqual(result[1 - sourceIndex], rows[1 - sourceIndex]);
    assert.equal(result[sourceIndex].glyph, grid && tag.endsWith('vuetify') ? '' : undefined);
    await clear.waitFor({ state: 'hidden' });
    await glyphCell.getByRole('button', { name: /^Validation error:/ }).waitFor();
    await glyph.fill('Fixed');
    await glyph.press('Tab');
    await glyphCell
      .getByRole('button', { name: /^Validation error:/ })
      .waitFor({ state: 'hidden' });
    if (grid) {
      const clearAmount = amountCell.getByRole('button', { name: label, exact: true });
      assert.equal(await amount.inputValue(), '0');
      await clearCellFromKeyboard(amount, clearAmount);
      await clearAmount.waitFor({ state: 'hidden' });
      assert.equal(await amount.inputValue(), '');
      const data = await form.evaluate((el) => el.glyphChange.data);
      assert.equal(Object.hasOwn(data[sourceIndex], 'amount'), false);
      assert.deepEqual(data[1 - sourceIndex], rows[1 - sourceIndex]);
    }
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function clearCellFromKeyboard(editor, clear) {
  const focus = editor.page().locator(':focus');
  await editor.press('Tab');
  await clear.and(focus).press('Shift+Tab', { timeout: 3500 });
  await editor.and(focus).waitFor();
  await editor.press('Tab');
  await clear.and(focus).press('Enter', { timeout: 3500 });
  await editor.and(focus).waitFor();
}

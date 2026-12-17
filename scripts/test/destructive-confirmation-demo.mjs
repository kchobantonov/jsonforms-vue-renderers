import { selectTableRow, tableRowDelete } from './table-row-removal.mjs';
import assert from 'node:assert/strict';
import data from '@chobantonov/jsonforms-extended-spec/examples/destructive-confirmation/data.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/destructive-confirmation/translations.json' with { type: 'json' };
import { downloadDemoForm } from './form-document.mjs';
import { oneOfTriggers, selectOneOf } from './oneof-select.mjs';

const text = translations.en;

function table(page, name) {
  return page.getByText(name, { exact: true }).locator('xpath=ancestor::*[@tabindex="-1"][1]');
}

async function respond(page, operation, answer) {
  const dialog = page.getByRole('dialog', {
    name: text[`confirm.${operation}.title`],
    exact: true,
  });
  await dialog.getByText(text[`confirm.${operation}.message`], { exact: true }).waitFor();
  await dialog.getByRole('button', { name: text[answer], exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
}

export async function testDestructiveConfirmationDemo(page, origin, tag, webcomponent) {
  await page.goto(
    `${origin}#/examples/spec-destructive-confirmation?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const order = table(page, 'Order lines');
  const orderLine = order.locator('[data-array-table-row="0"]');
  const orderDelete = tableRowDelete(order, orderLine, tag);
  await selectTableRow(orderLine, tag);
  await orderDelete.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);

  const noteDelete = page.getByRole('button', { name: 'Remove property', exact: true });
  await noteDelete.click();
  await respond(page, 'delete', 'confirm.decline');
  await noteDelete.and(page.locator(':focus')).waitFor();
  await orderDelete.click();
  await respond(page, 'delete', 'confirm.decline');
  await orderDelete.and(page.locator(':focus')).waitFor();
  assert.equal(
    await orderLine.locator('input:not([type="checkbox"])').first().inputValue(),
    data.lines[0].code,
  );

  await orderDelete.click();
  await respond(page, 'delete', 'confirm.accept');
  await orderLine.waitFor({ state: 'hidden' });
  const scratch = table(page, 'Scratch lines');
  const scratchLine = scratch.locator('[data-array-table-row="0"]');
  await selectTableRow(scratchLine, tag);
  await tableRowDelete(scratch, scratchLine, tag).click();
  await scratchLine.waitFor({ state: 'hidden', timeout: 5000 });
  assert.equal(await page.getByRole('dialog').count(), 0);

  await page.getByRole('tab', { name: 'Type changes', exact: true }).click();
  await selectOneOf(page, page.getByRole('combobox', { name: 'Payload', exact: true }), 'null');
  await respond(page, 'typeChange', 'confirm.decline');
  await selectOneOf(page, page.getByRole('combobox', { name: 'Reference', exact: true }), 'null');
  assert.equal(await page.getByRole('dialog').count(), 0);

  await page.getByRole('tab', { name: 'Branch changes', exact: true }).click();
  await selectOneOf(page, oneOfTriggers(page.locator('body')), 'By phone');
  await respond(page, 'branchChange', 'confirm.decline');

  await page.getByRole('tab', { name: 'Data', exact: true }).click();
  const { document } = await downloadDemoForm(page);
  assert.deepEqual(document.data, { ...data, lines: [], quietLines: [], scalar: null });
}

import assert from 'node:assert/strict';
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import groupConfig from '@chobantonov/jsonforms-extended-spec/examples/group-layout/config.json' with { type: 'json' };
import interpolationData from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/data.json' with { type: 'json' };
import { branchLengthMessage } from './branch-feedback.mjs';
import { activateClear } from './clear-button.mjs';
import { collectBrowserLineHits, mergeLineHits } from './browser-coverage.mjs';
import { selectOneOf, waitForOneOfLabel } from './oneof-select.mjs';
import { replaceJson } from './mixed-json.mjs';
import { mixedTreeRows } from './mixed-tree.mjs';
import { startMixedTreeRenameComposition } from './mixed-tree-rename.mjs';
import { finishComposition } from './text.mjs';
import { checkReadOnlySetting, expectDrawerClosed } from './demo-drawers.mjs';
import {
  testAppliedTranslations,
  testFormDocument,
  testImportedConfigSettings,
} from './form-document.mjs';
import { testEmbeddedJsonCompletions } from './monaco-diagnostics.mjs';
import { waitForMonacoSurface } from './monaco-themes.mjs';

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function serveDemo(root) {
  const server = createServer((request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const file = resolve(root, pathname === '/' ? 'index.html' : '.' + pathname);
    if (!file.startsWith(root + sep)) {
      response.writeHead(404).end();
      return;
    }
    createReadStream(file)
      .once('open', () =>
        response.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream'),
      )
      .once('error', () => response.writeHead(404).end())
      .pipe(response);
  });
  return new Promise((resolve, reject) =>
    server.listen(0, '127.0.0.1', () => resolve(server)).once('error', reject),
  );
}

export async function testInferenceExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}#/examples/spec-json-inference?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const tab = (name) =>
    page.getByRole('tab', { name }).or(page.getByRole('button', { name })).first();
  const panel = tag.endsWith('-vuetify') ? page.locator('.v-window-item--active') : page;
  const editor = panel.locator('.monaco-editor:visible');
  const lines = editor.locator('.view-lines');
  const apply = (name) =>
    panel.getByRole('button', { name: new RegExp(`^Apply(?: ${name})?$`, 'i') });
  const applyWhitespace = async (name) => {
    await replaceJson(page, editor, '   ');
    const view = await lines.elementHandle();
    try {
      await page.waitForFunction((el) => el.textContent.replace(/\u00a0/g, ' ') === '   ', view);
    } finally {
      await view.dispose();
    }
    await apply(name).click();
  };
  const demo = tab(/^Demo(?:\s|$)/);
  const name = page.getByRole('textbox', { name: 'Name', exact: true });
  const badge = demo.locator(
    tag.endsWith('-vuetify') ? '.v-badge [aria-describedby]' : '.demo-tab-validation',
  );
  const expectValidation = async (message) => {
    await badge.waitFor();
    if (tag.endsWith('-vuetify')) await badge.hover();
    await page.getByText(message).filter({ visible: true }).first().waitFor();
  };

  await tab('Data').click();
  await lines.waitFor();
  assert.equal((await lines.textContent()).trim(), '');
  await replaceJson(page, editor, '{"name":"Before"}');
  await apply('Data').click();
  await demo.click();
  await name.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.equal(await name.inputValue(), 'Before');
  await name.fill('');
  await name.press('Tab');
  await expectValidation(/required property|is required/i);
  await name.fill('Edited');
  await name.press('Tab');
  await badge.waitFor({ state: 'hidden' });

  await tab('Data').click();
  await lines.filter({ hasText: /Edited/ }).waitFor();
  await replaceJson(page, editor, '{"name":');
  await apply('Data').click();
  await page
    .getByText(/(?:SyntaxError|Unable to apply data)/)
    .first()
    .waitFor();
  await demo.click();
  assert.equal(await name.inputValue(), 'Edited');

  await tab('Schema').click();
  await lines.waitFor();
  assert.equal((await lines.textContent()).trim(), '');
  const constrained = { type: 'object', properties: { name: { type: 'string', minLength: 4 } } };
  await replaceJson(page, editor, JSON.stringify(constrained));
  await apply('Schema').click();
  await demo.click();
  await name.fill('x');
  await name.press('Tab');
  await expectValidation(/4 characters/i);
  await name.fill('Repaired');
  await name.press('Tab');
  await badge.waitFor({ state: 'hidden' });

  await tab('Schema').click();
  await applyWhitespace('Schema');
  await tab('Data').click();
  await lines.filter({ hasText: /Repaired/ }).waitFor();
  await replaceJson(page, editor, 'false');
  await apply('Data').click();
  await demo.click();
  const flag = page.getByRole('checkbox', { name: 'JSON value' });
  await flag.waitFor();
  assert.equal(await flag.isChecked(), false);
  await tab('Data').click();
  await applyWhitespace('Data');
  await demo.click();
  await flag.waitFor({ state: 'hidden' });
  await page.locator('[id$="-input-selector"], [id$="-type"]').waitFor();

  await tab('Data').click();
  await replaceJson(page, editor, '"false"');
  await apply('Data').click();
  await demo.click();
  const text = page.getByRole('textbox', { name: 'JSON value', exact: true });
  await text.waitFor();
  assert.equal(await text.inputValue(), 'false');
}

async function testMonacoExample(page, url, tag, webcomponent) {
  const vuetify = tag.endsWith('-vuetify');
  await page.emulateMedia({ colorScheme: 'light' });
  if (vuetify) {
    await page.addInitScript(() => localStorage.setItem('vuetify-example-theme', 'shrine'));
  }
  const worker = vuetify ? 'html' : 'ts';
  const filename = new RegExp(`/${worker}\\.worker-[^/]+\\.js$`);
  const [response] = await Promise.all([
    page.waitForResponse((candidate) => {
      const asset = new URL(candidate.url());
      return asset.origin === new URL(url).origin && filename.test(asset.pathname);
    }),
    page.goto(
      `${url}?fixture=monaco#/examples/monaco-editor?drawer=false&use-webcomponent=${webcomponent}`,
    ),
  ]);
  assert.ok(response.ok(), `${worker} worker returned ${response.status()}`);

  const input = page.getByRole('textbox', {
    name: vuetify ? 'HTML' : 'Dynamic language editor',
    exact: true,
  });
  const editor = page.locator('.monaco-editor').filter({ has: input });
  const light = vuetify ? 'rgb(255, 251, 247)' : 'rgb(255, 255, 255)';
  const dark = vuetify ? 'rgb(62, 39, 35)' : 'rgb(30, 30, 30)';
  await waitForMonacoSurface(editor, light);
  if (vuetify) {
    const basicJavaScript = page.getByRole('textbox', {
      name: 'JavaScript (default theme, auto-grow)',
      exact: true,
    });
    await waitForMonacoSurface(
      page.locator('.monaco-editor').filter({ has: basicJavaScript }),
      'rgb(255, 255, 255)',
    );
  }
  const model = await editor.getAttribute('data-uri');
  const lines = editor.locator('.view-lines');
  const original = await lines.textContent();
  assert.ok(model && original?.trim());
  await input.focus();

  await page.emulateMedia({ colorScheme: 'dark' });
  await waitForMonacoSurface(editor, dark);
  assert.equal(await editor.getAttribute('data-uri'), model);
  assert.equal(await lines.textContent(), original);
  assert.equal(await input.evaluate((el) => el.getRootNode().activeElement === el), true);
}

export async function testTableDetailExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=details#/examples/spec-table-row-details?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const editContact = page.getByRole('button', { name: 'Edit Contact', exact: true }).first();
  await editContact.press('Enter');
  const dialog = page.getByRole('dialog');
  await dialog.and(page.locator(':focus')).waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.ok(Math.abs((await dialog.boundingBox()).width - 720) < 2);
  const city = dialog.getByRole('textbox', { name: 'City', exact: true });
  await city.fill('Retained draft');
  const beforeMove = await dialog.boundingBox();
  await dialog.getByRole('heading').press('ArrowRight');
  assert.ok(Math.abs((await dialog.boundingBox()).x - beforeMove.x - 16) < 1);
  assert.equal(await city.inputValue(), 'Retained draft');
  await page.setViewportSize({ width: 390, height: 600 });
  await dialog.getByRole('button', { name: 'Maximize', exact: true }).click();
  const bounds = await dialog.boundingBox();
  assert.ok(bounds.x >= 11 && bounds.x + bounds.width <= 379);
  assert.ok(bounds.y >= 11 && bounds.y + bounds.height <= 589);
  assert.equal(await city.inputValue(), 'Retained draft');
  await dialog.getByRole('button', { name: 'Restore', exact: true }).click();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await editContact.and(page.locator(':focus')).waitFor();
  await editContact.press('Enter');
  assert.equal(await city.inputValue(), 'Boston');
  await city.press('Tab');
  const clear = dialog.getByRole('button', { name: 'Clear value', exact: true });
  await clear.and(page.locator(':focus')).press('Enter');
  await city.and(page.locator(':focus')).waitFor();
  assert.equal(await city.inputValue(), '');
  await city.fill('Updated from the demo');
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await page
    .getByText(/Updated from the demo ·/)
    .first()
    .waitFor();

  const row = page.locator('[data-array-table-row]').first();
  const inline = row.getByRole('textbox').first();
  assert.ok(await inline.inputValue());
  await inline.press('Tab');
  await row
    .getByRole('button', { name: 'Clear value', exact: true })
    .and(page.locator(':focus'))
    .press('Enter');
  await inline.and(page.locator(':focus')).waitFor();
  assert.equal(await inline.inputValue(), '');
}

async function testOneOfExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=oneof#/examples/spec-combinators?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const selector = page.getByRole('combobox', { name: 'Who to contact', exact: true });
  await waitForOneOfLabel(
    page.locator('[data-oneof-field]').filter({ has: selector }),
    'Email contact',
  );
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  const email = page.getByRole('textbox', { name: 'Email address', exact: true });
  const name = page.getByRole('textbox', { name: 'Contact name', exact: true });
  assert.equal(await email.inputValue(), 'alex.moreau@example.com');
  await selectOneOf(page, selector, 'Phone contact');
  const confirmation = page.getByRole('dialog', { name: 'Change the contact method?' });
  await confirmation.getByRole('button', { name: 'No', exact: true }).click();
  await waitForOneOfLabel(
    page.locator('[data-oneof-field]').filter({ has: selector }),
    'Email contact',
  );
  await selector.press('Tab');
  await page
    .getByRole('button', { name: 'Clear value', exact: true })
    .and(page.locator(':focus'))
    .press('Enter');
  await confirmation.getByRole('button', { name: 'Yes', exact: true }).click();
  await selector.and(page.locator(':focus')).waitFor();
  await email.waitFor({ state: 'hidden' });
  assert.equal(await name.inputValue(), 'Alex Moreau');

  const scalarTab = page.getByRole('tab', { name: 'One input, several alternatives' });
  await scalarTab.click();
  const attendance = page.locator('input[id*="/properties/attendees"][id$="-input"]');
  await attendance.fill('30');
  await attendance.press('Tab');
  await page.getByText('Enter up to 12 attendees, or 50 and over.', { exact: true }).waitFor();
  await attendance.fill('55');
  await attendance.press('Tab');
  await page
    .getByText('Enter up to 12 attendees, or 50 and over.', { exact: true })
    .waitFor({ state: 'hidden' });
}

async function testBranchFeedbackExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}#/examples/spec-mixed-control?drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page.getByRole('tab', { name: 'Branch feedback', exact: true }).click();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  const short = page.getByRole('tab', { name: 'Short text', exact: true });
  const long = page.getByRole('tab', { name: 'Long text', exact: true });
  await short.nth(0).click();
  await short.nth(1).click();
  const error = page.getByText(branchLengthMessage);
  await error.waitFor();
  assert.equal(await error.count(), 1);
  const feedbackValues = await page
    .locator('input[id*="/properties/text"]:visible')
    .evaluateAll((inputs) => inputs.map((input) => input.value));
  assert.deepEqual(feedbackValues, ['Longer text', 'Longer text']);
  await long.nth(0).click();
  await error.waitFor({ state: 'hidden' });
}

async function testMixedTreeFilterExample(page, tag) {
  const family = tag.split('-').at(-1);
  const viewport = page.viewportSize();
  try {
    await page.setViewportSize({ ...viewport, width: 420 });
    await page.getByRole('tab', { name: 'Structured values', exact: true }).press('Enter');
    const tree = page.locator(`.jsonforms-${family}-mixed-tree-pane:visible`);
    const { rows, root, descendants } = mixedTreeRows(tree, family);
    const search = tree.getByPlaceholder('Search tree...');
    await root.waitFor();
    await search.fill('supplier');
    await descendants.first().waitFor({ state: 'hidden' });
    await root.getByRole('button', { name: 'Show primitive values' }).press('Space');
    await rows.getByText('supplier', { exact: true }).click();
    const detail = page.locator(`.jsonforms-${family}-mixed-detail-pane:visible`);
    assert.equal(await detail.getByRole('textbox').inputValue(), 'Cascade Supplies');
    for (const pane of [tree, detail]) {
      assert.ok(
        await pane.evaluate((element) => {
          const style = getComputedStyle(element);
          return style.overflowY === 'auto' && style.maxBlockSize !== 'none';
        }),
      );
    }
    assert.equal(
      await detail.evaluate((element) => getComputedStyle(element).containerName),
      'jsonforms-mixed-detail',
    );

    const supplier = page.getByText('supplier', { exact: true });
    await rows
      .filter({ has: supplier })
      .getByRole('button', { name: 'Rename', exact: true })
      .click();
    const rename = tree.getByRole('textbox', { name: 'Rename', exact: true });
    await startMixedTreeRenameComposition(rename, '取引先');
    await finishComposition(rename, '取引先');
    await rename.press('Escape');
    await rows.getByText('supplier', { exact: true }).waitFor();
    assert.equal(await detail.getByRole('textbox').inputValue(), 'Cascade Supplies');

    await search.fill('');
    await detail
      .getByRole('navigation', { name: 'Value path', exact: true })
      .getByRole('link', { name: 'Root', exact: true })
      .press('Enter');
    await detail.getByRole('button', { name: 'View in tree', exact: true }).press('Enter');
    const selector = detail.getByRole('combobox', { name: /milestones/i });
    await selector.waitFor();
    await detail.locator('input[value="Portland"]').waitFor();
    await selectOneOf(page, selector, 'string');
    const confirmation = page.getByRole('dialog', { name: 'Change value type?' });
    assert.notEqual(await confirmation.evaluate((el) => el.tagName), 'DIALOG');
    await confirmation.getByRole('button', { name: 'Cancel', exact: true }).press('Escape');
    await confirmation.waitFor({ state: 'hidden' });
    await selector.and(page.locator(':focus')).waitFor();
    await detail.locator('input[value="Portland"]').waitFor();
  } finally {
    await page.setViewportSize(viewport);
  }
}

export async function testMixedDemo(page, url, tag, webcomponent) {
  await testBranchFeedbackExample(page, url, tag, webcomponent);
  await testMixedTreeFilterExample(page, tag);
}

export async function testRecursiveTreeExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=recursive-tree#/examples/spec-recursive-tree?drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page.getByRole('tab', { name: 'Tree editor', exact: true }).click();
  const tree = page.locator('[data-recursive-tree]:visible');
  const nav = tree.getByRole('navigation');
  const editor = tree.locator('.jsonforms-recursive-detail');
  const name = editor.getByRole('textbox', { name: 'Name', exact: true });
  await nav.getByRole('button', { name: 'Archive', exact: true }).click();
  assert.equal(await name.inputValue(), 'Archive');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await editor.getByRole('button', { name: 'notes.txt', exact: true }).click();
  assert.equal(await name.inputValue(), 'notes.txt');
  assert.equal(await editor.getByRole('textbox', { name: 'Content' }).inputValue(), 'Saved notes');
  const selected = nav.getByRole('treeitem', { name: 'notes.txt', exact: true });
  assert.equal(await selected.getAttribute('aria-selected'), 'true');
  const box = await tree.boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= page.viewportSize().width + 1);
}

async function testRecursiveObjectExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=recursive-object#/examples/recursive-object?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const fields = page.getByRole('textbox', { name: 'Name', exact: true });
  await fields.nth(1).waitFor();
  assert.deepEqual(await fields.evaluateAll((inputs) => inputs.map((input) => input.value)), [
    'Root',
    'Leaf',
  ]);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await page.getByRole('button', { name: 'Create object', exact: true }).click();
  await fields.nth(2).fill('Created in the demo');
  await fields.nth(2).press('Tab');
  assert.equal(await fields.count(), 3);
  assert.equal(await fields.nth(2).inputValue(), 'Created in the demo');
}

async function testSchemaResourcesExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=schema-resources&webcomponent=${webcomponent}#/examples/schema-resources?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const fields = page.getByRole('textbox', { name: 'Node label', exact: true });
  const leaf = fields.nth(1);
  await leaf.waitFor();
  assert.deepEqual(await fields.evaluateAll((inputs) => inputs.map((input) => input.value)), [
    'Root',
    'Leaf',
  ]);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await leaf.fill('x');
  await leaf.press('Tab');
  const feedback = page.getByText('must NOT be shorter than 2 characters', { exact: true }).first();
  await feedback.waitFor();
  await leaf.fill('Renamed');
  await leaf.press('Tab');
  await feedback.waitFor({ state: 'hidden' });
  assert.equal(await fields.first().inputValue(), 'Root');
  assert.equal(await leaf.inputValue(), 'Renamed');
}

async function testTemporalClearingExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=temporal-clear&webcomponent=${webcomponent}#/examples/spec-temporal-controls?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const field = page.getByRole('textbox', { name: 'Appointment date', exact: true });
  await field.waitFor();
  assert.ok(await field.inputValue());
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await field.focus();
  const clear = page
    .getByRole('button', { name: 'Clear value', exact: true })
    .and(page.locator(':focus'));
  for (let steps = 0; steps < 3 && (await clear.count()) === 0; steps++) {
    await page.keyboard.press('Tab');
  }
  await clear.press('Enter', { timeout: 4000 });
  await field.and(page.locator(':focus')).waitFor();
  assert.equal(await field.inputValue(), '');

  const duration = page.locator(
    'input[id*="/properties/schemaBased/properties/duration"][id$="-input"]',
  );
  await duration.waitFor();
  assert.ok(await duration.inputValue());
  await duration.focus();
  await activateClear(page, page.getByRole('button', { name: 'Clear duration', exact: true }));
  await duration.and(page.locator(':focus')).waitFor();
  assert.equal(await duration.inputValue(), '');
}

async function testSuggestionClearingExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=suggestion-clear&webcomponent=${webcomponent}#/examples/anyOf_simple?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const field = page.locator('[id*="/properties/foo"][id$="-input"]').last();
  await field.waitFor();
  assert.equal(await field.inputValue(), 'foo');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await field.focus();
  await activateClear(page, page.getByRole('button', { name: 'Clear value', exact: true }));
  await field.and(page.locator(':focus')).waitFor();
  assert.equal(await field.inputValue(), '');
}

async function testChoiceClearingExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=choice-clear&webcomponent=${webcomponent}#/examples/spec-choice-controls?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const field = page.getByRole('radio', { name: 'Express', exact: true });
  await field.waitFor();
  assert.ok(await field.isChecked());
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await field.focus();
  const clear = page.getByRole('button', { name: 'Clear value', exact: true });
  await activateClear(page, clear);
  await field.and(page.locator(':focus')).waitFor();
  assert.equal(await field.isChecked(), false);
  await clear.waitFor({ state: 'hidden' });
}

async function testChoiceCardsClearingExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=choice-card-clear&webcomponent=${webcomponent}#/examples/spec-choice-controls?drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page.getByRole('tab', { name: 'Choice cards', exact: true }).press('Enter');
  const card = page.getByRole('radio', { name: 'Approve', exact: true });
  const cardGroup = page.locator('.jsonforms-card-field').filter({ has: card });
  const clearCard = cardGroup.getByRole('button', { name: 'Clear value', exact: true });
  const [surface, button] = tag.endsWith('-antdv')
    ? ['.ant-card', '.ant-btn']
    : tag.endsWith('-vuetify')
      ? ['.v-card', '.v-btn']
      : ['[data-slot="field"]', '[data-slot="button"]'];
  assert.ok(await cardGroup.locator(`.jsonforms-card-surface${surface}`).count());
  assert.ok(await clearCard.evaluate((element, selector) => element.matches(selector), button));
  assert.ok(await card.isChecked());
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await card.scrollIntoViewIfNeeded();
  await card.focus();
  const action = await clearCard.boundingBox();
  assert.ok(action && action.x >= 0 && action.x + action.width <= page.viewportSize().width);
  await activateClear(page, clearCard);
  await card.and(page.locator(':focus')).waitFor();
  assert.equal(await cardGroup.getByRole('radio', { checked: true }).count(), 0);
  await clearCard.waitFor({ state: 'detached' });
}

async function testCategorizationExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=categorization&webcomponent=${webcomponent}#/examples/spec-categorization?drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page.getByRole('tab', { name: /^Accordion/ }).press('Enter');
  const planning = page.getByRole('button', { name: /^Planning/ });
  const contact = page.getByRole('button', { name: /^Contact/ });
  const city = page.getByRole('textbox', { name: 'Office city', exact: true });
  await city.waitFor();
  assert.equal(await city.inputValue(), 'Manchester');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.equal(await planning.getAttribute('aria-expanded'), 'true');
  await planning.press('Enter');
  await city.waitFor({ state: 'hidden' });
  assert.equal(await planning.getAttribute('aria-expanded'), 'false');
  assert.equal(await contact.getAttribute('aria-expanded'), 'false');
  await contact.press('Enter');
  await page.getByRole('textbox', { name: 'Contact name', exact: true }).waitFor();
  assert.equal(await contact.getAttribute('aria-expanded'), 'true');
}

async function testGroupDefaultsExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=group-defaults#/examples/spec-group-layout?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const section = page.getByRole('tab', { name: 'Contact group', exact: true });
  const mainTab = (name) =>
    page.getByRole('tab', { name }).or(page.getByRole('button', { name })).first();
  const field = page.getByRole('textbox', { name: /^contact name$/i });
  const toggle = page
    .getByRole('button', {
      name: tag.endsWith('-vuetify') ? /^Contact$/i : /\bContact\b/i,
    })
    .and(page.locator('[aria-expanded]'));
  await section.press('Enter');
  await field.waitFor();
  const original = await field.inputValue();

  await mainTab(/^Config$/).press('Enter');
  const panel = tag.endsWith('-vuetify') ? page.locator('.v-window-item--active') : page;
  await replaceJson(
    page,
    panel.locator('.monaco-editor:visible'),
    JSON.stringify({
      ...groupConfig,
      jsonformsExtended: { ...groupConfig.jsonformsExtended, group: { collapsed: true } },
    }),
  );
  await panel.getByRole('button', { name: /^Apply(?: Config)?$/i }).click();
  await mainTab(/^Demo(?:\s|$)/).press('Enter');
  await section.press('Enter');
  await toggle.and(page.locator('[aria-expanded="false"]')).waitFor();
  await field.waitFor({ state: 'hidden' });
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await toggle.press('Space');
  await field.waitFor();
  assert.equal(await field.inputValue(), original);
}

async function testArrayChoiceClearingExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=array-choice-clear&webcomponent=${webcomponent}#/examples/spec-array-choices?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const field = page
    .getByRole('combobox', { name: 'Alert channels', exact: true })
    .or(page.locator('[id*="/properties/alerts"][id$="-input"]'))
    .last();
  await field.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await field.focus();
  const clear = page.getByRole('button', { name: 'Clear value', exact: true });
  const focused = clear.and(page.locator(':focus'));
  await field.press('Tab');
  const button = await focused.elementHandle();
  try {
    await focused.press('Enter');
    await field.and(page.locator(':focus')).waitFor();
    await page.waitForFunction((action) => !action.isConnected, button);
  } finally {
    await button.dispose();
  }
}

async function testInputAdornmentsExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}#/examples/spec-input-adornments?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const field = page.locator('input[id$="weight-input"]:visible');
  const help = page.getByRole('img', { name: 'About weight', exact: true }).first();
  await help.focus();
  await page.getByText('Enter unpackaged weight.', { exact: true }).first().waitFor();
  assert.equal(await field.inputValue(), '2.4');
  await page.getByRole('img', { name: 'About date-time', exact: true }).first().waitFor();
  await page.getByRole('img', { name: 'About time', exact: true }).first().waitFor();
  await page.getByRole('img', { name: 'About duration', exact: true }).first().focus();
  await page.getByText('Enter an ISO 8601 duration.', { exact: true }).first().waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

async function testCronExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=cron#/examples/spec-cron-control?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const stock = page.locator('input[id$="stockSync-input"]:visible');
  await stock.waitFor();
  const trigger = page.getByRole('button', { name: 'Choose a schedule', exact: true }).first();
  await trigger.click();
  const picker = page.getByRole('group', { name: 'Choose a schedule', exact: true });
  await picker.waitFor();
  assert.equal(await picker.getByRole('combobox', { name: 'Repeats' }).inputValue(), 'hour');
  await picker.getByRole('button', { name: 'Apply', exact: true }).click();
  assert.equal(await stock.inputValue(), '0 0/15 * * * *');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

async function testPrimitiveExamples(page, url, tag, webcomponent) {
  const mode = `?drawer=false&use-webcomponent=${webcomponent}`;
  await page.goto(`${url}?fixture=boolean#/examples/spec-boolean-controls${mode}`);
  const newsletter = page.locator('[id$="newsletter-input"]:visible');
  await newsletter.waitFor();
  assert.equal(
    await newsletter.evaluate(
      (el) =>
        el.indeterminate ||
        el.getAttribute('aria-checked') === 'mixed' ||
        el.dataset.state === 'indeterminate',
    ),
    true,
  );
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);

  await page.goto(`${url}?fixture=null#/examples/spec-null-control${mode}`);
  const surcharge = page.locator('[id$="noSurcharge-input"]:visible');
  await surcharge.waitFor();
  const nullState = page.locator('.jsonforms-primitive-presence:has([id$="noSurcharge-input"])');
  await nullState.getByText('Set to null', { exact: true }).waitFor();
  await surcharge.press('Space');
  await nullState.getByText('Not set', { exact: true }).waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

async function testHorizontalSizingExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=horizontal-sizing#/examples/horizontal-sizing?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const labelSlot = page
    .locator('.jsonforms-portable-horizontal-item')
    .filter({ hasText: 'Quarter-width label' });
  await labelSlot.waitFor();
  const { label, row, gap } = await labelSlot.evaluate((el) => ({
    label: el.getBoundingClientRect().width,
    row: el.parentElement.getBoundingClientRect().width,
    gap: Number.parseFloat(getComputedStyle(el.parentElement).columnGap),
  }));
  assert.equal(gap, 16);
  assert.ok(Math.abs(label - (row / 4 - 12)) < 0.1);
  if (tag.endsWith('-antdv')) {
    const margins = await page
      .locator('.jsonforms-portable-layout-item > .jsonforms-antdv-control-item')
      .evaluateAll((fields) => fields.map((field) => getComputedStyle(field).marginBlockEnd));
    assert.ok(margins.length > 0);
    assert.ok(margins.every((margin) => margin === '0px'));
  }
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

async function testSpecLayoutSizingExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=spec-layout-sizing#/examples/spec-layout-sizing?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const reference = page.locator('input[id$="reference-input"]:visible');
  await reference.waitFor();
  assert.equal(await reference.inputValue(), 'CN-88213');
  const sizes = await reference.evaluate((el) => {
    const slot = el.closest('.jsonforms-portable-horizontal-item');
    const row = slot.parentElement;
    const outer = row.closest('.jsonforms-portable-layout[style*="1.5rem"]');
    return {
      slot: slot.getBoundingClientRect().width,
      row: row.getBoundingClientRect().width,
      gap: getComputedStyle(row).columnGap,
      outerGap: getComputedStyle(outer).rowGap,
    };
  });
  assert.ok(Math.abs(sizes.slot - (sizes.row / 4 - 12)) < 0.1);
  assert.equal(sizes.gap, '16px');
  assert.equal(sizes.outerGap, '24px');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

async function testSplitLayoutExample(page, url, tag, webcomponent) {
  await page.setViewportSize({ width: 1280, height: 880 });
  await page.goto(
    `${url}?fixture=split-layout#/examples/split-layout?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const row = page.locator('[data-split-layout="row"]');
  const column = page.locator('[data-split-layout="column"]');
  const first = row.locator('[data-split-pane="0"]');
  await first.getByRole('textbox', { name: /First Name/ }).waitFor();
  assert.equal((await first.boundingBox()).width, 220);
  const divider = row.getByRole('separator').first();
  await divider.press('ArrowRight');
  assert.ok((await first.boundingBox()).width > 220);
  await column.getByRole('separator').first().waitFor();
  assert.equal((await column.locator('[data-split-pane="0"]').boundingBox()).height, 96);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

async function testConditionalFieldsExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=conditional-fields#/examples/spec-conditional-fields?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const active = tag.endsWith('-vuetify')
    ? ':not(.v-window-item:not(.v-window-item--active) *)'
    : '';
  const visible = (selector) => page.locator(`${selector}${active}:visible`);
  const field = (name) => visible(`input[id^="#/properties/${name}"][id$="-input"]`);
  const choose = async (customerType) => {
    const trigger = visible('[id^="#/properties/customerType"][id$="-input"]');
    if (await trigger.evaluate((el) => el.tagName === 'SELECT')) {
      await trigger.selectOption(customerType.toLowerCase());
      return;
    }
    await trigger.press('ArrowDown');
    const label = new RegExp(`^${customerType}$`, 'i');
    const option = tag.endsWith('-antdv')
      ? page.locator('.ant-select-item-option').getByText(label)
      : page.getByRole('option', { name: label });
    await option.click();
  };
  const vat = field('vatNumber');
  const nickname = field('nickname');
  await page.getByRole('tab', { name: 'Generated fields', exact: true }).waitFor();
  await vat.waitFor();
  assert.equal(await vat.inputValue(), 'VAT123');
  await choose('Personal');
  await nickname.waitFor();
  await vat.waitFor({ state: 'hidden' });
  for (const section of ['Direct layout', 'Authored placement']) {
    await page.getByRole('tab', { name: section, exact: true }).click();
    await nickname.waitFor();
    assert.equal(await field('name').inputValue(), 'Ada');
  }
  await choose('Business');
  await vat.waitFor();
  await nickname.waitFor({ state: 'hidden' });
  assert.equal(await vat.inputValue(), 'VAT123');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

async function testLabelInterpolationExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}#/examples/spec-label-interpolation?drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page.getByRole('tab', { name: 'Both together', exact: true }).click();
  const profile = page.getByRole('link', { name: 'Northwind Books', exact: true });
  const id = page.locator('input[id^="#/properties/accountId"]:visible');
  await profile.waitFor();
  const prefix = '#/users/';
  assert.equal(
    decodeURIComponent((await profile.getAttribute('href')).slice(prefix.length)),
    await id.inputValue(),
  );
  const changedId = "A/)B('";
  await id.fill(changedId);
  await id.press('Tab');
  const link = await profile.elementHandle();
  try {
    await page.waitForFunction(
      ([link, prefix, id]) => {
        const href = link.getAttribute('href');
        return href?.startsWith(prefix) && decodeURIComponent(href.slice(prefix.length)) === id;
      },
      [link, prefix, changedId],
    );
  } finally {
    await link.dispose();
  }
  await page.getByRole('tab', { name: 'Locale and translation', exact: true }).click();
  const meeting = page.locator('input[id^="#/properties/meetingAt"]:visible');
  await meeting.waitFor();
  const formatted = await page.evaluate(
    (value) =>
      new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(value),
      ),
    interpolationData.meetingAt,
  );
  await page.getByText(`Meeting: ${formatted}.`, { exact: true }).waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

async function testButtonExample(page, url, tag, webcomponent) {
  await page.goto(`${url}#/examples/button?drawer=false&use-webcomponent=${webcomponent}`);
  const vuetify = tag.endsWith('-vuetify');
  const field = vuetify
    ? page.getByRole('textbox', { name: /^Username\b/i })
    : page.getByRole('textbox', { name: 'Status', exact: true });
  await field.waitFor();
  const expected = vuetify ? '' : 'Updated from inline script';
  if (vuetify) assert.equal(await field.inputValue(), 'john.doe@email.com');
  const input = await field.elementHandle();
  try {
    await page.getByRole('button', { name: vuetify ? 'Clear' : 'Run Script', exact: true }).click();
    await page.waitForFunction(([input, expected]) => input.value === expected, [input, expected]);
    assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  } finally {
    await input.dispose();
  }

  if (vuetify) {
    await field.fill('john.doe@email.com');
    await page.locator('input[type="password"]').fill('example-password');
    await page.locator('input[type="password"]').press('Tab');
  }
  await page
    .getByRole('button', { name: vuetify ? 'Simulate Login' : 'Simulate Submit', exact: true })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Submit', exact: true });
  await dialog.getByText('Please wait, action in progress...', { exact: true }).waitFor();
  await dialog.getByText(/^Action complete!/).waitFor();
  await dialog.getByRole('button', { name: 'OK', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await field.inputValue(), vuetify ? 'john.doe@email.com' : '');
  if (!vuetify) {
    await page.getByRole('button', { name: 'Switch to Bulgarian', exact: true }).click();
    await page.getByRole('button', { name: 'Симулирай заявка', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Превключи на английски', exact: true }).click();
    await page.getByRole('button', { name: 'Simulate Submit', exact: true }).waitFor();
  }
}

async function testDemoNavigation(page, url, tag, webcomponent) {
  const route = '#/examples/spec-input-adornments';
  const preferences = `drawer=false&use-webcomponent=${webcomponent}&read-only=false`;
  await page.goto(`${url}?read-only=true${route}?${preferences}&active-tab=uiSchema`);
  await page.locator('.monaco-editor:visible .view-lines').first().waitFor();

  const tab = (name) =>
    page
      .getByRole('tab', { name, exact: true })
      .or(page.getByRole('button', { name, exact: true }))
      .first();
  await tab('Demo').click();
  await page.waitForFunction(() => !window.location.hash.includes('active-tab'));
  const weight = page.locator('input[id$="weight-input"]:visible');
  assert.ok(await weight.isEditable());
  await weight.fill('3.6');
  await weight.press('Tab');

  await page.evaluate((hash) => {
    window.location.hash = hash;
  }, `${route}?${preferences}&active-tab=uiSchemas`);
  await page.locator('.monaco-editor:visible .view-lines').first().waitFor();
  await page.goBack();
  await weight.waitFor();
  assert.equal(await weight.inputValue(), '3.6');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await page.goForward();
  await page.locator('.monaco-editor:visible .view-lines').first().waitFor();
}

async function testDemoSpec13(page, origin, tag, webcomponent) {
  const mode = `?drawer=false&use-webcomponent=${webcomponent}`;
  await page.goto(`${origin}#/examples/spec-signature-capture${mode}`);
  await page.getByRole('button', { name: 'Tap to sign', exact: true }).waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  const field = page.getByRole('group', { name: 'New signature', exact: true });
  await field.getByRole('button', { name: 'Tap to sign', exact: true }).click();
  const canvas = field.locator('[data-signature-surface]');
  await canvas.waitFor();
  const bounds = await canvas.boundingBox();
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await field.getByRole('button', { name: 'Accept', exact: true }).click();
  await field.getByRole('img', { name: 'Saved signature' }).waitFor();
  await testEmbeddedJsonExample(page, origin, tag, webcomponent);
}

async function testEmbeddedJsonExample(page, origin, tag, webcomponent) {
  const mode = `?drawer=false&use-webcomponent=${webcomponent}`;
  await page.goto(`${origin}?fixture=embedded-json#/examples/spec-code-editor${mode}`);
  await page.getByRole('tab', { name: 'JSON string', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Server configuration', exact: true });
  const editor = page.locator('.monaco-editor:visible').filter({ has: input });
  await replaceJson(page, editor, '{"host":"localhost","port":70000}');
  // The Vuetify demo sets schema diagnostics to errors for its workspace editors.
  await editor.locator('.squiggly-warning, .squiggly-error').first().waitFor();
  await testEmbeddedJsonCompletions(page, editor);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

export async function testDemoMonaco(page, origin, tag, webcomponent) {
  await testMonacoExample(page, origin, tag, webcomponent);
  await testEmbeddedJsonExample(page, origin, tag, webcomponent);
}

async function testWorkspaceFormDocument(page, origin, tag, webcomponent) {
  await testFormDocument(page, origin, webcomponent);
  await page.getByRole('tab', { name: 'Demo', exact: true }).click();
  await testImportedConfigSettings(page);
  if (tag !== 'jsonforms-vue-vuetify') await testAppliedTranslations(page, tag);
}

async function testDemoWorkspace(page, origin, tag, webcomponent) {
  await testDemoNavigation(page, origin, tag, webcomponent);
  await testInferenceExample(page, origin, tag, webcomponent);
  await testSchemaResourcesExample(page, origin, tag, webcomponent);
  await testButtonExample(page, origin, tag, webcomponent);
  await testWorkspaceFormDocument(page, origin, tag, webcomponent);
  await testDemoSpec13(page, origin, tag, webcomponent);
  await testWorkspacePanels(page, origin, tag, webcomponent);
}

export async function testShadcnWorkspace(page, origin, tag, webcomponent) {
  await testShadcnNavigationShell(page, origin);
  await testInferenceExample(page, origin, tag, webcomponent);
  await testFormDocument(page, origin, webcomponent);
  await testShadcnSettings(page);
  await page.reload();
  await testWorkspaceFormDocument(page, origin, tag, webcomponent);
  await testWorkspacePanels(page, origin, tag, webcomponent);
}

async function testShadcnSettings(page) {
  await page.getByRole('tab', { name: 'Demo', exact: true }).click();
  const field = page.getByRole('textbox', { name: 'Imported name' });
  await field.waitFor();
  const before = await field.inputValue();
  const trigger = page.getByRole('button', { name: 'Settings', exact: true });
  await trigger.click();
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  await drawer.getByText('Change the demo layout and how the form is rendered.').waitFor();

  const collapse = drawer.getByRole('checkbox', { name: 'Collapse new array items', exact: true });
  assert.equal(await collapse.isChecked(), true);
  await collapse.uncheck();
  assert.equal(await collapse.isChecked(), false);
  for (const name of [
    'Hide array summary validation',
    'Collapse arrays initially',
    'Hide array item avatar',
  ]) {
    const option = drawer.getByRole('checkbox', { name, exact: true });
    await option.check();
    assert.equal(await option.isChecked(), true);
  }
  const direction = drawer.getByRole('checkbox', { name: 'RTL direction' });
  await direction.check();
  assert.equal(await page.locator('.app-shell').getAttribute('dir'), 'rtl');
  await direction.uncheck();
  const locale = drawer.getByLabel('Locale', { exact: true });
  await locale.selectOption('de');
  assert.equal(await locale.inputValue(), 'de');
  await locale.selectOption('en');
  const layout = drawer.getByLabel('Demo layout', { exact: true });
  await layout.selectOption('demo-and-data');
  assert.equal(await layout.inputValue(), 'demo-and-data');
  await layout.selectOption('');

  const readonly = drawer.getByRole('checkbox', { name: 'Read-only', exact: true });
  await checkReadOnlySetting(page, drawer, trigger, readonly, field, before);

  await trigger.click();
  await readonly.uncheck();
  await drawer.getByRole('button', { name: 'Close settings' }).click();
  await drawer.waitFor({ state: 'hidden' });
  assert.equal(await field.isEditable(), true);

  await trigger.click();
  await drawer.waitFor();
  await page.locator('[data-slot="dialog-overlay"]').click({ position: { x: 10, y: 100 } });
  await expectDrawerClosed(page, drawer, trigger);
}

async function testShadcnNavigationShell(page, origin) {
  await page.goto(`${origin}#/?drawer=false`);
  await page.getByText('More Forms. Less Code.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Open Demo' }).click();
  await page.getByRole('button', { name: 'Show form only' }).click();
  await page.getByRole('tablist', { name: 'Example workspace' }).waitFor({ state: 'hidden' });
  const restore = page.getByRole('button', { name: 'Show full app' });
  assert.equal(await restore.getAttribute('aria-pressed'), 'true');
  await restore.click();
  const menu = page.getByRole('button', { name: 'Toggle navigation' });
  await menu.click();
  const search = page.getByRole('searchbox', { name: 'Search examples' });
  await search.fill('no example with this name');
  await page.getByRole('status').getByText('No examples match your search.').waitFor();
  await search.fill('Main');
  assert.equal(
    await page
      .getByRole('navigation', { name: 'Examples' })
      .getByRole('button', {
        name: 'Main',
        exact: true,
      })
      .getAttribute('aria-current'),
    'page',
  );
  await menu.click();
  await search.waitFor({ state: 'hidden' });

  const initialViewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await menu.click();
  const drawer = page.getByRole('dialog', { name: 'Examples' });
  await drawer.waitFor();
  await drawer.getByRole('searchbox').press('Escape');
  await expectDrawerClosed(page, drawer, menu);
  await menu.click();
  await drawer.waitFor();
  await page.locator('[data-slot="dialog-overlay"]').click({ position: { x: 385, y: 420 } });
  await drawer.waitFor({ state: 'hidden' });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.setViewportSize(initialViewport);

  const theme = page.getByRole('button', { name: 'Customize theme' });
  await theme.click();
  const mode = page.getByRole('radiogroup', { name: 'Theme mode' });
  await mode.getByRole('radio', { name: 'Dark' }).click();
  await page.locator('html.app-dark').waitFor();
  await mode.getByRole('radio', { name: 'Light' }).click();
  await page.locator('html:not(.app-dark)').waitFor();
  await mode.getByRole('radio', { name: 'Light' }).press('Escape');
  await mode.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'JSON Forms shadcn-vue home' }).click();
  await page.getByText('More Forms. Less Code.', { exact: true }).waitFor();
}

async function testWorkspacePanels(page, origin, tag, webcomponent) {
  await page.evaluate(
    (key) => {
      localStorage.setItem(key, JSON.stringify('demo-and-data'));
    },
    `${tag.replace('jsonforms-vue-', '')}-example-layout`,
  );
  await page.goto(`${origin}#/examples/main?drawer=false&use-webcomponent=${webcomponent}`);
  await page.reload();
  const split = page.locator('.demo-splitter');
  const divider = split.getByRole('separator', { name: /^Resize form and data/ });
  await divider.waitFor();
  const dataPane = split.locator('.demo-splitter-data');
  const editor = dataPane.locator('.monaco-editor');
  await editor.waitFor();
  await testSplitEditorActions(page, dataPane, editor);
  await testWorkspaceLayoutSwitch(page, tag, split, editor);
  if (tag.endsWith('-shadcn')) {
    const tabs = page.getByRole('tablist', { name: 'Example workspace' });
    const schemaTab = tabs.getByRole('tab', { name: 'Schema', exact: true });
    await tabs.getByRole('tab', { name: /^Demo and Data/ }).press('ArrowRight');
    assert.equal(await schemaTab.getAttribute('aria-selected'), 'true');
    await schemaTab.press('ArrowLeft');
  }
  const before = Number(await divider.getAttribute('aria-valuenow'));
  await divider.press('ArrowRight');
  assert.ok(Number(await divider.getAttribute('aria-valuenow')) > before);
  if (tag.endsWith('-antdv')) {
    await testAntdvSplitterDirection(page, divider, split.locator('.demo-splitter-main'), dataPane);
  }
  await page.setViewportSize({ width: 640, height: 880 });
  await divider.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => {
    const main = document.querySelector('.demo-splitter-main')?.getBoundingClientRect();
    const data = document.querySelector('.demo-splitter-data')?.getBoundingClientRect();
    return main && data && data.y >= main.bottom - 1;
  });
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Read-only', exact: true }).click();
  await page.waitForFunction(() => window.location.hash.includes('read-only=true'));
}

async function testWorkspaceLayoutSwitch(page, tag, split, editor) {
  const field = page.getByRole('textbox', { name: 'First Name', exact: true });
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  await field.evaluate((element) => (element.dataset.layoutProbe = 'retained'));
  await replaceJson(page, editor, '{"firstName":"Unapplied layout draft"}');

  async function setLayout(label, value) {
    await settings.click();
    const control = drawer.getByLabel('Demo layout', { exact: true });
    if (tag.endsWith('-antdv')) await selectOneOf(page, control, label);
    else await control.selectOption(value);
    await drawer.getByRole('button', { name: 'Close settings', exact: true }).click();
    await drawer.waitFor({ state: 'hidden' });
  }

  await setLayout('Default', '');
  await split
    .getByRole('separator', { name: /^Resize form and data/ })
    .waitFor({ state: 'hidden' });
  await page.getByRole('tab', { name: 'Data', exact: true }).waitFor();
  assert.equal(await field.getAttribute('data-layout-probe'), 'retained');
  assert.equal(await field.inputValue(), 'Edited name');

  await setLayout('Demo and data', 'demo-and-data');
  await editor
    .locator('.view-lines')
    .getByText(/Unapplied\s+layout\s+draft/)
    .waitFor();
  assert.equal(await field.getAttribute('data-layout-probe'), 'retained');
  assert.equal(await field.inputValue(), 'Edited name');
}

async function testAntdvSplitterDirection(page, divider, formPane, dataPane) {
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  await settings.click();
  await drawer.getByRole('switch', { name: 'RTL direction' }).click();
  await drawer.getByRole('button', { name: 'Close settings', exact: true }).click();
  await drawer.waitFor({ state: 'hidden' });
  assert.ok((await formPane.boundingBox()).x > (await dataPane.boundingBox()).x);

  const before = Number(await divider.getAttribute('aria-valuenow'));
  await divider.press('ArrowLeft');
  assert.ok(Number(await divider.getAttribute('aria-valuenow')) > before);
}

async function testSplitEditorActions(page, pane, editor) {
  const field = page.getByRole('textbox', { name: 'First Name', exact: true });
  const reload = pane.getByRole('button', { name: 'Reload Data', exact: true });
  const apply = pane.getByRole('button', { name: 'Apply Data', exact: true });
  const original = await field.inputValue();
  await replaceJson(page, editor, '{"firstName":"Edited name"}');
  assert.equal(await field.inputValue(), original);
  await apply.click();
  assert.equal(await field.inputValue(), 'Edited name');
  await reload.click();
  await editor.locator('.view-lines').getByText(original, { exact: false }).waitFor();
  assert.equal(await field.inputValue(), 'Edited name');

  await page.getByRole('button', { name: 'Show form only' }).click();
  assert.equal(await field.inputValue(), 'Edited name');
  await page.getByRole('button', { name: 'Show full app' }).click();
  await editor.locator('.view-lines').getByText(original, { exact: false }).waitFor();
  assert.equal(await field.inputValue(), 'Edited name');
}

const demoFamilies = ['antdv', 'shadcn', 'vuetify'];

export async function testDemoHosts(browser, hits, focused, families = demoFamilies) {
  for (const family of families) {
    const tag = `jsonforms-vue-${family}`;
    const root = resolve('apps', `${tag}-demo`, 'dist');
    const server = await serveDemo(root);
    const origin = `http://127.0.0.1:${server.address().port}/`;
    try {
      for (const webcomponent of [false, true]) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 880 } });
        page.setDefaultTimeout(10000);
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        try {
          // Third-party font and image hosts are unnecessary for form interactions.
          await page.route(/^https:/, (route) => route.abort());
          if (focused) {
            await focused(page, origin, tag, webcomponent);
            assert.deepEqual(errors, []);
            console.log(`Verified ${tag} focused demos (Web Component mode: ${webcomponent})`);
            continue;
          }
          async function collect(resetOnNavigation = true) {
            if (!hits) return;
            mergeLineHits(hits, await collectBrowserLineHits(page, root, origin));
            await page.coverage.startJSCoverage({ resetOnNavigation });
          }
          if (hits) await page.coverage.startJSCoverage({ resetOnNavigation: false });
          await testDemoNavigation(page, origin, tag, webcomponent);
          await testInferenceExample(page, origin, tag, webcomponent);
          await testMonacoExample(page, origin, tag, webcomponent);
          if (hits) {
            // Collect Monaco's lazy chunk before leaving the editor demo.
            const demoHits = await collectBrowserLineHits(page, root, origin);
            assert.ok(
              [...demoHits].some(
                ([file, lines]) =>
                  file.startsWith('packages/jsonforms-vue-demo-common/src/') && lines.size > 0,
              ),
              `No shared demo source coverage from ${tag}`,
            );
            if (!webcomponent) {
              const editorSource =
                family === 'vuetify'
                  ? 'packages/jsonforms-vue-vuetify-extended-renderers/src/components/VMonacoEditor/VMonacoEditor.vue'
                  : 'packages/jsonforms-vue-extended-renderers/src/components/MonacoEditor.vue';
              assert.ok(
                demoHits.get(editorSource)?.size,
                `No direct Monaco source coverage from ${tag}`,
              );
            }
            mergeLineHits(hits, demoHits);
            await page.coverage.startJSCoverage({ resetOnNavigation: false });
          }
          await testTableDetailExample(page, origin, tag, webcomponent);
          if (hits) {
            const tableHits = await collectBrowserLineHits(page, root, origin);
            if (!webcomponent) {
              const dialogSource =
                'packages/jsonforms-vue-renderer-common/src/interaction/detailDialogGeometry.ts';
              assert.ok(tableHits.get(dialogSource)?.size, `No direct dialog coverage from ${tag}`);
            }
            mergeLineHits(hits, tableHits);
            await page.coverage.startJSCoverage();
          }
          await testOneOfExample(page, origin, tag, webcomponent);
          await collect();
          await testMixedDemo(page, origin, tag, webcomponent);
          await collect();
          await testRecursiveTreeExample(page, origin, tag, webcomponent);
          await collect();
          await testRecursiveObjectExample(page, origin, tag, webcomponent);
          await collect();
          await testSchemaResourcesExample(page, origin, tag, webcomponent);
          await collect();
          await testTemporalClearingExample(page, origin, tag, webcomponent);
          await collect();
          await testSuggestionClearingExample(page, origin, tag, webcomponent);
          await collect();
          await testChoiceClearingExample(page, origin, tag, webcomponent);
          await collect();
          await testChoiceCardsClearingExample(page, origin, tag, webcomponent);
          await collect();
          await testCategorizationExample(page, origin, tag, webcomponent);
          await collect();
          await testGroupDefaultsExample(page, origin, tag, webcomponent);
          await collect();
          await testArrayChoiceClearingExample(page, origin, tag, webcomponent);
          await testInputAdornmentsExample(page, origin, tag, webcomponent);
          await collect();
          await testCronExample(page, origin, tag, webcomponent);
          await collect(false);
          await testPrimitiveExamples(page, origin, tag, webcomponent);
          await testHorizontalSizingExample(page, origin, tag, webcomponent);
          await testSpecLayoutSizingExample(page, origin, tag, webcomponent);
          await testSplitLayoutExample(page, origin, tag, webcomponent);
          await testConditionalFieldsExample(page, origin, tag, webcomponent);
          await testLabelInterpolationExample(page, origin, tag, webcomponent);
          await testButtonExample(page, origin, tag, webcomponent);
          await testWorkspaceFormDocument(page, origin, tag, webcomponent);
          assert.deepEqual(errors, []);
          if (hits) mergeLineHits(hits, await collectBrowserLineHits(page, root, origin));
          console.log(
            `Verified ${tag} JSON Inference, Monaco, Table Row Details, Combinators, Mixed Control, Recursive tree, Recursive object, Nested schema resources, Temporal Controls, AnyOf Simple, Choice Controls, Categorization, Group Layout, Array Choices, Input Adornments, Cron Control, Boolean Controls, Null Control, Horizontal Layout Sizing, Spec Layout Sizing, Split Layout, Conditional Fields, and Label Interpolation demos (${webcomponent ? 'web component' : 'Vue'})`,
          );
        } catch (error) {
          const visibleEditor = await page
            .locator('.monaco-editor:visible .view-lines')
            .allTextContents();
          const pageText = await page.locator('body').innerText();
          throw new Error(
            `${tag} (${webcomponent ? 'web component' : 'Vue'}) at ${page.url()}\n${errors.join('\n')}\n${visibleEditor.join('\n').slice(0, 500)}\n${pageText.slice(-1000)}`,
            { cause: error },
          );
        } finally {
          await page.close();
        }
      }
    } finally {
      server.close();
    }
  }
}

export { testButtonExample, testDemoNavigation, testDemoSpec13, testDemoWorkspace };

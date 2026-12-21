import assert from 'node:assert/strict';
import { testSpecButtonActionsDemo } from './button-actions-demo.mjs';
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import additionalErrorsData from '@chobantonov/jsonforms-extended-spec/examples/additional-errors/data.json' with { type: 'json' };
import groupConfig from '@chobantonov/jsonforms-extended-spec/examples/group-layout/config.json' with { type: 'json' };
import interpolationData from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/data.json' with { type: 'json' };
import { branchLengthMessage } from './branch-feedback.mjs';
import { assertCenteredRtlDialog, assertEmptyPropertyActions } from './additional-properties.mjs';
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { collectBrowserLineHits, mergeLineHits } from './browser-coverage.mjs';
import { assertRequiredField } from './conditional-fields.mjs';
import { assertDialogActionHint } from './composite-dialog-actions.mjs';
import { chooseHour, clearPickerField } from './cron.mjs';
import { selectOneOf, waitForOneOfLabel } from './oneof-select.mjs';
import { replaceJson } from './mixed-json.mjs';
import { mixedTreeRows } from './mixed-tree.mjs';
import { startMixedTreeRenameComposition } from './mixed-tree-rename.mjs';
import { finishComposition } from './text.mjs';
import {
  checkReadOnlySetting,
  expectDrawerClosed,
  restoreDemoWorkspace,
  selectDemoSetting,
  setDemoLocale,
} from './demo-drawers.mjs';
import {
  downloadDemoForm,
  importDemoForm,
  testAppliedTranslations,
  testFormDocument,
  testImportedConfigSettings,
  testRegistryEditor,
  testSchemaEditorDrafts,
} from './form-document.mjs';
import { testEmbeddedJsonCompletions } from './monaco-diagnostics.mjs';
import { testDemoMonacoExternalSelection } from './monaco-focus.mjs';
import { waitForMonacoSurface } from './monaco-themes.mjs';
import { testObjectControlDemo } from './object-control-demo.mjs';
import { testTreeMaxDepthDemo } from './tree-max-depth-demo.mjs';
import { testJsonEditorDemo } from './json-editor-demo.mjs';
import { testDraft07MetaschemaDemo } from './draft-07-metaschema-demo.mjs';
import { testSpecSplitLayoutDemo } from './spec-split-layout-demo.mjs';
import { expectRequiredSignatureFeedback } from './signature-capture.mjs';
import { testValidatorProfileDemo } from './validator-profile-demo.mjs';

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function serveDemo(root, base) {
  const server = createServer((request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const asset = pathname.slice(base.length);
    const file = resolve(root, asset || 'index.html');
    if (!pathname.startsWith(base) || !file.startsWith(root + sep)) {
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

export async function testExampleSources(page, url, tag, webcomponent) {
  await page.goto(`${url}#/examples/main?drawer=true&use-webcomponent=${webcomponent}`);
  const source = page.getByLabel('Example source', { exact: true });
  const search = page.getByLabel('Search examples', { exact: true });
  const navigation = page.getByRole('navigation', { name: 'Examples', exact: true });
  const chooseSource = (label) =>
    tag.endsWith('-shadcn') ? source.selectOption({ label }) : selectOneOf(page, source, label);

  assert.equal(await navigation.getByText('Main', { exact: true }).count(), 0);
  await search.fill('  NUMERIC CONTROLS ');
  await navigation.getByText(/^Spec: Numeric controls\b/i).waitFor();
  await search.fill('kitchen sink');
  const catalogExample = navigation.getByText(/^Spec: Kitchen sink\b/);
  await catalogExample.click();
  await page.waitForURL((url) => url.hash.startsWith('#/examples/spec-kitchen-sink'));
  const applicant = page.getByRole('textbox', { name: /First name/ });
  await applicant.fill('Catalog test');
  await applicant.press('Tab');
  await search.fill('  NUMERIC CONTROLS ');
  await chooseSource('JSON Forms originals');
  await page.getByRole('status').getByText('No examples match your search.').waitFor();
  assert.equal(await applicant.inputValue(), 'Catalog test');
  await search.fill('control options');
  const original = navigation.getByText('JSON Forms: Control Options', { exact: true });
  assert.equal(await navigation.getByText('Extended Control Options', { exact: true }).count(), 0);
  await original.click();
  await page.waitForFunction(() =>
    location.hash.startsWith('#/examples/jsonforms-control-options?'),
  );
  assert.equal(
    await navigation.locator('[aria-current="page"]').innerText(),
    await original.innerText(),
  );

  await chooseSource('All examples');
  await navigation.getByText('Extended Control Options', { exact: true }).waitFor();
  await testLongExampleLabel(page, search, navigation);
}

export async function testDemoBrowserLocale(page, origin, tag, webcomponent) {
  await page.addInitScript(() => {
    const storageKey = 'test-browser-language';
    Object.defineProperty(navigator, 'language', {
      get: () => sessionStorage.getItem(storageKey) ?? 'en',
    });
    window.setTestBrowserLanguage = (language) => {
      sessionStorage.setItem(storageKey, language);
      window.dispatchEvent(new Event('languagechange'));
    };
  });
  await page.goto(
    `${origin}?fixture=browser-locale#/examples/spec-job-application?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const english = page.getByRole('textbox', { name: 'First Name', exact: true });
  const bulgarian = page.getByRole('textbox', { name: 'Първо име', exact: true });
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings', exact: true });
  const select = async (label) => {
    await settings.click();
    const locale = drawer.getByLabel('Locale', { exact: true });
    if (tag.endsWith('-shadcn')) await locale.selectOption({ label });
    else await selectOneOf(page, locale, label);
    await drawer.getByRole('button', { name: 'Close settings', exact: true }).click();
    await drawer.waitFor({ state: 'hidden' });
  };
  const changeBrowser = (language) =>
    page.evaluate((value) => window.setTestBrowserLanguage(value), language);
  await select('English (en)');
  const originalName = await english.inputValue();
  await english.fill('Grace');
  await english.press('Tab');
  await select('Browser language');
  await changeBrowser('bg-BG');
  await bulgarian.waitFor();
  assert.equal(await bulgarian.inputValue(), 'Grace');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);

  await page.reload();
  await bulgarian.waitFor();
  await changeBrowser('en');
  await english.waitFor();
  await select('English (en)');
  await changeBrowser('bg-BG');
  assert.equal(await english.inputValue(), originalName);
  await changeBrowser('en');
}

async function testLongExampleLabel(page, search, navigation) {
  const filename = `${'AnnualInvoiceReconciliation'.repeat(6)}.form.json`;
  await importDemoForm(page, filename, { data: { message: 'Imported example' } });
  const title = page.getByRole('heading', { level: 1, name: filename, exact: true });
  await title.waitFor();
  await search.fill(filename);
  await expectWrappedLabel(navigation.getByText(filename, { exact: true }));
  await expectWrappedLabel(title);

  const menu = page.getByRole('button', { name: /^(Show|Hide|Toggle) navigation$/ });
  const initialViewport = page.viewportSize();
  await menu.click();
  await page.mouse.move(0, 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectWrappedLabel(title);
  await page.waitForFunction(() => document.documentElement.scrollWidth <= window.innerWidth);
  await menu.click();
  const drawer = page.getByRole('dialog', { name: 'Examples', exact: true });
  const currentExample = drawer.locator('[aria-current="page"]');
  await expectWrappedLabel(currentExample.getByText(filename, { exact: true }));
  await currentExample.press('Enter');
  await expectDrawerClosed(page, drawer, menu);
  assert.equal(
    await page.getByRole('textbox', { name: 'Message', exact: true }).inputValue(),
    'Imported example',
  );
  await page.setViewportSize(initialViewport);
}

async function expectWrappedLabel(label) {
  await label.waitFor();
  assert.ok(
    await label.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(element);
      const lines = Array.from(range.getClientRects());
      return (
        new Set(lines.map(({ top }) => top)).size > 1 &&
        lines.every(({ left, right }) => left >= bounds.left - 1 && right <= bounds.right + 1)
      );
    }),
    'The full example name wraps inside its container',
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
  const badge = page.getByRole('status', { name: /^Schema errors:/ });
  const expectValidation = async (message) => {
    await badge.waitFor();
    if (tag.endsWith('-vuetify')) await demo.hover();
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
  await replaceJson(page, editor, '[1, 1.5]');
  await apply('Data').click();
  await demo.click();
  await page.getByRole('button', { name: /^Add/ }).first().waitFor();
  await badge.waitFor({ state: 'hidden' });
  await tab('Schema').click();
  await lines.waitFor();
  assert.equal((await lines.textContent()).trim(), '');

  await tab('Data').click();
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

  await tab(/^UI Schema$/i).click();
  await applyWhitespace('UI schema');
  await tab('Data').click();
  await replaceJson(page, editor, '{}');
  await apply('Data').click();
  await demo.click();
  const propertyName = page.getByRole('textbox', { name: 'Property name', exact: true });
  await propertyName.fill('demo_property', { timeout: 5000 });
  await page.getByRole('button', { name: 'Add property', exact: true }).click();
  await tab('Data').click();
  await lines.filter({ hasText: 'demo_property' }).waitFor();

  await replaceJson(page, editor, '{"a.b":"Literal","a":{"b":"Nested"}}');
  await apply('Data').click();
  await demo.click();
  const literal = page.locator('[class$="-additional-properties-item-row"]').getByRole('textbox');
  assert.equal(await literal.inputValue(), 'Literal');
  const editLiteral = async (value, expectedLine) => {
    await literal.fill(value);
    await literal.press('Tab');
    await tab('Data').click();
    await lines.filter({ hasText: expectedLine }).waitFor();
    await lines.filter({ hasText: /"b":\s*"Nested"/ }).waitFor();
  };
  await editLiteral('Edited literal', /"a\.b":\s*"Edited\s+literal"/);

  await tab('Schema').click();
  await replaceJson(
    page,
    editor,
    JSON.stringify({
      $ref: '#/definitions/form',
      definitions: {
        form: {
          type: 'object',
          properties: { a: { type: 'object', properties: { b: { type: 'string' } } } },
          additionalProperties: { type: 'string', minLength: 4 },
        },
      },
    }),
  );
  await apply('Schema').click();
  await demo.click();
  await editLiteral('Referenced edit', /"a\.b":\s*"Referenced\s+edit"/);
}

async function testMonacoExample(page, url, tag, webcomponent) {
  const vuetify = tag.endsWith('-vuetify');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => {
    self.MonacoEnvironment = { globalAPI: false };
  });
  if (vuetify) {
    await page.addInitScript(() => localStorage.setItem('vuetify-example-theme', 'shrine'));
  }
  const worker = vuetify ? 'html' : 'ts';
  const filename = new RegExp(`/${worker}\\.worker-[^/]+\\.js$`);
  const [response] = await Promise.all([
    page.waitForResponse((candidate) => {
      const asset = new URL(candidate.url());
      const demo = new URL(url);
      return (
        asset.origin === demo.origin &&
        asset.pathname.startsWith(demo.pathname) &&
        filename.test(asset.pathname)
      );
    }),
    page.goto(
      `${url}?fixture=monaco#/examples/monaco-editor?drawer=false&use-webcomponent=${webcomponent}`,
    ),
  ]);
  assert.ok(response.ok(), `${worker} worker returned ${response.status()}`);
  assert.equal(await page.evaluate(() => self.MonacoEnvironment.globalAPI), false);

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

export async function testTableSummaryExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}#/examples/spec-table-summaries?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const summaries = page.locator('.jsonforms-table-label-summary');
  await summaries.getByText('Boston · 555-01000', { exact: true }).waitFor();
  await summaries.getByText('Applicant 01 — applicant1@example.com', { exact: true }).waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

export async function testMaskedTableExample(page, url, tag, webcomponent) {
  await page.goto(`${url}#/examples/table-cells?drawer=false&use-webcomponent=${webcomponent}`);
  const badge = page.getByPlaceholder('123-456', { exact: true }).first();
  await badge.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.equal(await badge.inputValue(), '482-913');
  await badge.fill('123456');
  await badge.press('Tab');
  assert.equal(await badge.inputValue(), '123-456');
  const { document } = await downloadDemoForm(page);
  assert.deepEqual(
    document.data.people.map(({ badgeNumber }) => badgeNumber),
    ['123456', '572631'],
  );
  assert.equal(document.uischema.elements[0].options.cells.badgeNumber.mask, '###-###');
}

export async function testTableDetailExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=details#/examples/spec-table-row-details?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const editContact = page.getByRole('button', { name: 'Edit Contact', exact: true }).first();
  if (tag.endsWith('-shadcn')) {
    const actionCells = page.locator('.jsonforms-shadcn-array-actions-column');
    await actionCells.first().waitFor();
    const alignments = await actionCells.evaluateAll((cells) =>
      cells.map((cell) => getComputedStyle(cell).textAlign),
    );
    assert.ok(alignments.every((alignment) => alignment === 'center'));
  }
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
  await dialog.getByRole('button', { name: 'Apply', exact: true }).hover();
  await assertDialogActionHint(dialog, tag, 'Apply changes');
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

  await page.goto(
    `${url}#/examples/spec-collection-pagination?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const pagination = page.getByRole('navigation', { name: 'Pagination', exact: true });
  await pagination.getByRole('button', { name: 'Next page', exact: true }).click();
  await pagination.getByText('Page 2 of 3', { exact: true }).waitFor();
}

export async function testListLabelExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}#/examples/spec-array-controls?drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page.getByRole('tab', { name: 'List with detail', exact: true }).click();
  const item = page.locator('[data-array-item="0"]:visible').filter({ hasText: 'Meridian Press' });
  await item.click();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  if (!tag.endsWith('-vuetify')) {
    const row = page.getByRole('listitem').filter({ has: item });
    assert.equal(await row.evaluate((element) => getComputedStyle(element).display), 'flex');
    if (tag.endsWith('-antdv')) {
      assert.equal(await row.and(page.locator('.ant-list-item')).count(), 1);
    }
  }

  const editor = page.getByRole('textbox', { name: 'Name', exact: true }).filter({ visible: true });
  const longName = 'Meridian Press and Independent Publications '.repeat(12).trim();
  await editor.fill(longName);
  await editor.press('Tab');
  const label = page.locator('[data-array-item="0"]').getByText(longName, { exact: true });
  await label.waitFor();
  assert.ok(
    await label.evaluate(
      (element) =>
        element.clientWidth > 0 &&
        element.scrollWidth > element.clientWidth &&
        getComputedStyle(element).textOverflow === 'ellipsis',
    ),
  );
  assert.equal(await editor.inputValue(), longName);
}

export async function testOneOfExample(page, url, tag, webcomponent) {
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

export async function testTemplateLanguagesExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=template-languages#/examples/spec-template-layout?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const customer = page.getByRole('textbox', { name: 'Customer', exact: true });
  const greeting = page.locator('[data-greeting]:visible');
  await greeting.waitFor();
  assert.equal(await greeting.textContent(), `Hello ${await customer.inputValue()}`);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await customer.fill('Grace Hopper');
  await customer.press('Tab');
  await greeting.and(page.getByText('Hello Grace Hopper', { exact: true })).waitFor();
  await page.getByRole('tab', { name: 'Language resolution', exact: true }).click();
  await page.getByText('Resolved by config: Grace Hopper', { exact: true }).waitFor();
  await page.locator('[data-template-diagnostic="template.unsupportedLanguage"]').waitFor();
  if (!tag.endsWith('vuetify')) return;

  for (const example of ['template-layout', 'vue-template-layout']) {
    await page.goto(`${url}#/examples/${example}?drawer=false&use-webcomponent=${webcomponent}`);
    const name = (label) => page.getByRole('textbox', { name: label, exact: true });
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await name('Name').fill('Grace Hopper');
    await name('Name').press('Tab');
    await page.getByRole('button', { name: 'BG', exact: true }).click();
    assert.equal(await name('Име').inputValue(), 'Grace Hopper');
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    assert.equal(await name('Name').inputValue(), 'Grace Hopper');
    assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  }
}
export async function testBranchFeedbackExample(page, url, tag, webcomponent) {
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

export async function testAdditionalPropertiesExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}#/examples/spec-additional-properties?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const row = page.locator('[data-empty-name]:visible');
  await assertEmptyPropertyActions(row, tag, 'Delete property');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.equal(await row.getByRole('textbox').inputValue(), 'unnamed label');
  if (tag.endsWith('-vuetify')) {
    const frame = page
      .locator('.v-card')
      .filter({
        has: page.getByText('Inventory labels', { exact: true }),
      })
      .last();
    const section = frame.locator(':scope > .jsonforms-vuetify-additional-properties');
    await section.waitFor();
    assert.ok((await frame.getAttribute('class')).includes('elevation-0'));
    const border = await frame.evaluate((element) => getComputedStyle(element).borderTopWidth);
    assert.equal(border, '1px');
    const bounds = await frame.boundingBox();
    const field = await row.locator('.v-field').boundingBox();
    assert.ok(field.x - bounds.x >= 12, 'Property values have padding inside the group card');
    assert.ok(
      await section.evaluate(
        (element) => parseFloat(getComputedStyle(element).paddingBottom) >= 12,
      ),
    );
  }
  if (tag.endsWith('-shadcn')) await testRtlPropertyDialog(page, row);
}

async function testRtlPropertyDialog(page, row) {
  await page.setViewportSize({ width: 390, height: 844 });
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  await settings.click();
  const drawer = page.getByRole('dialog', { name: 'Settings', exact: true });
  await drawer.getByRole('checkbox', { name: 'RTL direction' }).check();
  assert.ok(Math.abs((await drawer.boundingBox()).x) <= 1);
  await drawer.getByRole('button', { name: 'Close settings' }).click();
  await expectDrawerClosed(page, drawer, settings);

  await row.getByRole('button', { name: 'Rename property' }).click();
  const dialog = page.getByRole('dialog', { name: 'Rename property' });
  const field = dialog.getByRole('textbox', { name: 'Property name' });
  await field.and(page.locator(':focus')).waitFor();
  await assertCenteredRtlDialog(dialog);
  await field.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await row.getByRole('textbox').inputValue(), 'unnamed label');

  const menu = page.getByRole('button', { name: /^(Show|Toggle) navigation$/ });
  await menu.click();
  const navigation = page.getByRole('dialog', { name: 'Examples', exact: true });
  await navigation.waitFor();
  const navigationBox = await navigation.boundingBox();
  assert.ok(Math.abs(navigationBox.x + navigationBox.width - page.viewportSize().width) <= 1);
  await navigation.getByRole('button', { name: 'Close navigation' }).click();
  await expectDrawerClosed(page, navigation, menu);

  await page.getByRole('tab', { name: 'Config', exact: true }).click();
  const editor = page.locator('.monaco-editor:visible');
  await replaceJson(page, editor, '{"restrict":false}');
  await editor
    .locator('.view-lines')
    .getByText(/restrict/)
    .waitFor();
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

export async function testEditorDetailsExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}#/examples/spec-editor-details?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const field = (name) => page.getByRole('textbox', { name, exact: true });
  await field('Note').waitFor();
  assert.equal(await field('Note').inputValue(), 'Generated field');
  assert.equal(await field('Name').inputValue(), 'Ada');
  assert.equal(await field('Object-specific note').inputValue(), 'Type-specific field');
  assert.equal(await field('Registered name').count(), 0);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);

  await page.getByRole('button', { name: 'Edit details', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const registered = dialog.getByRole('textbox', { name: 'Registered name', exact: true });
  await registered.waitFor();
  assert.equal(await registered.inputValue(), 'Ada');
  assert.equal(await dialog.getByRole('textbox').count(), 1);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();

  const selector = page.getByRole('combobox', { name: 'Mixed type layouts', exact: true });
  await selectOneOf(page, selector, 'string');
  const confirm = page.getByRole('dialog', { name: 'Change value type?' });
  await confirm.getByRole('button', { name: 'Confirm', exact: true }).click();
  await page.getByText('String-specific editor', { exact: true }).waitFor();
}

async function testRecursiveObjectExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=recursive-object#/examples/recursive-object?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const fields = page.getByRole('textbox', { name: 'Name', exact: true });
  await expectRecursiveFields(fields, tag, webcomponent);
  await page.getByRole('button', { name: 'Create object', exact: true }).click();
  await fields.nth(2).fill('Created in the demo');
  await fields.nth(2).press('Tab');
  assert.equal(await fields.count(), 3);
  assert.equal(await fields.nth(2).inputValue(), 'Created in the demo');
}

export async function testSchemaResourcesExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=schema-resources&webcomponent=${webcomponent}#/examples/schema-resources?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const fields = page.getByRole('textbox', { name: 'Node label', exact: true });
  const leaf = fields.nth(1);
  await expectRecursiveFields(fields, tag, webcomponent);
  await leaf.fill('x');
  await leaf.press('Tab');
  const feedback = page.getByText('must NOT be shorter than 2 characters', { exact: true }).first();
  await feedback.waitFor();
  await leaf.fill('Renamed');
  await leaf.press('Tab');
  await feedback.waitFor({ state: 'hidden' });
  assert.equal(await fields.first().inputValue(), 'Root');
  assert.equal(await leaf.inputValue(), 'Renamed');
  await testScopedReferenceInDemo(page, fields);
}

async function expectRecursiveFields(fields, tag, webcomponent) {
  await fields.nth(1).waitFor();
  assert.deepEqual(await fields.evaluateAll((inputs) => inputs.map((input) => input.value)), [
    'Root',
    'Leaf',
  ]);
  assert.equal(await fields.page().locator(tag).count(), webcomponent ? 1 : 0);
}

async function testScopedReferenceInDemo(page, fields) {
  const setSchema = async (node) => {
    await page.getByRole('tab', { name: 'Schema', exact: true }).click();
    const editor = page.locator('.monaco-editor:visible');
    await replaceJson(
      page,
      editor,
      JSON.stringify({
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        type: 'object',
        $defs: {
          Node: {
            $dynamicAnchor: 'node',
            type: 'object',
            properties: {
              label: { type: 'string', title: 'Node label' },
              child: { $ref: '#/$defs/Node' },
            },
          },
        },
        properties: { node },
      }),
    );
    await page.getByRole('button', { name: 'Apply Schema', exact: true }).click();
    await page.getByRole('tab', { name: /^Demo\b/i }).click();
  };
  await setSchema({ $dynamicRef: '#node' });
  const alert = page.getByRole('alert').filter({ hasText: '$dynamicRef: #node' });
  await alert.waitFor();
  const unavailable = page.getByRole('status', { name: 'Schema not validated', exact: true });
  await unavailable.waitFor();
  await fields.first().waitFor({ state: 'hidden' });

  await setSchema({ $ref: '#/$defs/Node' });
  await alert.waitFor({ state: 'detached' });
  await unavailable.waitFor({ state: 'detached' });
  assert.equal(await fields.nth(1).inputValue(), 'Renamed');
}

export async function testFileExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?webcomponent=${webcomponent}#/examples/spec-file-control?drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page.getByRole('tab', { name: 'Multiple files', exact: true }).click();
  const attachments = page.getByRole('list', { name: 'Attachments', exact: true }).first();
  await attachments.getByText('agreement.txt', { exact: true }).waitFor({ timeout: 5000 });
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await page
    .locator('input[type="file"][multiple]')
    .first()
    .setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('notes'),
    });
  await attachments.getByText('notes.txt', { exact: true }).waitFor({ timeout: 5000 });
  if (tag.endsWith('-vuetify')) await checkVuetifyFileCells(page);
}

async function checkVuetifyFileCells(page) {
  await page.getByRole('tab', { name: 'Table cells', exact: true }).click();
  for (const tab of ['Table', 'AG Grid']) {
    await page.getByRole('tab', { name: tab, exact: true }).click();
    const row =
      tab === 'Table'
        ? page.locator('table [data-array-table-row="0"]')
        : page.locator('.ag-center-cols-container [row-index="0"]');
    const multiple = row
      .locator('.v-field')
      .filter({ has: page.locator('input[type="file"][multiple]') })
      .filter({ hasText: 'agreement.txt', visible: true })
      .last();
    const single = row
      .locator('.v-field')
      .filter({ has: page.locator('input[type="file"]:not([multiple])') })
      .filter({ hasText: 'agreement.txt', visible: true })
      .last();
    await page.mouse.move(1, 1);
    await checkVuetifyFileClear(single, 'Clear value');
    await page.getByRole('tab', { name: tab, exact: true }).focus();
    const names = multiple.getByRole('list');
    const remove = names.getByRole('button', { name: 'Remove agreement.txt', exact: true });
    await remove.waitFor();
    const [list, field] = await Promise.all([names.boundingBox(), multiple.boundingBox()]);
    assert.ok(list.x >= field.x && list.x + list.width <= field.x + field.width + 1);
    assert.ok(list.y >= field.y && list.y + list.height <= field.y + field.height + 1);
    const clear = await checkVuetifyFileClear(multiple, 'Clear all attachments');
    if (tab === 'AG Grid') {
      await clear.press('Enter');
      await names.waitFor({ state: 'hidden' });
    }
  }
}

async function checkVuetifyFileClear(field, label) {
  const page = field.page();
  const button = field
    .locator('.v-field__clearable')
    .getByRole('button', { name: label, exact: true });
  await waitForClearVisibility(page, button, false);
  await field.hover();
  await waitForClearVisibility(page, button, true);
  await field.locator('input[type="file"]').focus();
  await page.mouse.move(1, 1);
  await waitForClearVisibility(page, button, true);
  return button;
}

export async function testSliderExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?webcomponent=${webcomponent}#/examples/extended-control-options?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const thumb = page.getByRole('slider', { name: 'Slider', exact: true });
  await thumb.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.equal(await thumb.getAttribute('aria-valuetext'), '4');
  if (tag.endsWith('vuetify')) {
    const label = thumb.locator('.v-slider-thumb__label');
    const slider = thumb.locator(
      'xpath=ancestor::div[contains(@class, "jsonforms-slider-field")][1]',
    );
    assert.equal(await slider.getByRole('button', { name: 'Clear value' }).count(), 0);
    assert.equal(await slider.locator('[data-slider-value]').count(), 0);
    assert.deepEqual(await slider.locator('.v-slider-track__tick-label').allTextContents(), [
      '1',
      '5',
    ]);
    await label.waitFor({ state: 'hidden' });
    const track = await slider.locator('.v-slider-track').boundingBox();
    assert.ok(track);
    await page.mouse.click(track.x + track.width * 0.35, track.y + track.height / 2);
    assert.equal(await thumb.getAttribute('aria-valuenow'), '2');
    await label.waitFor({ state: 'hidden', timeout: 3000 });
    await thumb.press('ArrowRight');
    await thumb.press('ArrowRight');
    await thumb.hover();
    await label.filter({ hasText: /^4$/ }).waitFor();
    const thumbBox = await thumb.boundingBox();
    const labelBox = await label.boundingBox();
    assert.ok(thumbBox && labelBox);
    assert.ok(labelBox.y + labelBox.height <= thumbBox.y);
    assert.ok(Math.abs(labelBox.x + labelBox.width / 2 - (thumbBox.x + thumbBox.width / 2)) < 1);
    await page.mouse.down();
    try {
      // Stop between ticks to exercise dragging while the pointer is off the snapped thumb.
      await page.mouse.move(track.x + track.width * 0.35, track.y + track.height / 2, { steps: 4 });
      await label.filter({ hasText: /^2$/ }).waitFor({ timeout: 3000 });
    } finally {
      await page.mouse.up();
    }
    await page.mouse.move(0, 0);
    await label.waitFor({ state: 'hidden' });
    await thumb.press('End');
    await label.filter({ hasText: /^5$/ }).waitFor();
    assert.equal(await thumb.getAttribute('aria-valuenow'), '5');
    const hint = page.getByText('Slider Example', { exact: true });
    await hint.waitFor();
    const detailsId = await hint.locator('xpath=ancestor::*[@id][1]').getAttribute('id');
    assert.ok((await thumb.getAttribute('aria-describedby'))?.split(/\s+/).includes(detailsId));
    return;
  }
  if (tag.endsWith('antdv')) {
    await thumb.hover();
    const tip = page.locator('.ant-slider-tooltip').filter({ hasText: /^4$/ });
    await tip.waitFor();
    await thumb.press('End');
    assert.equal(await thumb.getAttribute('aria-valuenow'), '5');
    // The thumb moved away from the pointer. Hover its new position to read the updated tooltip.
    await thumb.hover();
    await page.locator('.ant-slider-tooltip').filter({ hasText: /^5$/ }).waitFor();
    return;
  }
  await thumb.press('End');
  await page.locator('[data-slider-value]').filter({ hasText: /^5$/ }).waitFor({ timeout: 5000 });
  assert.equal(await thumb.getAttribute('aria-valuenow'), '5');
}

export async function testColorExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?webcomponent=${webcomponent}#/examples/spec-color-control?drawer=false&use-webcomponent=${webcomponent}`,
  );
  if (tag.endsWith('-vuetify')) {
    const brand = page.getByRole('textbox', { name: 'Brand primary', exact: true });
    const swatch = page
      .locator('.v-field')
      .filter({ has: brand })
      .locator('.v-field__prepend-inner')
      .getByRole('button', { name: 'Choose color for Brand primary', exact: true });
    await swatch.press('Enter');
    const picker = page.getByRole('dialog', { name: 'Choose a color', exact: true });
    await picker.locator('.v-color-picker').waitFor();
    await picker.getByRole('button', { name: 'Close', exact: true }).click();
    await swatch.and(page.locator(':focus')).waitFor({ timeout: 5000 });
  }
  await page.getByRole('tab', { name: 'Picker options', exact: true }).click();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  const trigger = page.getByRole('button', { name: 'Choose color for Print spot color' });
  await trigger.click();
  const picker = page.getByRole('dialog', { name: 'Choose a color', exact: true });
  assert.equal(
    await picker.getByRole('textbox', { name: 'Channel value', exact: true }).inputValue(),
    '#8c4a9e',
  );
  await picker.getByRole('button', { name: 'Close', exact: true }).click();
  await trigger.and(page.locator(':focus')).waitFor({ timeout: 5000 });
}

export async function testTemporalClearingExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=temporal-clear&webcomponent=${webcomponent}#/examples/spec-temporal-controls?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const field = page.getByRole('textbox', { name: 'Appointment date', exact: true });
  await field.waitFor();
  assert.ok(await field.inputValue());
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  if (tag.endsWith('vuetify')) {
    const trigger = page
      .locator('.v-input')
      .filter({ has: field })
      .getByRole('button', { name: 'Choose date', exact: true });
    const saved = await field.inputValue();
    await trigger.press('ArrowDown');
    const calendar = page.locator('.v-overlay--active .v-date-picker');
    await calendar.waitFor();
    await page.keyboard.press('Escape');
    await calendar.waitFor({ state: 'hidden' });
    await trigger.and(page.locator(':focus')).waitFor();
    assert.equal(await field.inputValue(), saved);
  }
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
  const schemaStatus = page.getByRole('status', { name: /Schema errors: [1-9]/ });
  await schemaStatus.waitFor();

  const duration = page.locator(
    'input[id*="/properties/schemaBased/properties/duration"][id$="-input"]',
  );
  await duration.waitFor();
  assert.ok(await duration.inputValue());
  await duration.focus();
  await activateClear(page, page.getByRole('button', { name: 'Clear duration', exact: true }));
  await duration.and(page.locator(':focus')).waitFor();
  assert.equal(await duration.inputValue(), '');
  const pending = page.getByRole('status', { name: /Schema errors: [1-9].*Validation pending/ });
  await duration.fill('PT90');
  await pending.waitFor();
  await duration.fill('PT3H');
  await duration.press('Tab');
  await pending.waitFor({ state: 'hidden' });
  await schemaStatus.waitFor();
}

export async function testSuggestionClearingExample(page, url, tag, webcomponent) {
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

export async function testChoiceClearingExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=choice-clear&webcomponent=${webcomponent}#/examples/spec-choice-controls?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const field = page.getByRole('radio', { name: 'Express', exact: true });
  await field.waitFor();
  const group = page.getByRole('radiogroup', { name: 'Processing speed', exact: true });
  assert.equal(await group.getAttribute('aria-required'), 'true');
  assert.ok(await field.isChecked());
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await field.focus();
  const clear = page.getByRole('button', { name: 'Clear value', exact: true });
  await activateClear(page, clear);
  await field.and(page.locator(':focus')).waitFor();
  assert.equal(await field.isChecked(), false);
  assert.equal(await group.getAttribute('aria-required'), 'true');
  await clear.waitFor({ state: 'hidden' });
}

export async function testChoiceCardsClearingExample(page, url, tag, webcomponent) {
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
  const images = cardGroup.locator('.jsonforms-card-surface img');
  await images.first().evaluate((image) => image.decode());
  await images.last().evaluate((image) => image.decode());
  assert.deepEqual(
    await images.evaluateAll((items) => items.map((image) => image.getBoundingClientRect().width)),
    [96, 96],
  );
  const cardWidths = await cardGroup
    .locator('.jsonforms-card-surface')
    .evaluateAll((cards) => cards.map((surface) => surface.getBoundingClientRect().width));
  assert.ok(cardWidths[0] <= 256);
  assert.equal(cardWidths[0], cardWidths[1]);
  await card.focus();
  const action = await clearCard.boundingBox();
  assert.ok(action && action.x >= 0 && action.x + action.width <= page.viewportSize().width);
  await activateClear(page, clearCard);
  await card.and(page.locator(':focus')).waitFor();
  assert.equal(await cardGroup.getByRole('radio', { checked: true }).count(), 0);
  await clearCard.waitFor({ state: 'detached' });
}

export async function testCategorizationExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=categorization&webcomponent=${webcomponent}#/examples/spec-categorization?drawer=false&use-webcomponent=${webcomponent}`,
  );
  if (tag.endsWith('-vuetify')) {
    const tooltip = page.getByRole('tooltip').filter({ hasText: 'Use at least 3 characters.' });
    const tabs = page.getByRole('tab', { name: /^Tabs/ });
    const stepper = page.getByRole('tab', { name: /^Stepper/ });
    await page.keyboard.press('Tab');
    await tabs.focus();
    await tooltip.getByText('2 errors in this section', { exact: true }).waitFor();
    await tabs.press('Escape');
    await tooltip.waitFor({ state: 'hidden' });
    await stepper.locator('[data-container-validation]').hover();
    await tooltip.getByText('2 errors in this section', { exact: true }).waitFor();
    assert.equal(await tabs.getAttribute('aria-selected'), 'true');
    await stepper.press('Enter');
    const contactStep = page.getByRole('button', { name: /Contact/ }).filter({
      has: page.locator('[data-container-validation]'),
    });
    await contactStep.locator('[data-container-validation]').hover();
    await tooltip.getByText('1 error in this section', { exact: true }).waitFor();
    assert.equal(
      await page.getByRole('button', { name: /^(Show|Hide) error details$/ }).count(),
      0,
    );
  }
  await page.getByRole('tab', { name: /^Accordion/ }).press('Enter');
  const planning = page.getByRole('button', { name: /^Planning/ });
  const contact = page.getByRole('button', { name: /^Contact/ });
  const city = page.getByRole('textbox', { name: 'Office city', exact: true });
  await city.waitFor();
  assert.equal(await city.inputValue(), 'Manchester');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.equal(await planning.getAttribute('aria-expanded'), 'true');
  if (tag.endsWith('-vuetify')) {
    const indicator = contact.locator('[data-container-validation]');
    await indicator.hover();
    await page
      .getByRole('tooltip')
      .filter({ hasText: 'Use at least 3 characters.' })
      .getByText('1 error in this section', { exact: true })
      .waitFor();
    await indicator.click();
    assert.equal(await contact.getAttribute('aria-expanded'), 'false');
    assert.equal(await planning.getAttribute('aria-expanded'), 'true');
  }
  await planning.press('Enter');
  await city.waitFor({ state: 'hidden' });
  assert.equal(await planning.getAttribute('aria-expanded'), 'false');
  assert.equal(await contact.getAttribute('aria-expanded'), 'false');
  await contact.press('Enter');
  await page.getByRole('textbox', { name: 'Contact name', exact: true }).waitFor();
  assert.equal(await contact.getAttribute('aria-expanded'), 'true');
}

export async function testGroupDefaultsExample(page, url, tag, webcomponent) {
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
  if (tag.endsWith('-vuetify')) {
    const panels = page.locator('.v-expansion-panel:visible');
    assert.equal(await panels.count(), 2);
    for (const group of await panels.all()) {
      assert.equal(
        await group.evaluate((element) => getComputedStyle(element).borderTopWidth),
        '1px',
      );
      const shadow = group.locator(':scope > .v-expansion-panel__shadow');
      assert.ok((await shadow.getAttribute('class')).includes('elevation-0'));
    }
  }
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

export async function testArrayChoiceClearingExample(page, url, tag, webcomponent) {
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

export async function testCronExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}?fixture=cron#/examples/spec-cron-control?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const stock = page.locator('input[id$="stockSync-input"]:visible');
  await stock.waitFor();
  const trigger = page.getByRole('button', { name: 'Choose a schedule', exact: true }).first();
  await trigger.click();
  const picker = page.getByRole('group', { name: 'Choose a schedule', exact: true });
  await picker.waitFor();
  await waitForOneOfLabel(picker, 'Hourly');
  await selectOneOf(page, picker.getByRole('combobox', { name: 'Repeats' }), 'Daily');
  await waitForOneOfLabel(picker, 'Daily');
  await chooseHour(picker, ['9', '17']);
  const expression = picker.getByRole('textbox', { name: 'Expression' });
  assert.equal((await expression.inputValue()).split(' ')[2], '9,17');
  await clearPickerField(picker, expression, 'Clear value: Expression');
  assert.equal(await expression.inputValue(), '');
  await picker.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(await stock.inputValue(), '0 0/15 * * * *');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

export async function testPrimitiveExamples(page, url, tag, webcomponent) {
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
  const newsletterField = page.locator(
    '.jsonforms-primitive-presence:has([id$="newsletter-input"])',
  );
  await newsletterField.getByText('Subscribe to the newsletter', { exact: true }).click();
  assert.ok(await newsletter.isChecked());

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

export async function testSplitLayoutExample(page, url, tag, webcomponent) {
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

export async function testConditionalFieldsExample(page, url, tag, webcomponent) {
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
  await assertRequiredField(vat, true, true);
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
  const example = vuetify
    ? { field: /^Username\b/i, script: 'Clear', submit: 'Simulate Login', afterScript: '' }
    : {
        field: 'Status',
        script: 'Run Script',
        submit: 'Simulate Submit',
        afterScript: 'Updated from inline script',
      };
  const field = page.getByRole('textbox', { name: example.field, exact: true });
  await field.waitFor();
  if (vuetify) assert.equal(await field.inputValue(), 'john.doe@email.com');
  const input = await field.elementHandle();
  try {
    await page.getByRole('button', { name: example.script, exact: true }).click();
    await page.waitForFunction(
      ([input, expected]) => input.value === expected,
      [input, example.afterScript],
    );
    assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  } finally {
    await input.dispose();
  }

  if (vuetify) {
    await field.fill('john.doe@email.com');
    await page.locator('input[type="password"]').fill('example-password');
    await page.locator('input[type="password"]').press('Tab');
  }
  await page.getByRole('button', { name: example.submit, exact: true }).click();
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

export async function testJobTheme(page, url, tag, webcomponent) {
  const vuetify = tag.endsWith('vuetify');
  if (vuetify) {
    await page.addInitScript(() => localStorage.setItem('vuetify-example-theme', 'shrine'));
  }
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(
    `${url}?fixture=job-theme#/examples/job?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const toggle = page.getByRole('button', { name: /^(Toggle Theme|Смени тема)$/ });
  const name = page.getByRole('textbox', { name: 'First Name', exact: true });
  async function expectTheme(dark, isElement = webcomponent) {
    if (vuetify) {
      const button = await toggle.elementHandle();
      try {
        await page.waitForFunction(
          ([element, scheme]) => getComputedStyle(element).colorScheme === scheme,
          [button, dark ? 'dark' : 'light'],
        );
      } finally {
        await button.dispose();
      }
      return;
    }
    const mode = dark ? '.dark' : ':not(.dark)';
    await page.locator(dark ? 'html.app-dark' : 'html:not(.app-dark)').waitFor();
    if (isElement)
      await page
        .locator(tag)
        .locator(`.jsonforms-${tag.split('-').at(-1)}-webcomponent${mode}`)
        .waitFor();
  }
  await toggle.waitFor();
  if (vuetify) await toggle.locator('.mdi-weather-sunny, .mdi-weather-night').waitFor();
  else assert.match(await toggle.textContent(), /◐/);
  await name.fill('Grace');
  await name.press('Tab');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await expectTheme(true);
  await page.emulateMedia({ colorScheme: 'light' });
  await expectTheme(false);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectTheme(true);
  assert.equal(await name.inputValue(), 'Grace');
  if (vuetify) {
    assert.equal(
      await page.evaluate(() => localStorage.getItem('vuetify-example-theme')),
      'shrine',
    );
    if (webcomponent) {
      assert.equal(
        await page.locator(tag).evaluate((element) => element.vuetifyOptions.theme.defaultTheme),
        'shrine',
      );
    }
    await page.getByRole('button', { name: 'Customize theme' }).click();
    await page.getByText('BasilDark', { exact: true }).click();
    await page.locator('.v-application.v-theme--basilDark').waitFor();
    await page.keyboard.press('Escape');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.locator('.v-application.v-theme--basil').waitFor();
    await expectTheme(false);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expectTheme(true);
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.getItem('vuetify-example-theme'))),
      'basilDark',
    );
  }
  await toggle.press('Enter');
  await expectTheme(false);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectTheme(false);
  await toggle.press('Space');
  await expectTheme(true);
  await selectJobLocale(page, vuetify, 'Locale', 'Български');
  const localizedName = page.getByRole('textbox', { name: 'Първо име', exact: true });
  await localizedName.waitFor();
  assert.equal(await localizedName.inputValue(), 'Grace');
  const switchHost = webcomponent ? 'Use Vue renderer' : 'Use web component';
  await page.getByRole('button', { name: switchHost, exact: true }).click();
  await page.locator(tag).waitFor({ state: webcomponent ? 'detached' : 'attached' });
  await expectTheme(true, !webcomponent);
  await localizedName.waitFor();
  assert.equal(await localizedName.inputValue(), 'Grace');
  await selectJobLocale(page, vuetify, 'Език', 'English');
  await name.waitFor();
  assert.equal(await name.inputValue(), 'Grace');
  const field = await name.elementHandle();
  try {
    await page.getByRole('button', { name: 'Show form only', exact: true }).press('Enter');
    await page.getByRole('tab', { name: 'Schema', exact: true }).waitFor({ state: 'hidden' });
    assert.ok(await name.evaluate((element, original) => element === original, field));
    await name.fill('Grace Hopper');
    await name.press('Tab');
    await page.getByRole('button', { name: 'Show full app', exact: true }).press('Enter');
    assert.ok(await name.evaluate((element, original) => element === original, field));
    assert.equal(await name.inputValue(), 'Grace Hopper');
  } finally {
    await field.dispose();
  }
  const schemaTab = page.getByRole('tab', { name: 'Schema', exact: true });
  await schemaTab.click();
  await page.getByRole('button', { name: 'Show form only', exact: true }).press('Enter');
  await name.waitFor();
  await page.getByRole('button', { name: 'Show full app', exact: true }).press('Enter');
  await schemaTab.and(page.locator('[aria-selected="true"]')).waitFor();
}

export async function testPublishedJobActions(page, url, tag, webcomponent) {
  const shell = tag.endsWith('-vuetify') ? '.v-application' : '.app-shell';
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(
    `${url}#/examples/spec-job-application?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const form = webcomponent ? page.locator(tag) : page;
  const toggle = form.getByRole('button', { name: 'Toggle Theme', exact: true });
  const firstName = form.getByRole('textbox', { name: 'First Name', exact: true });
  const scheme = (element) => getComputedStyle(element).colorScheme;
  const app = page.locator(shell).first();
  await firstName.fill('Grace');
  await firstName.press('Tab');
  assert.equal(await firstName.evaluate(scheme), 'dark');
  assert.equal(await app.evaluate(scheme), 'dark');
  const language = await page.locator('html').getAttribute('lang');

  await toggle.press('Enter');
  const input = await firstName.elementHandle();
  try {
    await page.waitForFunction(
      (element) => getComputedStyle(element).colorScheme === 'light',
      input,
    );
    assert.equal(await app.evaluate(scheme), 'dark');
    await form.getByRole('button', { name: 'Български', exact: true }).click();
    const localizedName = form.getByRole('textbox', { name: 'Първо име', exact: true });
    assert.equal(await localizedName.inputValue(), 'Grace');
    await form.getByText('Кандидатстване за работа', { exact: true }).waitFor();
    await form.getByText('Информация за адреса', { exact: true }).waitFor();
    await page.getByRole('tab', { name: 'Schema', exact: true }).waitFor();
    assert.equal(await page.locator('html').getAttribute('lang'), language);
    await form.getByRole('button', { name: 'English', exact: true }).click();
    assert.equal(await firstName.inputValue(), 'Grace');
    await toggle.press('Space');
    await page.waitForFunction(
      (element) => getComputedStyle(element).colorScheme === 'dark',
      input,
    );
    assert.equal(await app.evaluate(scheme), 'dark');
  } finally {
    await input.dispose();
  }
}

export async function testPublishedFontExample(page, url, tag, webcomponent) {
  await page.goto(
    `${url}#/examples/spec-web-component-fonts?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const inputs = (webcomponent ? page.locator(tag) : page).getByRole('textbox', {
    name: 'Your name',
    exact: true,
  });
  const first = inputs.first();
  const remaining = page.locator('[data-font-form="remaining"]').getByRole('textbox');
  const family = webcomponent ? 'Patrick Hand Shadow Form' : 'Patrick Hand Demo Form';
  const fontFamily = (element) => getComputedStyle(element).fontFamily;
  assert.equal(await first.inputValue(), 'Alex Morgan');
  assert.equal(await remaining.inputValue(), 'Taylor Hayes');
  assert.equal(await page.locator(tag).count(), webcomponent ? 2 : 0);
  for (const input of [first, remaining]) {
    assert.ok((await input.evaluate(fontFamily)).includes(family));
    assert.deepEqual(
      await input.evaluate(async (element, family) => {
        const faces = await document.fonts.load(`16px "${family}"`, element.value);
        return faces.map((face) => face.status);
      }, family),
      ['loaded'],
    );
  }
  const heading = page.getByRole('heading', { name: 'JSON Forms', exact: true }).last();
  assert.doesNotMatch(await heading.evaluate(fontFamily), /Patrick Hand/);
  await first.fill('Ada Lovelace');
  await first.press('Tab');
  assert.equal(await remaining.inputValue(), 'Taylor Hayes');
  await page.getByRole('button', { name: 'Remove first form', exact: true }).click();
  assert.equal(await inputs.count(), 1);
  assert.equal(await remaining.inputValue(), 'Taylor Hayes');
  assert.ok((await remaining.evaluate(fontFamily)).includes(family));
  assert.deepEqual(
    await page.evaluate(
      async (family) =>
        (await document.fonts.load(`16px "${family}"`, 'Taylor Hayes')).map((face) => face.status),
      family,
    ),
    ['loaded'],
  );
}

async function selectJobLocale(page, vuetify, label, locale) {
  if (vuetify) {
    await page.getByRole('combobox', { name: label, exact: true }).press('Enter');
    await page.getByRole('option', { name: locale, exact: true }).click();
  } else {
    await page.getByRole('button', { name: locale, exact: true }).click();
  }
}

async function testDemoNavigation(page, url, tag, webcomponent) {
  const route = '#/examples/spec-input-adornments';
  const preferences = `drawer=false&use-webcomponent=${webcomponent}&read-only=false`;
  await page.goto(`${url}?read-only=true${route}?${preferences}&active-tab=uiSchema`);
  await page.locator('.monaco-editor:visible .view-lines').first().waitFor();
  const hostButton = page.getByRole('button', {
    name: webcomponent ? 'Use Vue renderer' : 'Use web component',
    exact: true,
  });
  const logo = hostButton.locator('svg');
  const animation = () => logo.evaluate((element) => getComputedStyle(element).animationName);
  assert.equal(await logo.getAttribute('aria-hidden'), 'true');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal((await animation()) !== 'none', webcomponent);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await animation(), 'none');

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

  await page.getByRole('button', { name: /^(Show|Toggle) navigation$/ }).click();
  const navigation = page.getByRole('navigation', { name: 'Examples', exact: true });
  await navigation.getByText(/^Spec: Numeric controls\b/i).click();
  await page.waitForURL((url) => url.hash.startsWith('#/examples/spec-numeric-controls'));
  assert.equal(
    new URLSearchParams(new URL(page.url()).hash.split('?')[1]).has('active-tab'),
    false,
  );
  await page.goBack();
  await page.waitForURL(
    (url) => url.hash.startsWith(route) && url.hash.includes('active-tab=uiSchemas'),
  );
  await page.locator('.monaco-editor:visible .view-lines').first().waitFor();
  await tab('Demo').click();
  await weight.waitFor();
  assert.equal(await weight.inputValue(), '3.6');
  await testResponsiveDrawerUrl(page);
  assert.equal(await weight.inputValue(), '3.6');
}

async function testResponsiveDrawerUrl(page) {
  const wide = page.viewportSize();
  const compact = { width: 390, height: 844 };
  const menu = page.getByRole('button', { name: /^(Show|Hide|Toggle) navigation$/ });
  const drawer = page.getByRole('dialog', { name: 'Examples', exact: true });
  const expanded = (value) => menu.and(page.locator(`[aria-expanded="${value}"]`)).waitFor();

  await page.evaluate(() => {
    const [example, query] = location.hash.split('?');
    const params = new URLSearchParams(query);
    params.delete('drawer');
    location.hash = `${example}${params.size ? `?${params}` : ''}`;
  });
  await expanded(true);
  const defaultUrl = page.url();
  await page.setViewportSize(compact);
  await expanded(false);
  assert.equal(page.url(), defaultUrl);

  await menu.click();
  await drawer.waitFor();
  await page.waitForURL(
    (url) => new URLSearchParams(url.hash.split('?')[1]).get('drawer') === 'true',
  );
  const openUrl = page.url();
  await page.setViewportSize(wide);
  await expanded(true);
  await page.setViewportSize(compact);
  await drawer.waitFor();
  assert.equal(page.url(), openUrl);

  await page.keyboard.press('Escape');
  await expectDrawerClosed(page, drawer, menu);
  assert.equal(page.url(), defaultUrl);
  await page.setViewportSize(wide);
  await expanded(true);
}

async function testDemoSpec13(page, origin, tag, webcomponent) {
  const mode = `?drawer=false&use-webcomponent=${webcomponent}`;
  await page.goto(`${origin}#/examples/spec-signature-capture${mode}`);
  const field = page.getByRole('group', { name: 'New signature', exact: true });
  const sign = await expectRequiredSignatureFeedback(field, /^Sign to acknowledge the workshop\.$/);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  const draw = async () => {
    const canvas = field.locator('[data-signature-surface]');
    await canvas.waitFor();
    const bounds = await canvas.boundingBox();
    await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  };
  await sign.press('Enter');
  await draw();
  await field.getByRole('button', { name: 'Clear drawing', exact: true }).press('Enter');
  const cancel = field.getByRole('button', { name: 'Cancel', exact: true });
  assert.ok(await cancel.evaluate((button) => button.getRootNode().activeElement === button));
  await page.keyboard.press('Escape');
  await sign.and(page.locator(':focus')).waitFor({ timeout: 5000 });
  await sign.press('Enter');
  await draw();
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

export async function testDemoEditorPalette(page, origin, _tag, webcomponent) {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => {
    self.MonacoEnvironment = { globalAPI: true };
  });
  await page.goto(
    `${origin}#/examples/main?drawer=false&use-webcomponent=${webcomponent}&active-tab=data`,
  );
  const workspace = page.locator('.monaco-editor:visible:not([data-host-palette-probe] *)');
  await workspace.waitFor();
  const uri = await workspace.getAttribute('data-uri');
  assert.ok(uri);
  await replaceJson(page, workspace, '{"paletteProbe":');
  const lines = workspace.locator('.view-lines');
  await lines.getByText(/paletteProbe/).waitFor();
  await workspace.evaluate((surface) => {
    const { editor } = self.monaco;
    if (!editor.getEditors().some((instance) => instance.getDomNode() === surface)) {
      throw new Error('The Monaco API must belong to the workspace editor');
    }
    editor.defineTheme('host-palette-probe', {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: { 'editor.background': '#314159' },
    });
    const host = document.createElement('div');
    host.dataset.hostPaletteProbe = '';
    Object.assign(host.style, {
      position: 'fixed',
      left: '-2000px',
      width: '300px',
      height: '100px',
    });
    document.body.append(host);
    const sentinel = editor.create(host, { value: 'Host editor', theme: 'host-palette-probe' });
    self.addEventListener('pagehide', () => sentinel.dispose(), { once: true });
  });
  const sentinel = page.locator('[data-host-palette-probe] .monaco-editor-background').first();
  const background = () =>
    sentinel.evaluate((element) => getComputedStyle(element).backgroundColor);
  assert.equal(await background(), 'rgb(49, 65, 89)');
  await waitForMonacoSurface(workspace, 'rgb(255, 255, 255)');
  await page.emulateMedia({ colorScheme: 'dark' });
  await waitForMonacoSurface(workspace, 'rgb(30, 30, 30)');
  assert.equal(await background(), 'rgb(49, 65, 89)');
  assert.equal(await workspace.getAttribute('data-uri'), uri);
  await lines.getByText(/paletteProbe/).waitFor();
  assert.ok(
    await workspace.locator('textarea.inputarea').evaluate((el) => el === document.activeElement),
  );
  await page.getByRole('tab', { name: 'Schema', exact: true }).click();
  await workspace.nth(1).waitFor({ state: 'hidden' });
  await waitForMonacoSurface(workspace, 'rgb(30, 30, 30)');
  assert.notEqual(await workspace.getAttribute('data-uri'), uri);
  assert.equal(await background(), 'rgb(49, 65, 89)');
}

export async function testDemoAdditionalErrors(page, origin, tag, webcomponent) {
  await page.goto(
    `${origin}#/examples/spec-additional-errors?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const report = page.getByRole('button', { name: 'Submit (rejected)', exact: true });
  await report.click();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  const emailError = page.getByText('That address is already registered.', { exact: true });
  const phoneError = page.getByText('We could not reach this number.', { exact: true });
  const twoErrors = page.getByRole('status', { name: 'Additional errors: 2', exact: true });
  await emailError.waitFor();
  await phoneError.waitFor();
  await twoErrors.waitFor();
  const demoTab = page.getByRole('tab', { name: /^Demo\b/ });
  const validationTrigger = (status) => (tag.endsWith('-antdv') ? status : demoTab);
  const tooltip = page.locator('.demo-validation-tooltip:visible');
  await validationTrigger(twoErrors).hover();
  await tooltip.getByText(/\/contact\/email.*Server.*already registered/).waitFor();
  await tooltip.getByText(/\/contact\/phone.*Server.*could not reach/).waitFor();
  await report.hover();
  await tooltip.waitFor({ state: 'hidden' });
  await page.keyboard.press('Tab');
  const trigger = validationTrigger(twoErrors);
  await trigger.focus();
  await trigger.and(page.locator(':focus-visible')).waitFor();
  await tooltip.getByText(/\/contact\/email.*Server.*already registered/).waitFor();

  await setDemoLocale(page, tag, 'bg', 'Bulgarian (bg)');
  const localizedEmail = page.getByRole('textbox', { name: 'Имейл', exact: true });
  const localizedPhone = page.getByText('Не успяхме да се свържем с този номер.', { exact: true });
  await page.getByRole('button', { name: 'Изпрати (отхвърлено)', exact: true }).waitFor();
  await page.getByText('Този адрес вече е регистриран.', { exact: true }).waitFor();
  await localizedPhone.waitFor();
  assert.equal(await localizedEmail.inputValue(), 'ada@example.com');
  await localizedEmail.fill('updated@example.com');
  await localizedEmail.press('Tab');
  await setDemoLocale(page, tag, 'en', 'English (en)');
  const email = page.getByRole('textbox', { name: 'Email', exact: true });
  assert.equal(await email.inputValue(), 'updated@example.com');
  await emailError.waitFor({ state: 'hidden' });
  await phoneError.waitFor();
  const oneError = page.getByRole('status', { name: 'Additional errors: 1', exact: true });
  await oneError.waitFor();

  await page.getByRole('tab', { name: 'Reported', exact: true }).click();
  const editorError = page.getByText(/^Code contains \d+ errors?\./);
  await editorError.waitFor();
  await twoErrors.waitFor();
  const summary = page.getByRole('textbox', { name: 'Summary', exact: true });
  await summary.fill('x');
  await summary.press('Tab');
  const combinedErrors = page.getByRole('status', {
    name: 'Schema errors: 1, Additional errors: 2',
  });
  await combinedErrors.waitFor();
  await validationTrigger(combinedErrors).hover();
  await tooltip.getByText('Schema errors', { exact: true }).waitFor();
  await tooltip.getByText('Additional errors', { exact: true }).waitFor();
  await tooltip.getByText(/Policy.*Monaco.*Code contains/i).waitFor();
  await checkValidationModes(page, tag, summary, editorError, combinedErrors);
  await summary.fill('Ready');
  await summary.press('Tab');
  const editor = page.locator('.monaco-editor:visible').filter({
    has: page.getByRole('textbox', { name: 'Access policy (JSON)', exact: true }),
  });
  await replaceJson(page, editor, '{"allow":["deploy"],"deny":[]}');
  await editorError.waitFor({ state: 'hidden' });
  await oneError.waitFor();

  await page.getByRole('tab', { name: 'From the server', exact: true }).click();
  await phoneError.waitFor();
  await page.getByRole('button', { name: 'Clear them', exact: true }).click();
  await phoneError.waitFor({ state: 'hidden' });
  await oneError.waitFor({ state: 'hidden' });

  await page.getByRole('tab', { name: 'Not reported', exact: true }).click();
  const quietEditor = page.locator('.monaco-editor:visible').filter({
    has: page.getByRole('textbox', { name: 'Draft policy (JSON, not reported)', exact: true }),
  });
  await quietEditor.locator('.squiggly-error, .squiggly-warning').first().waitFor();
  assert.equal(await page.getByRole('status', { name: /Additional errors:/ }).count(), 0);
}

async function checkValidationModes(page, tag, summary, editorError, combinedErrors) {
  const schemaError = page.getByText('Write at least five characters.', { exact: true });
  const select = (value, label) =>
    selectDemoSetting(page, tag, 'Validation', value, new RegExp(`^${label}$`, 'i'));
  await schemaError.waitFor();
  await summary.evaluate((input) => (input.dataset.validationModeProbe = 'original'));

  await select('ValidateAndHide', 'Validate and hide');
  await schemaError.waitFor({ state: 'hidden' });
  await combinedErrors.waitFor();
  await editorError.waitFor();

  await select('NoValidation', 'No validation');
  await combinedErrors.waitFor({ state: 'hidden' });
  await page
    .getByRole('status', { name: 'Additional errors: 2, Schema not validated', exact: true })
    .waitFor();
  await editorError.waitFor();

  await select('ValidateAndShow', 'Validate and show');
  await combinedErrors.waitFor();
  await schemaError.waitFor();
  assert.equal(await summary.inputValue(), 'x');
  assert.equal(await summary.getAttribute('data-validation-mode-probe'), 'original');
}

export async function testDemoHostSwitch(page, origin, tag, webcomponent) {
  await page.goto(
    `${origin}#/examples/spec-additional-errors?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const tab = (name) => page.getByRole('tab', { name, exact: typeof name === 'string' });
  const demo = tab(/^Demo\b/);
  const host = page.locator(tag);
  const errors = page.getByRole('status', {
    name: 'Schema errors: 1, Additional errors: 2',
    exact: true,
  });
  const email = page.getByRole('textbox', { name: 'Email', exact: true });
  const editor = page.locator('.monaco-editor:visible');
  const draft = '{\n  "draft":';
  const expectDraft = () =>
    editor
      .locator('.view-lines')
      .getByText(/"draft":/)
      .waitFor();
  const switchHost = async (toElement) => {
    await page
      .getByRole('button', {
        name: toElement ? 'Use web component' : 'Use Vue renderer',
        exact: true,
      })
      .click();
    await host.waitFor({ state: toElement ? 'attached' : 'detached' });
    await expectDraft();
    assert.equal(await tab(/^Data$/).getAttribute('aria-selected'), 'true');
    await demo.click();
    await errors.waitFor();
    assert.equal(await email.inputValue(), 'ada@example.com');
    assert.equal(await email.isEditable(), false);
  };

  await tab('Data').click();
  await replaceJson(
    page,
    editor,
    JSON.stringify({ ...additionalErrorsData, summary: 'x', policy: '{}' }),
  );
  await page.getByRole('button', { name: 'Apply Data', exact: true }).click();
  await demo.click();
  await page.getByRole('button', { name: 'Submit (rejected)', exact: true }).click();
  await errors.waitFor();
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  await settings.click();
  await drawer.getByRole('checkbox', { name: 'Read-only', exact: true }).check();
  await drawer.getByRole('button', { name: 'Close settings', exact: true }).click();
  await expectDrawerClosed(page, drawer, settings);
  await tab(/^Data$/).click();
  await replaceJson(page, editor, draft);
  await expectDraft();
  await switchHost(!webcomponent);
  await tab(/^Data$/).click();
  await switchHost(webcomponent);
  await tab('Reported').click();
  const summary = page.getByRole('textbox', { name: 'Summary', exact: true });
  assert.equal(await summary.inputValue(), 'x');
}

export async function testWorkspaceFormDocument(page, origin, tag, webcomponent) {
  await testFormDocument(page, origin, webcomponent);
  await page.getByRole('tab', { name: 'Demo', exact: true }).click();
  await testImportedConfigSettings(page);
  await testAppliedTranslations(page, tag);

  const payload = { data: { message: 'Inferred from imported data' } };
  await importDemoForm(page, 'data-only.form.json', payload);
  const field = page.getByRole('textbox', { name: 'Message', exact: true });
  await field.waitFor();
  assert.equal(await field.inputValue(), payload.data.message);
  const { document } = await downloadDemoForm(page);
  assert.deepEqual(document.data, payload.data);
  assert.equal(Object.hasOwn(document, 'schema'), false);
  assert.equal(Object.hasOwn(document, 'uischema'), false);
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
  await restoreDemoWorkspace(page);
  const menu = page.getByRole('button', { name: 'Toggle navigation' });
  await menu.click();
  const search = page.getByRole('searchbox', { name: 'Search examples' });
  await search.fill('no example with this name');
  await page.getByRole('status').getByText('No examples match your search.').waitFor();
  await page.getByLabel('Example source', { exact: true }).selectOption({ label: 'All examples' });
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

export async function testWorkspacePanels(page, origin, tag, webcomponent) {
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
  assert.equal(
    await divider.evaluate((element) => {
      const id = element.getAttribute('aria-controls');
      return Boolean(
        id && element.getRootNode().getElementById(id)?.classList.contains('demo-splitter-main'),
      );
    }),
    true,
  );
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
  const after = await divider.evaluate(
    (element) =>
      new Promise((resolve) =>
        requestAnimationFrame(() => resolve(Number(element.getAttribute('aria-valuenow')))),
      ),
  );
  assert.ok(after > before, `Form pane should widen after ArrowRight (${before} to ${after})`);
  await page.getByRole('button', { name: 'Show form only' }).press('Enter');
  await divider.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'Show full app' }).press('Enter');
  await divider.and(page.locator(`[aria-valuenow="${after}"]`)).waitFor();

  await page.setViewportSize({ width: 900, height: 880 });
  await page.getByRole('button', { name: /^(Show|Toggle) navigation$/ }).click();
  await divider.waitFor({ state: 'hidden' });
  await expectStackedWorkspace(page, split);
  await page.getByRole('button', { name: /^(Hide|Toggle) navigation$/ }).click();
  await divider.and(page.locator(`[aria-valuenow="${after}"]`)).waitFor();
  await page.setViewportSize({ width: 1280, height: 880 });

  if (tag.endsWith('-antdv')) {
    await testAntdvSplitterDirection(page, divider, split.locator('.demo-splitter-main'), dataPane);
  }
  await page.setViewportSize({ width: 640, height: 880 });
  await divider.waitFor({ state: 'hidden' });
  await expectStackedWorkspace(page, split);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Read-only', exact: true }).click();
  await page.waitForFunction(() => window.location.hash.includes('read-only=true'));
}

async function expectStackedWorkspace(page, split) {
  const frame = await split.elementHandle();
  try {
    await page.waitForFunction((element) => {
      const main = element.querySelector('.demo-splitter-main')?.getBoundingClientRect();
      const data = element.querySelector('.demo-splitter-data')?.getBoundingClientRect();
      return main && data && data.y >= main.bottom - 1;
    }, frame);
  } finally {
    await frame.dispose();
  }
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
  assert.equal(
    await dataPane
      .locator('.view-lines')
      .evaluate((element) => getComputedStyle(element).direction),
    'ltr',
  );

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

function assertMonacoCoverage(hits, { tag, family, webcomponent }) {
  assert.ok(
    [...hits].some(
      ([file, lines]) =>
        file.startsWith('packages/jsonforms-vue-demo-common/src/') && lines.size > 0,
    ),
    `No shared demo source coverage from ${tag}`,
  );
  if (webcomponent) return;
  const editorSource =
    family === 'vuetify'
      ? 'packages/jsonforms-vue-vuetify-extended-renderers/src/components/VMonacoEditor/VMonacoEditor.vue'
      : 'packages/jsonforms-vue-extended-renderers/src/components/MonacoEditor.vue';
  assert.ok(hits.get(editorSource)?.size, `No direct Monaco source coverage from ${tag}`);
}

function assertTableCoverage(hits, { tag, webcomponent }) {
  if (webcomponent) return;
  const source = 'packages/jsonforms-vue-renderer-common/src/interaction/detailDialogGeometry.ts';
  assert.ok(hits.get(source)?.size, `No direct dialog coverage from ${tag}`);
}

async function runDemoExamples(page, host, hits) {
  const { root, origin, tag, webcomponent } = host;
  const run = (example) => example(page, origin, tag, webcomponent);

  async function collect(resetOnNavigation = true, verify) {
    if (!hits) return;
    const lineHits = await collectBrowserLineHits(page, root, origin);
    verify?.(lineHits, host);
    mergeLineHits(hits, lineHits);
    await page.coverage.startJSCoverage({ resetOnNavigation });
  }

  if (hits) await page.coverage.startJSCoverage({ resetOnNavigation: false });
  await run(testExampleSources);
  await run(testDemoNavigation);
  await run(testInferenceExample);
  await run(testJsonEditorDemo);
  await run(testDraft07MetaschemaDemo);
  await run(testMonacoExample);
  await collect(false, assertMonacoCoverage);

  await run(testTableDetailExample);
  await run(testMaskedTableExample);
  await run(testEditorDetailsExample);
  await collect(true, assertTableCoverage);

  for (const example of [
    testOneOfExample,
    testTemplateLanguagesExample,
    testMixedDemo,
    testRecursiveTreeExample,
    testRecursiveObjectExample,
    testObjectControlDemo,
    testTreeMaxDepthDemo,
    testSchemaResourcesExample,
    testTemporalClearingExample,
    testDemoAdditionalErrors,
    testDemoHostSwitch,
    testSliderExample,
    testSuggestionClearingExample,
    testChoiceClearingExample,
    testChoiceCardsClearingExample,
    testCategorizationExample,
    testGroupDefaultsExample,
  ]) {
    await run(example);
    await collect();
  }
  await run(testArrayChoiceClearingExample);
  await run(testInputAdornmentsExample);
  await collect();
  await run(testCronExample);
  await collect(false);

  for (const example of [
    testPrimitiveExamples,
    testHorizontalSizingExample,
    testSpecLayoutSizingExample,
    testSplitLayoutExample,
    testSpecSplitLayoutDemo,
    testConditionalFieldsExample,
    testLabelInterpolationExample,
    testButtonExample,
    testSpecButtonActionsDemo,
    testWorkspaceFormDocument,
    testRegistryEditor,
    testSchemaEditorDrafts,
    testJobTheme,
    testPublishedJobActions,
    testPublishedFontExample,
    testValidatorProfileDemo,
    testDemoMonacoExternalSelection,
    testDemoBrowserLocale,
  ]) {
    await run(example);
  }
  if (hits) mergeLineHits(hits, await collectBrowserLineHits(page, root, origin));
}

async function verifyDemoHost(browser, host, hits, focused) {
  const { origin, tag, webcomponent } = host;
  const page = await browser.newPage({ viewport: { width: 1280, height: 880 } });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    // Third-party font and image hosts are unnecessary for form interactions.
    await page.route(/^https:/, (route) => route.abort());
    if (focused) await focused(page, origin, tag, webcomponent);
    else await runDemoExamples(page, host, hits);
    assert.deepEqual(errors, []);
    const mode = webcomponent ? 'Web Component' : 'Vue';
    console.log(`Verified ${tag} demos (${mode})`);
  } catch (error) {
    const visibleEditor = await page
      .locator('.monaco-editor:visible .view-lines')
      .allTextContents();
    const pageText = await page.locator('body').innerText();
    throw new Error(
      `${tag} (${webcomponent ? 'web component' : 'Vue'}) at ${page.url()}
${errors.join('\n')}
${visibleEditor.join('\n').slice(0, 500)}
${pageText.slice(-1000)}`,
      { cause: error },
    );
  } finally {
    await page.close();
  }
}

export async function testDemoHosts(browser, hits, focused, families = demoFamilies, base = '/') {
  for (const family of families) {
    const tag = `jsonforms-vue-${family}`;
    const root = resolve('apps', `${tag}-demo`, 'dist');
    const server = await serveDemo(root, base);
    const origin = `http://127.0.0.1:${server.address().port}${base}`;
    try {
      for (const webcomponent of [false, true]) {
        await verifyDemoHost(browser, { family, root, origin, tag, webcomponent }, hits, focused);
      }
    } finally {
      server.close();
    }
  }
}

export { testButtonExample, testDemoNavigation, testDemoSpec13, testDemoWorkspace };

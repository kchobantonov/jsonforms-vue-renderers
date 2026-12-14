import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { testAntdvShell } from './test/antdv-shell.mjs';
import {
  testAdditionalProperties,
  testAdditionalPropertyPagination,
  testDeclaredPropertyPatterns,
  testPropertyPatterns,
} from './test/additional-properties.mjs';
import {
  collectBrowserLineHits,
  mergeLineHits,
  reportBrowserCoverage,
} from './test/browser-coverage.mjs';
import {
  testDemoHosts,
  testDemoNavigation,
  testDemoSpec13,
  testRecursiveTreeExample,
  testDemoWorkspace,
  testShadcnWorkspace,
  testMixedDemo,
} from './test/demo-host.mjs';
import { testTemporalDate } from './test/temporal-date.mjs';
import { testTemporalClearing } from './test/temporal-clearing.mjs';
import { testTextLifecycleClearing } from './test/text-lifecycle-clearing.mjs';
import { testArrayChoiceFeedback } from './test/array-choice-feedback.mjs';
import { testArrayChoiceClearing, testArrayChoiceContains } from './test/array-choice-clearing.mjs';
import { testChips } from './test/chips.mjs';
import { testMultiChoice } from './test/multi-choice.mjs';
import { testLabelInterpolation, testPresentation } from './test/presentation.mjs';
import { testAdapterOperationPolicy } from './test/adapter-operation-policy.mjs';
import {
  testTemplateComposition,
  testVueTemplateEngineUnavailable,
} from './test/template-composition.mjs';
import { testConditionalTemplate } from './test/conditional-template.mjs';
import { testConditionalFields } from './test/conditional-fields.mjs';
import {
  testCategorizationAccordion,
  testCategorizationStepper,
  testMissingCategoryInitial,
} from './test/categorization.mjs';
import { testSchemaInference } from './test/schema-inference.mjs';
import { testUnrestrictedArray } from './test/unrestricted-array.mjs';
import { testRuleIsolation } from './test/rule-isolation.mjs';
import { testValidatorTransforms } from './test/validator-transforms.mjs';
import { testComputedDefaults } from './test/computed-defaults.mjs';
import { testGroupRegions } from './test/group-regions.mjs';
import { testArrayPanel } from './test/array-panel.mjs';
import { testCollectionItemValidation } from './test/collection-item-validation.mjs';
import {
  testContainerValidation,
  testValidatorLocalization,
} from './test/container-validation.mjs';
import { testTableRowDetails } from './test/table-row-details.mjs';
import { testCompositeSummary, testCompositeSummaryTouch } from './test/composite-summary.mjs';
import { testCompositeDialogActions } from './test/composite-dialog-actions.mjs';
import { testTableColumns } from './test/table-columns.mjs';
import { testTablePagination } from './test/table-pagination.mjs';
import { testTableSummaries } from './test/table-summaries.mjs';
import { testLayoutParts } from './test/layout-parts.mjs';
import { testChoiceCards, testChoiceCardsTouch } from './test/choice-cards.mjs';
import { testChoiceClearing, testChoiceClearingTouch } from './test/choice-clearing.mjs';
import { testChoiceGroups } from './test/choice-groups.mjs';
import { testChoiceIdentity, testChoiceSearch } from './test/choice-identity.mjs';
import { testMixedSelection } from './test/mixed-selection.mjs';
import { selectOneOf } from './test/oneof-select.mjs';
import { testMixedJson } from './test/mixed-json.mjs';
import { testMonacoWorkerAssets } from './test/monaco-workers.mjs';
import { testMonacoDiagnostics, testMonacoJsonString } from './test/monaco-diagnostics.mjs';
import { testSliderContract } from './test/slider.mjs';
import { testDataProvider } from './test/data-provider.mjs';
import { testColorProfile } from './test/color-profile.mjs';
import {
  testMonacoFullscreen,
  testMonacoLanguages,
  testMonacoSizing,
  testMonacoThemes,
  testVuetifyPaletteLifecycle,
  testVuetifyMonacoUnavailable,
} from './test/monaco-themes.mjs';
import { testMixedLayout, testMixedTree, testMixedTreePropertyNames } from './test/mixed-tree.mjs';
import { testTemporalClock, testTemporalDateTime } from './test/temporal-clock.mjs';
import { testPendingAction, testTableTextClear, testTextTable } from './test/text.mjs';
import { testReadonlyValidity } from './test/readonly-validity.mjs';
import { testOneOfDropdown } from './test/oneof-dropdown.mjs';
import { testSchemaResources } from './test/schema-resources.mjs';
import { testRecursiveObject } from './test/recursive-object.mjs';
import { testRecursiveTree } from './test/recursive-tree.mjs';
import { testBranchFeedback } from './test/branch-feedback.mjs';
import { testScalarComposition } from './test/scalar-composition.mjs';
import { testMaskedStrings, testTextClearing } from './test/masks.mjs';
import { testPasswordControls, testPasswordExample } from './test/password.mjs';
import { testInputAdornments } from './test/input-adornments.mjs';
import { testPickerAdornments } from './test/picker-adornments.mjs';
import { testCronControl } from './test/cron.mjs';
import { testPrimitivePresence } from './test/primitive-presence.mjs';
import { publicPackages } from './release-policy.mjs';
import { testSignatureCapture } from './test/signature-capture.mjs';
import { testManualElement } from './test/manual-element.mjs';
import { testWebComponentFontImports, testWebComponentFonts } from './test/web-component-fonts.mjs';

import {
  testContainsRemoval,
  testTupleControls,
  testTupleDialect,
  testTuplePositionLayouts,
  testTupleComplexDetails,
} from './test/tuples.mjs';

import { testVuetifyShell } from './test/vuetify-shell.mjs';

const packed = process.argv.includes('--packed');
const demosOnly = process.argv.includes('--demos');
const demoWorkspaceOnly = process.argv.includes('--demo-workspace-only');
const focusedDemoShell = [
  ['--antdv-shell-only', testAntdvShell, 'antdv'],
  ['--vuetify-shell-only', testVuetifyShell, 'vuetify'],
].find(([flag]) => process.argv.includes(flag));
const shadcnWorkspaceOnly = process.argv.includes('--shadcn-workspace-only');
const navigationOnly = process.argv.includes('--navigation-only');
const spec13Only = process.argv.includes('--spec-1.3-only');
const sliderOnly = process.argv.includes('--slider-only');
const tablesOnly = process.argv.includes('--tables-only');
const tuplesOnly = process.argv.includes('--tuples-only');
const arrayChoicesOnly = process.argv.includes('--array-choices-only');
const layoutsOnly = process.argv.includes('--layouts-only');
const oneOfOnly = process.argv.includes('--oneof-only');
const branchFeedbackOnly = process.argv.includes('--branch-feedback-only');
const temporalOnly = process.argv.includes('--temporal-only');
const scalarCompositionOnly = process.argv.includes('--scalar-composition-only');
const readonlyOnly = process.argv.includes('--readonly-only');
const recursiveTreeOnly = process.argv.includes('--recursive-tree-only');
const passwordOnly = process.argv.includes('--password-only');
const inputAdornmentsOnly = process.argv.includes('--input-adornments-only');
const collectionsOnly = process.argv.includes('--collections-only');
const conditionalFieldsOnly = process.argv.includes('--conditional-fields-only');
const mixedFamily = ['antdv', 'shadcn', 'vuetify'].find((family) =>
  process.argv.includes(`--${family}-mixed-only`),
);
const mixedSelectorsOnly = process.argv.includes('--mixed-selectors-only');
const focusedRendererSuite = [
  [arrayChoicesOnly, testArrayChoices],
  [collectionsOnly, testCollectionPanels],
  [conditionalFieldsOnly, testConditionalFields],
  [layoutsOnly, testLayouts],
  [oneOfOnly, testOneOfDropdown],
  [branchFeedbackOnly, testBranchFeedback],
  [temporalOnly, testTemporalPickers],
  [scalarCompositionOnly, testScalarComposition],
  [readonlyOnly, testReadonlyValidity],
  [recursiveTreeOnly, testRecursiveTree],
  [passwordOnly, testPasswordControls],
  [inputAdornmentsOnly, testInputAdornments],
].find(([enabled]) => enabled)?.[1];
const focusedSpec =
  sliderOnly ||
  spec13Only ||
  tablesOnly ||
  tuplesOnly ||
  !!focusedRendererSuite ||
  !!mixedFamily ||
  mixedSelectorsOnly;
const fontsOnly = process.argv.includes('--fonts-only');
const measureCoverage = process.argv.includes('--coverage');
assert.ok(!(packed && measureCoverage), 'Collect browser coverage from workspace builds');
const browserHits = new Map();
const artifactDirectory = resolve(
  process.env.JSONFORMS_PACKED_ARTIFACTS ?? join(tmpdir(), 'jsonforms-vue-release-packs'),
);
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

async function testNumericControl(page, tag) {
  await page.evaluate((tag) => {
    const form = document.createElement(tag);
    form.schema = {
      type: 'object',
      properties: { quantity: { type: 'integer', maximum: 10 } },
    };
    form.uischema = { type: 'Control', scope: '#/properties/quantity' };
    form.data = { quantity: 0 };
    form.addEventListener('change', ({ detail }) => {
      const [change] = Array.isArray(detail) ? detail : [detail];
      document.body.dataset.quantity = JSON.stringify(change.data);
    });
    document.body.append(form);
  }, tag);

  const numeric = page.locator(tag).last();
  const input = numeric.locator('input');
  await page.waitForFunction(() => document.body.dataset.quantity === '{"quantity":0}');
  await input.fill('1.9');
  await input.press('Tab');
  await numeric.getByText('Enter a whole number.', { exact: true }).waitFor();
  assert.equal(await input.inputValue(), '1.9');
  assert.equal(await page.locator('body').getAttribute('data-quantity'), '{"quantity":0}');

  await input.fill('11');
  await numeric.getByText('Enter a value no greater than 10.', { exact: true }).waitFor();
  assert.equal(await page.locator('body').getAttribute('data-quantity'), '{"quantity":0}');
  await input.fill('7');
  await page.waitForFunction(() => document.body.dataset.quantity === '{"quantity":7}');
  const increase = numeric.getByRole('button', { name: /increase value/i });
  const clear = numeric.getByRole('button', { name: /^clear/i });
  assert.ok((await clear.boundingBox()).x < (await increase.boundingBox()).x);
  await increase.click();
  await page.waitForFunction(() => document.body.dataset.quantity === '{"quantity":8}');
  assert.equal(await clear.evaluate((el) => el.tabIndex), 0);
  await clear.focus();
  await clear.press('Enter');
  await page.waitForFunction(() => document.body.dataset.quantity === '{}');
  assert.equal(await input.inputValue(), '');
  assert.equal(await input.evaluate((el) => el.getRootNode().activeElement === el), true);
  const label = 'Изчистване на стойността';
  await numeric.evaluate((form, label) => {
    form.locale = 'bg';
    form.translations = { bg: { 'control.clearValue': label } };
    form.data = { quantity: 0 };
  }, label);
  const translated = numeric.getByRole('button', { name: label, exact: true });
  await translated.waitFor();
  await input.press('Tab');
  await translated.and(page.locator(':focus')).press('Space');
  await page.waitForFunction(() => document.body.dataset.quantity === '{}');
  await input.and(page.locator(':focus')).waitFor();
}

async function testMixedNumericControl(page, tag) {
  const { input, expected } = behavior.find(({ id }) => id === 'port-numeric-intent');
  await page.evaluate(
    ({ tag, input }) => {
      const form = document.createElement(tag);
      form.schema = { type: 'object', properties: { quantity: input.schema } };
      form.uischema = { type: 'Control', scope: '#/properties/quantity' };
      form.data = { quantity: input.data };
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        document.body.dataset.mixedQuantity = String(change.data.quantity);
      });
      document.body.append(form);
    },
    { tag, input },
  );

  const form = page.locator(tag).last();
  const editor = form
    .getByRole('spinbutton', { name: 'Quantity', exact: true })
    .or(form.getByRole('textbox', { name: 'Quantity', exact: true }));
  await editor.waitFor();
  const selector = form.getByRole('combobox', { name: 'Quantity' });
  const selectType = (type) => selectOneOf(page, selector, type);
  await selectType('number');
  assert.equal(await editor.inputValue(), String(input.data));
  await editor.fill(String(expected.data));
  await page.waitForFunction(
    (value) => document.body.dataset.mixedQuantity === value,
    String(expected.data),
  );
  await selectType(expected.selectedEditor);
  await form.getByText('Enter a whole number.', { exact: true }).waitFor();
  assert.equal(await editor.inputValue(), String(expected.data));
  assert.equal(
    await page.locator('body').getAttribute('data-mixed-quantity'),
    String(expected.data),
  );
}

async function testFileSelection(page, tag) {
  const { input, expected } = behavior.find(({ id }) => id === 'file-picker-uri-selection');
  await page.evaluate(
    ({ tag, schema, expected }) => {
      const form = document.createElement(tag);
      form.schema = { type: 'object', properties: { attachment: schema } };
      form.data = { attachment: expected.committedValue };
      form.config = { restrict: false };
      form.additionalErrors = [
        {
          instancePath: '/attachment',
          schemaPath: '',
          keyword: 'hostAttachment',
          params: {},
          message: 'Host supplied attachment error',
        },
      ];
      form.uischema = {
        type: 'VerticalLayout',
        elements: [
          {
            type: 'Control',
            scope: '#/properties/attachment',
            options: { format: 'file', formatMaximum: 3 },
          },
          { type: 'Button', action: 'readFile', label: 'Read file' },
        ],
      };
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        document.body.dataset.attachedFile = change.data.attachment ?? '';
        document.body.dataset.attachmentErrors = JSON.stringify(
          change.errors.map(({ keyword }) => keyword),
        );
      });
      form.addEventListener('validity-change', ({ detail }) => {
        form.latestValidity = Array.isArray(detail) ? detail[0] : detail;
      });
      form.addEventListener('handle-action', ({ detail }) => {
        const [action] = Array.isArray(detail) ? detail : [detail];
        document.body.dataset.actionFile = action.context.data.attachment ?? '';
      });
      document.body.append(form);
      const OriginalReader = window.FileReader;
      window.FileReader = class extends OriginalReader {
        readAsDataURL(file) {
          window.releaseFileRead = () =>
            new Promise((resolve) => {
              window.FileReader = OriginalReader;
              this.addEventListener('loadend', resolve, { once: true });
              super.readAsDataURL(file);
            });
        }
      };
    },
    { tag, schema: input.schema, expected },
  );

  const form = page.locator(tag).last();
  const chooser = form.locator('input[type="file"]');
  assert.equal(await chooser.getAttribute('accept'), input.file.mediaType);
  const file = {
    name: input.file.name,
    mimeType: input.file.mediaType,
    buffer: Buffer.from(input.file.utf8Contents),
  };
  await chooser.setInputFiles(file);
  await page.waitForFunction(() => !!window.releaseFileRead);
  assert.deepEqual(
    await form.evaluate((el) => ({
      pending: el.latestValidity.pending,
      keywords: el.latestValidity.additionalErrors.map(({ keyword }) => keyword),
    })),
    { pending: true, keywords: ['hostAttachment'] },
  );
  const command = form.getByRole('button', { name: 'Read file' });
  await command.evaluate(async (el) => {
    el.click();
    await new Promise(requestAnimationFrame);
  });
  assert.equal(await page.locator('body').getAttribute('data-action-file'), null);

  await form.getByRole('button', { name: 'Clear value' }).click();
  await page.waitForFunction(() => document.body.dataset.attachedFile === '');
  assert.equal(await form.evaluate((el) => el.latestValidity.pending), false);
  await page.evaluate(() => window.releaseFileRead());
  await command.click();
  await page.waitForFunction(() => document.body.dataset.actionFile === '');
  await chooser.setInputFiles(file);
  await page.waitForFunction(
    (value) => document.body.dataset.attachedFile === value,
    expected.committedValue,
  );
  await page.waitForFunction(
    () => document.body.dataset.attachmentErrors === '["hostAttachment","formatMaximum"]',
  );
  await chooser.dispatchEvent('cancel', { bubbles: true, composed: true });
  await page.waitForFunction(() => document.body.dataset.attachedFile === '');
  await page.waitForFunction(() => document.body.dataset.attachmentErrors === '["hostAttachment"]');
}

async function testFileArrayCell(page, tag, grid = false) {
  const { input } = behavior.find(({ id }) => id === 'file-picker-array-cell-options');
  const existing = grid
    ? 'data:image/png;filename=existing%20logo.png;base64,YWJjREVG'
    : input.acceptedValues[0];
  await page.evaluate(
    ({ tag, attachmentSchema, existing, grid }) => {
      delete document.body.dataset.fileArray;
      const form = document.createElement(tag);
      form.schema = {
        type: 'array',
        items: {
          type: 'object',
          properties: { files: { type: 'array', minItems: 1, items: attachmentSchema.items } },
        },
        definitions: attachmentSchema.definitions,
      };
      form.data = [{ files: [existing] }];
      form.uischema = {
        type: 'Control',
        scope: '#',
        options: {
          table: true,
          ...(grid
            ? {
                variant: 'ag-grid',
                agGridOptions: {
                  onFirstDataRendered: ({ api }) => {
                    form.testGrid = api;
                  },
                },
              }
            : {}),
          cells: { files: { format: 'file' } },
        },
      };
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        document.body.dataset.fileArray = JSON.stringify(change.data[0].files);
      });
      document.body.append(form);
    },
    { tag, attachmentSchema: input.schema, existing, grid },
  );
  const form = page.locator(tag).last();
  const chooser = form.locator('input[type="file"][multiple]');
  await chooser.waitFor({ state: 'attached', timeout: 5000 }).catch(async (error) => {
    const labels = await form.getByRole('columnheader').allTextContents();
    throw new Error(
      `${tag} ${grid ? 'AG Grid' : 'table'} missing attachment picker (columns: ${labels.join(', ')})`,
      {
        cause: error,
      },
    );
  });
  const rowId = grid
    ? await form.evaluate(({ testGrid }) => testGrid.getDisplayedRowAtIndex(0)?.id)
    : undefined;
  if (grid) assert.ok(rowId, 'The file grid should expose its initial row ID');
  await chooser.setInputFiles([
    { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('a') },
    { name: 'b.png', mimeType: 'image/png', buffer: Buffer.from('b') },
  ]);
  const first = 'data:image/png;base64,YQ==';
  const second = 'data:image/png;base64,Yg==';
  await page.waitForFunction(
    (expected) => document.body.dataset.fileArray === expected,
    JSON.stringify([existing, first, second]),
  );
  await form.getByRole('button', { name: 'Remove a.png', exact: true }).click();
  await page.waitForFunction(
    (expected) => document.body.dataset.fileArray === expected,
    JSON.stringify([existing, second]),
  );
  await form.getByRole('button', { name: 'Remove b.png', exact: true }).click();
  await page.waitForFunction(
    (expected) => document.body.dataset.fileArray === expected,
    JSON.stringify([existing]),
  );
  if (grid) {
    await page.waitForFunction(
      ({ tag, rowId, existing }) => {
        const row = Array.from(document.querySelectorAll(tag))
          .at(-1)
          ?.testGrid.getDisplayedRowAtIndex(0);
        return row?.id === rowId && row.data.files.length === 1 && row.data.files[0] === existing;
      },
      { tag, rowId, existing },
    );
  }
  assert.equal(
    await form
      .getByRole('button', { name: /^(Remove Attachment 1|Clear all attachments)$/ })
      .count(),
    0,
  );
  if (grid) await testFileGridFilters(form);
}

async function testFileGridFilters(form) {
  const counts = await form.evaluate(async ({ testGrid: api }) => {
    const countWithQuickFilter = (value) => {
      api.setGridOption('quickFilterText', value);
      return api.getDisplayedRowCount();
    };
    const countWithColumnFilter = async (filter) => {
      await api.setColumnFilterModel(
        'files',
        filter ? { filterType: 'text', type: 'contains', filter } : null,
      );
      api.onFilterChanged();
      return api.getDisplayedRowCount();
    };
    const quick = [countWithQuickFilter('existing logo.png'), countWithQuickFilter('YWJjREVG')];
    countWithQuickFilter('');
    const column = [
      await countWithColumnFilter('existing logo.png'),
      await countWithColumnFilter('YWJjREVG'),
    ];
    await countWithColumnFilter('');
    return { quick, column };
  });
  assert.deepEqual(counts, { quick: [1, 0], column: [1, 0] });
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

  await picker.click();
  assert.equal(await panel.getByRole('textbox', { name: 'Weeks', exact: true }).inputValue(), '0');
  await apply.click();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await text.inputValue(), expected.data);
  assert.equal((await changes()).length, expected.changes);

  await picker.click();
  await units.selectOption('components');
  await panel.getByRole('textbox', { name: 'Minutes', exact: true }).fill('90');
  await panel.getByRole('button', { name: 'Cancel' }).click();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await text.inputValue(), expected.data);
  assert.deepEqual(await changes(), []);

  await picker.click();
  await units.selectOption('components');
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
}

async function testLayouts(page, tag) {
  await testGroupRegions(page, tag);
  await testLayoutParts(page, tag);
}

async function testTuples(page, tag) {
  await testTupleControls(page, tag);
  await testTupleDialect(page, tag);
  await testTuplePositionLayouts(page, tag);
  await testTupleComplexDetails(page, tag);
  await testContainsRemoval(page, tag);
}

async function testArrayChoices(page, tag) {
  await testMultiChoice(page, tag);
  await testArrayChoiceClearing(page, tag);
  await testArrayChoiceContains(page, tag);
  await testChips(page, tag);
  await testArrayChoiceFeedback(page, tag);
  if (arrayChoicesOnly) console.log(`Verified ${tag} array choices and restricted removals`);
}

async function testCollectionPanels(page, tag) {
  await testArrayPanel(page, tag);
  await testCollectionItemValidation(page, tag);
  if (collectionsOnly) await testAdditionalPropertyPagination(page, tag);
  console.log(`Verified ${tag} collection panels and item validation`);
}

async function testTemporalPickers(page, tag) {
  await testTemporalDate(page, tag);
  await testTemporalClock(page, tag);
  await testTemporalDateTime(page, tag);
  await testTemporalClearing(page, tag);
}

async function testFocusedSpec(page, tag) {
  if (mixedFamily || mixedSelectorsOnly) {
    await testMixedNumericControl(page, tag);
    await testMixedSelection(page, tag);
    await testMixedTree(page, tag);
    await testMixedLayout(page, tag);
    await testMixedLayout(page, tag, 'tree');
    await testUnrestrictedArray(page, tag);
    console.log(`Verified ${tag} mixed selection and structured panels`);
    return;
  }
  if (focusedRendererSuite) {
    await focusedRendererSuite(page, tag);
    return;
  }
  if (tuplesOnly) {
    await testTuples(page, tag);
    console.log(`Verified ${tag} tuple layouts, editing, and trailing deletion`);
    return;
  }
  if (tablesOnly) {
    await testTableColumns(page, tag);
    await testTablePagination(page, tag);
    await testTableRowDetails(page, tag);
    await testCompositeDialogActions(page, tag);
    await testCompositeSummary(page, tag);
    console.log(`Verified ${tag} table columns, row details, composite cells, and dialogs`);
    return;
  }
  await testSliderContract(page, tag);
  if (spec13Only) {
    await testSignatureCapture(page, tag);
    await testMonacoJsonString(page, tag);
  }
  console.log(
    `Verified ${tag} ${spec13Only ? 'slider, signature capture, and embedded JSON' : 'slider contract'}`,
  );
}

async function withTouchPage(browser, baseUrl, tag, run) {
  const touchPage = await browser.newPage({
    viewport: { width: 420, height: 900 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  touchPage.on('pageerror', (error) => errors.push(error.message));
  try {
    await touchPage.goto(baseUrl);
    await touchPage.waitForFunction((tag) => customElements.get(tag), tag);
    await run(touchPage);
    assert.deepEqual(errors, []);
  } finally {
    await touchPage.close();
  }
}

async function testElementStartup(page, baseUrl, tag, browser) {
  if (measureCoverage) await page.coverage.startJSCoverage({ resetOnNavigation: false });
  if (!fontsOnly && !focusedSpec) await testManualElement(page, baseUrl, tag);
  await page.goto(baseUrl);
  await page.waitForFunction((tag) => customElements.get(tag), tag);
  if (focusedSpec) {
    await testFocusedSpec(page, tag);
    if (tablesOnly) {
      await withTouchPage(browser, baseUrl, tag, (touchPage) =>
        testCompositeSummaryTouch(touchPage, tag),
      );
    }
    return true;
  }
  await testWebComponentFonts(page, tag);
  if (tag === 'jsonforms-vue-vuetify') await testWebComponentFontImports(browser);
  if (fontsOnly) console.log(`Verified ${tag} fonts (${packed ? 'packed' : 'standalone'})`);
  return fontsOnly;
}

async function testElement(root, tag, browser) {
  const base = '/published';
  const server = createServer((request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    if (pathname === `${base}/` || pathname === `${base}/manual`) {
      response.setHeader('content-type', 'text/html');
      response.end(
        `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${pathname === `${base}/` ? `<script type="module" src="./${tag}.js"></script>` : ''}`,
      );
      return;
    }
    const file = resolve(root, '.' + pathname.slice(base.length));
    if (pathname.startsWith(`${base}/`) && file.startsWith(root + sep)) {
      try {
        response.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream');
        response.end(readFileSync(file));
        return;
      } catch {
        // Missing assets should report a real HTTP error to the browser.
      }
    }
    response.writeHead(404).end();
  });
  await new Promise((resolve, reject) =>
    server.listen(0, '127.0.0.1', resolve).once('error', reject),
  );

  const page = await browser.newPage({ timezoneId: 'UTC' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const baseUrl = `http://127.0.0.1:${server.address().port}${base}/`;
  try {
    const completed = await testElementStartup(page, baseUrl, tag, browser);
    if (completed) {
      assert.deepEqual(errors, []);
      return;
    }
    if (tag === 'jsonforms-vue-vuetify') await testVuetifyPaletteLifecycle(page, tag);
    await page.evaluate((tag) => {
      const form = document.createElement(tag);
      form.schema = { type: 'object', properties: { title: { type: 'string' } } };
      form.uischema = { type: 'Control', scope: '#/properties/title' };
      form.data = { title: 'Before' };
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        document.body.dataset.title = change.data.title;
      });
      document.body.append(form);
    }, tag);
    const input = page.locator(tag).getByRole('textbox');
    await input.waitFor();
    assert.equal(await input.inputValue(), 'Before');
    await input.fill('After');
    await input.press('Tab');
    await page.waitForFunction(() => document.body.dataset.title === 'After');
    await testNumericControl(page, tag);
    await testSliderContract(page, tag);
    await testSignatureCapture(page, tag);
    await testMixedNumericControl(page, tag);
    await testMixedSelection(page, tag);
    await testChoiceIdentity(page, tag);
    await testChoiceSearch(page, tag);
    await testChoiceClearing(page, tag);
    await testChoiceGroups(page, tag);
    await testChoiceCards(page, tag);
    await testPresentation(page, tag);
    await testLabelInterpolation(page, tag);
    await testAdapterOperationPolicy(page, tag);
    await testTemplateComposition(page, tag);
    await testConditionalTemplate(page, tag);
    await testConditionalFields(page, tag);
    await testCategorizationAccordion(page, tag);
    await testCategorizationStepper(page, tag);
    await testCategorizationStepper(page, tag, true);
    await testMissingCategoryInitial(page, tag);
    await testSchemaInference(page, tag);
    await testUnrestrictedArray(page, tag);
    await testRuleIsolation(page, tag);
    await testValidatorTransforms(page, tag);
    await testComputedDefaults(page, tag);
    await testLayouts(page, tag);
    await testTableSummaries(page, tag);
    await testTablePagination(page, tag);
    await testTableColumns(page, tag);
    await testTableRowDetails(page, tag);
    await testCompositeDialogActions(page, tag);
    await testCompositeSummary(page, tag);
    await testContainerValidation(page, tag);
    await testValidatorLocalization(page, tag);
    await testCollectionItemValidation(page, tag);
    await testArrayPanel(page, tag);
    await testArrayChoices(page, tag);
    await testAdditionalProperties(page, tag);
    await testAdditionalPropertyPagination(page, tag);
    await testTuples(page, tag);
    await testPropertyPatterns(page, tag);
    await testPropertyPatterns(page, tag, true);
    await testDeclaredPropertyPatterns(page, tag);
    await testMixedTree(page, tag);
    await testMixedTreePropertyNames(page, tag);
    await testMixedLayout(page, tag);
    await testMixedLayout(page, tag, 'tree');
    await testPendingAction(page, tag);
    await testReadonlyValidity(page, tag);
    await testOneOfDropdown(page, tag);
    await testScalarComposition(page, tag);
    await testBranchFeedback(page, tag);
    await testRecursiveTree(page, tag);
    await testRecursiveObject(page, tag);
    await testSchemaResources(page, tag);
    await testTextTable(page, tag);
    await testTableTextClear(page, tag);
    if (tag.endsWith('vuetify')) await testTableTextClear(page, tag, true);
    await testMaskedStrings(page, tag);
    await testTextClearing(page, tag);
    await testPasswordControls(page, tag);
    await testInputAdornments(page, tag);
    await testPickerAdornments(page, tag);
    await testCronControl(page, tag);
    await testPrimitivePresence(page, tag);
    await testDurationControl(page, tag);
    await testDurationCell(page, tag);
    if (tag.endsWith('vuetify')) await testDurationCell(page, tag, true);
    await testTemporalPickers(page, tag);
    await testTextLifecycleClearing(page, tag);
    await testFileSelection(page, tag);
    await testFileArrayCell(page, tag);
    if (tag.endsWith('vuetify')) await testFileArrayCell(page, tag, true);

    const workerResponse = page.waitForResponse((response) =>
      /\/json\.worker-[^/]+\.js$/.test(new URL(response.url()).pathname),
    );
    await page.evaluate((tag) => {
      const form = document.createElement(tag);
      form.schema = { type: 'object', properties: { code: { type: 'string' } } };
      form.uischema = {
        type: 'Control',
        scope: '#/properties/code',
        options: { format: 'code', language: 'json' },
      };
      form.data = { code: '{"enabled": true}' };
      document.body.append(form);
    }, tag);
    const [worker] = await Promise.all([
      workerResponse,
      page.locator(tag).last().locator('.monaco-editor').waitFor(),
    ]);
    assert.ok(worker.ok(), `Monaco JSON worker returned HTTP ${worker.status()}`);
    await testMixedJson(page, tag);
    await testMonacoThemes(page, tag);
    await testMonacoLanguages(page, tag);
    await testMonacoSizing(page, tag);
    await testMonacoDiagnostics(page, tag);
    await testMonacoJsonString(page, tag);
    await testDataProvider(page, tag);
    await testColorProfile(page, tag);
    await testMonacoFullscreen(page, tag);
    await testMonacoWorkerAssets(page, baseUrl);
    if (measureCoverage) {
      const hits = await collectBrowserLineHits(page, root, baseUrl);
      assert.ok(
        [...hits].some(
          ([file, lines]) => file.startsWith(`packages/${tag}-webcomponent/src/`) && lines.size,
        ),
        `No web component source coverage from ${tag}`,
      );
      mergeLineHits(browserHits, hits);
    }
    await withTouchPage(browser, baseUrl, tag, async (touchPage) => {
      await testCompositeSummaryTouch(touchPage, tag);
      await testChoiceClearingTouch(touchPage, tag);
      await testChoiceCardsTouch(touchPage, tag);
    });
    const unavailablePage = await browser.newPage();
    unavailablePage.on('pageerror', (error) => errors.push(error.message));
    try {
      if (tag === 'jsonforms-vue-vuetify') {
        await testVuetifyMonacoUnavailable(unavailablePage, tag, baseUrl);
      } else {
        await unavailablePage.goto(baseUrl);
        await unavailablePage.waitForFunction((tag) => customElements.get(tag), tag);
        await testVueTemplateEngineUnavailable(unavailablePage, tag);
      }
    } finally {
      await unavailablePage.close();
    }
    assert.deepEqual(errors, []);
    console.log(`Verified ${tag} (${packed ? 'packed' : 'standalone'})`);
  } finally {
    await page.close();
    server.close();
  }
}

async function testWebComponents(browser) {
  for (const { directory, manifest } of publicPackages()) {
    if (!manifest.name.endsWith('-webcomponent')) continue;
    const tag = manifest.name
      .split('/')
      .at(-1)
      .replace(/-webcomponent$/, '');
    if (mixedFamily && tag !== `jsonforms-vue-${mixedFamily}`) continue;
    if (!packed) {
      await testElement(join(directory, 'dist'), tag, browser);
      continue;
    }
    const unpacked = mkdtempSync(join(tmpdir(), 'jsonforms-vue-component-'));
    try {
      const archive = join(
        artifactDirectory,
        `${manifest.name.replace('@', '').replace('/', '-')}-${manifest.version}.tgz`,
      );
      execFileSync('tar', ['-xzf', archive, '-C', unpacked]);
      await testElement(join(unpacked, 'package', 'dist'), tag, browser);
    } finally {
      rmSync(unpacked, { recursive: true, force: true });
    }
  }
}

const browser = await chromium.launch();
try {
  if (focusedDemoShell) {
    const [, testShell, family] = focusedDemoShell;
    await testDemoHosts(browser, undefined, testShell, [family]);
  } else if (shadcnWorkspaceOnly) {
    await testDemoHosts(browser, undefined, testShadcnWorkspace, ['shadcn']);
  } else if (demoWorkspaceOnly) {
    await testDemoHosts(browser, undefined, testDemoWorkspace, ['antdv', 'shadcn']);
  } else if (demosOnly && (mixedFamily || mixedSelectorsOnly)) {
    await testDemoHosts(browser, undefined, testMixedDemo, mixedFamily ? [mixedFamily] : undefined);
  } else if (demosOnly || measureCoverage || navigationOnly) {
    const focusedDemo = [
      [navigationOnly, testDemoNavigation],
      [spec13Only, testDemoSpec13],
      [recursiveTreeOnly, testRecursiveTreeExample],
      [passwordOnly, testPasswordExample],
    ].find(([enabled]) => enabled)?.[1];
    await testDemoHosts(browser, measureCoverage ? browserHits : undefined, focusedDemo);
  }
  if (
    !demosOnly &&
    !navigationOnly &&
    !demoWorkspaceOnly &&
    !shadcnWorkspaceOnly &&
    !focusedDemoShell
  )
    await testWebComponents(browser);
} finally {
  await browser.close();
}
if (measureCoverage) await reportBrowserCoverage(browserHits);

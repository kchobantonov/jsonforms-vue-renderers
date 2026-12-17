import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { testAntdvShell } from './test/antdv-shell.mjs';
import { testSpecButtonActionsDemo } from './test/button-actions-demo.mjs';
import {
  testRegistryEditor,
  testSchemaEditorDrafts,
  testWorkspaceSchema,
} from './test/form-document.mjs';
import {
  testAdditionalProperties,
  testAdditionalPropertyNameValidation,
  testAdditionalPropertyTypeRename,
  testAdditionalPropertyPagination,
  testDeclaredPropertyPatterns,
  testRejectedAdditionalProperties,
  testPropertyPatterns,
  testUnicodePropertyPatterns,
} from './test/additional-properties.mjs';
import {
  collectBrowserLineHits,
  mergeLineHits,
  reportBrowserCoverage,
} from './test/browser-coverage.mjs';
import {
  testDemoHosts,
  testButtonExample,
  testTableDetailExample,
  testMaskedTableExample,
  testTableSummaryExample,
  testListLabelExample,
  testDemoNavigation,
  testExampleSources,
  testDemoBrowserLocale,
  testDemoMonaco,
  testDemoEditorPalette,
  testDemoAdditionalErrors,
  testDemoHostSwitch,
  testDemoSpec13,
  testRecursiveTreeExample,
  testEditorDetailsExample,
  testSchemaResourcesExample,
  testDemoWorkspace,
  testWorkspacePanels,
  testShadcnWorkspace,
  testMixedDemo,
  testOneOfExample,
  testJobTheme,
  testPublishedJobActions,
  testPublishedFontExample,
  testTemplateLanguagesExample,
  testAdditionalPropertiesExample,
  testInferenceExample,
  testWorkspaceFormDocument,
  testTemporalClearingExample,
  testPrimitiveExamples,
  testArrayChoiceClearingExample,
  testChoiceClearingExample,
  testChoiceCardsClearingExample,
  testGroupDefaultsExample,
  testSuggestionClearingExample,
  testBranchFeedbackExample,
  testCategorizationExample,
  testConditionalFieldsExample,
  testColorExample,
  testSliderExample,
  testSplitLayoutExample,
  testFileExample,
  testCronExample,
} from './test/demo-host.mjs';
import {
  testLiteralDateBounds,
  testTemporalDate,
  testTemporalFormatApplicability,
  testTemporalSaveFormats,
  testVuetifyStagedDateCell,
  testVuetifyDateModeChange,
} from './test/temporal-date.mjs';
import { testReadonlyTemporal, testTemporalClearing } from './test/temporal-clearing.mjs';
import { testTemporalMask } from './test/temporal-mask.mjs';
import {
  testReferencedSuggestions,
  testSuggestionCells,
  testTextLifecycleClearing,
} from './test/text-lifecycle-clearing.mjs';
import { testArrayChoiceFeedback } from './test/array-choice-feedback.mjs';
import { testArrayChoiceClearing, testArrayChoiceContains } from './test/array-choice-clearing.mjs';
import { testArrayDetailDemos } from './test/array-detail-demos.mjs';
import { testTransformedConst, testValidatorProfileDemo } from './test/validator-profile-demo.mjs';
import { testDestructiveConfirmationDemo } from './test/destructive-confirmation-demo.mjs';
import { testObjectControlDemo } from './test/object-control-demo.mjs';
import { testTreeMaxDepthDemo } from './test/tree-max-depth-demo.mjs';
import { testJsonEditorDemo } from './test/json-editor-demo.mjs';
import { testDraft07MetaschemaDemo } from './test/draft-07-metaschema-demo.mjs';
import { testSpecSplitLayoutDemo } from './test/spec-split-layout-demo.mjs';
import { testChips } from './test/chips.mjs';
import { testMultiChoice } from './test/multi-choice.mjs';
import {
  testLabelInterpolation,
  testPresentation,
  testPresentationDemo,
} from './test/presentation.mjs';
import { testAdapterOperationPolicy } from './test/adapter-operation-policy.mjs';
import {
  mountTemplateForm,
  testTemplateComposition,
  testRactiveEngineUnavailable,
  testVueTemplateEngineUnavailable,
} from './test/template-composition.mjs';
import { testConditionalTemplate } from './test/conditional-template.mjs';
import { testConditionalFields, testRequiredMarkers } from './test/conditional-fields.mjs';
import { testCategorization } from './test/categorization.mjs';
import { testSchemaInference } from './test/schema-inference.mjs';
import { testUnrestrictedArray } from './test/unrestricted-array.mjs';
import { testMetaschemaArrays } from './test/metaschema-arrays.mjs';
import { testRuleIsolation } from './test/rule-isolation.mjs';
import { testValidatorTransforms } from './test/validator-transforms.mjs';
import { testComputedDefaults } from './test/computed-defaults.mjs';
import { testGroupCollectionIndicators, testGroupRegions } from './test/group-regions.mjs';
import {
  testArrayPanel,
  testCollectionRemoval,
  testCollectionReorderPermissions,
  testCollectionToolbars,
} from './test/array-panel.mjs';
import { testCollectionItemValidation } from './test/collection-item-validation.mjs';
import { testCollectionErrorSummary } from './test/collection-error-summary.mjs';
import {
  testContainerValidation,
  testObjectValidation,
  testObjectBoundaries,
  testValidatorLocalization,
} from './test/container-validation.mjs';
import {
  testEqualGridRows,
  testGridDetailToggle,
  testTableRowDetails,
} from './test/table-row-details.mjs';
import { testCompositeSummary, testCompositeSummaryTouch } from './test/composite-summary.mjs';
import { testCompositeDialogActions } from './test/composite-dialog-actions.mjs';
import { testComposedTableCells } from './test/composed-table-cells.mjs';
import { testArrayInitialization } from './test/array-initialization.mjs';
import { testCompositeEmptyDialect } from './test/composite-empty.mjs';
import {
  testGridColumnVariants,
  testTableColumns,
  testTableColumnLabels,
} from './test/table-columns.mjs';
import {
  testDemoGrid,
  testDemoGridTheme,
  testGridAutoPageSize,
  testGridMutationPermissions,
  testGridErrorAfterEdit,
  testGridPagination,
  testGridTheme,
  testOrdinaryPagination,
  testTableErrorAfterEdit,
  testTablePagination,
} from './test/table-pagination.mjs';
import { testTableSummaries } from './test/table-summaries.mjs';
import { testLayoutParts } from './test/layout-parts.mjs';
import {
  testChoiceCards,
  testChoiceCardsTouch,
  testSoleChoiceCardBranch,
  testEnclosingChoiceDiscriminator,
} from './test/choice-cards.mjs';
import {
  testChoiceCellLabels,
  testChoiceClearing,
  testChoiceClearingTouch,
  testClearWithReplacedRadioOptions,
  testNativeDropdownPermissions,
  testRadioFeedback,
  testNativeRadioPermissions,
} from './test/choice-clearing.mjs';
import { testChoiceGroups, testChoiceRequired } from './test/choice-groups.mjs';
import { testChoiceIdentity, testChoiceSearch } from './test/choice-identity.mjs';
import { testMixedSelection } from './test/mixed-selection.mjs';
import { selectOneOf } from './test/oneof-select.mjs';
import { testMixedJson } from './test/mixed-json.mjs';
import { testMonacoWorkerAssets } from './test/monaco-workers.mjs';
import {
  testDemoMonacoExternalSelection,
  testMonacoConvertedDraft,
  testMonacoExternalSelection,
  testMonacoInitialFocus,
  testMonacoPermissions,
} from './test/monaco-focus.mjs';
import {
  testMonacoDiagnostics,
  testMonacoInlineArrayDiagnostics,
  testMonacoJsonString,
  testMonacoRowDraftDiagnostics,
} from './test/monaco-diagnostics.mjs';
import { testSliderContract } from './test/slider.mjs';
import { testDataProvider } from './test/data-provider.mjs';
import { testColorProfile } from './test/color-profile.mjs';
import {
  testMonacoFullscreen,
  testMonacoLanguages,
  testMonacoSizing,
  testMonacoThemes,
  testVuetifyPaletteLifecycle,
  testVuetifyMonacoGlobalPalette,
  testVuetifyMonacoUnavailable,
} from './test/monaco-themes.mjs';
import {
  testMixedLayout,
  testMixedTree,
  testMixedTreeDeleteContext,
  testMixedTreeDraftNavigation,
  testMixedTreePropertyNames,
  testMixedTreeImportedName,
} from './test/mixed-tree.mjs';
import { testMixedTreeRenameComposition } from './test/mixed-tree-rename.mjs';
import {
  testMixedTreeArrayPositions,
  testMixedTreeFixedTypes,
} from './test/mixed-tree-fixed-types.mjs';
import { testTreeContainsRemoval } from './test/tree-contains.mjs';
import { testRecursiveTuple } from './test/recursive-tuple.mjs';
import { testRecursiveRenameComposition } from './test/recursive-rename.mjs';
import { testScalarCompositionCells } from './test/scalar-cells.mjs';
import { testRowSlots } from './test/row-slot.mjs';
import {
  testCalendarPeriodLocale,
  testDaylightSavingGap,
  testPickerExplicitOffsets,
  testPickerLiteralOffsets,
  testDemoPickerLiteralOffsets,
  testMovingDateTimeBounds,
  testTimeOffsetBounds,
  testTemporalClock,
  testShadcnClockHostUpdates,
  testTemporalDateTime,
  testTemporalPickerPeriod,
  testVuetifyClockDrafts,
  testVuetifyDateTimeModeChange,
  testVuetifyTimeModeChange,
} from './test/temporal-clock.mjs';
import { testPendingAction, testTableTextClear, testTextTable } from './test/text.mjs';
import {
  testNativeTextPermissions,
  testReadonlyValidity,
  testVuetifyTextReplacement,
} from './test/readonly-validity.mjs';
import { testDemoPreTouchErrors, testPreTouchErrors } from './test/pre-touch-errors.mjs';
import { testOneOfDropdown } from './test/oneof-dropdown.mjs';
import { testSchemaResources } from './test/schema-resources.mjs';
import { testRecursiveObject } from './test/recursive-object.mjs';
import { testEnclosingTreeConstraints, testRecursiveTree } from './test/recursive-tree.mjs';
import { testRecursiveLiteralMembers } from './test/recursive-literal.mjs';
import { testUnevaluatedFeedback } from './test/unevaluated-feedback.mjs';
import { testRecursiveDetailModes } from './test/recursive-detail-modes.mjs';
import { testBranchFeedback, testRequiredDiscriminator } from './test/branch-feedback.mjs';
import { testFileGridOperations } from './test/file-grid.mjs';
import { testFileTupleApplicability, testReferencedFileArray } from './test/file-array.mjs';
import { testScalarComposition } from './test/scalar-composition.mjs';
import { testMaskPresentationUpdates, testMaskedStrings, testTextClearing } from './test/masks.mjs';
import { testPasswordControls, testPasswordExample } from './test/password.mjs';
import { testInputAdornments } from './test/input-adornments.mjs';
import { testDuration, testDurationExample } from './test/duration.mjs';
import { testPickerAdornments } from './test/picker-adornments.mjs';
import { testCronControl } from './test/cron.mjs';
import { testPrimitivePresence } from './test/primitive-presence.mjs';
import { publicPackages } from './release-policy.mjs';
import { testSignatureCapture } from './test/signature-capture.mjs';
import { testManualElement } from './test/manual-element.mjs';
import { testWebComponentFontImports, testWebComponentFonts } from './test/web-component-fonts.mjs';
import {
  testWebComponentDelegatedEvents,
  testWebComponentPresentation,
} from './test/web-component-presentation.mjs';

import {
  testContainsRemoval,
  testTupleControls,
  testTupleDialect,
  testTupleTailValidation,
  testTupleExample,
  testTuplePositionLayouts,
  testTupleComplexDetails,
} from './test/tuples.mjs';

import { testVuetifyShell, testVuetifyWorkspaceSplit } from './test/vuetify-shell.mjs';

const packed = process.argv.includes('--packed');
const demosOnly = process.argv.includes('--demos');
const spec13Only = process.argv.includes('--spec-1.3-only');
const monacoOnly = process.argv.includes('--monaco-only');
const sliderOnly = process.argv.includes('--slider-only');
const presentationOnly = process.argv.includes('--presentation-only');
const tablesOnly = process.argv.includes('--tables-only');
const tuplesOnly = process.argv.includes('--tuples-only');
const arrayChoicesOnly = process.argv.includes('--array-choices-only');
const radioOnly = process.argv.includes('--radio-only');
const choiceCardsOnly = process.argv.includes('--choice-cards-only');
const suggestionsOnly = process.argv.includes('--suggestions-only');
const tableSummariesOnly = process.argv.includes('--table-summaries-only');
const layoutsOnly = process.argv.includes('--layouts-only');
const containerIndicatorsOnly = process.argv.includes('--container-indicators-only');
const oneOfOnly = process.argv.includes('--oneof-only');
const branchFeedbackOnly = process.argv.includes('--branch-feedback-only');
const categorizationOnly = process.argv.includes('--categorization-only');
const temporalOnly = process.argv.includes('--temporal-only');
const templatesOnly = process.argv.includes('--templates-only');
const colorOnly = process.argv.includes('--color-only');
const fileOnly = process.argv.includes('--file-only');
const cronOnly = process.argv.includes('--cron-only');
const durationOnly = process.argv.includes('--duration-only');
const scalarCompositionOnly = process.argv.includes('--scalar-composition-only');
const readonlyOnly = process.argv.includes('--readonly-only');
const primitivesOnly = process.argv.includes('--primitives-only');
const recursiveTreeOnly = process.argv.includes('--recursive-tree-only');
const schemaResourcesOnly = process.argv.includes('--schema-resources-only');
const defaultsOnly = process.argv.includes('--defaults-only');
const validatorProfileOnly = process.argv.includes('--validator-profile-only');
const ruleIsolationOnly = process.argv.includes('--rule-isolation-only');
const inferenceOnly = process.argv.includes('--inference-only');
const passwordOnly = process.argv.includes('--password-only');
const inputAdornmentsOnly = process.argv.includes('--input-adornments-only');
const collectionsOnly = process.argv.includes('--collections-only');
const conditionalFieldsOnly = process.argv.includes('--conditional-fields-only');
const rendererFamilies = ['antdv', 'shadcn', 'vuetify'];
const mixedFamily = rendererFamilies.find((family) =>
  process.argv.includes(`--${family}-mixed-only`),
);
const familyArgument = process.argv.find((argument) => argument.startsWith('--family='));
const elementFamily = familyArgument?.slice('--family='.length) ?? mixedFamily;
const mixedSelectorsOnly = process.argv.includes('--mixed-selectors-only');
const mixedRenameOnly = process.argv.includes('--mixed-rename-only');
const treeContainsOnly = process.argv.includes('--tree-contains-only');
const containsOnly = process.argv.includes('--contains-only');
const compositeEmptyOnly = process.argv.includes('--composite-empty-only');
const recursiveTupleOnly = process.argv.includes('--recursive-tuple-only');
const recursiveRenameOnly = process.argv.includes('--recursive-rename-only');
const scalarCellsOnly = process.argv.includes('--scalar-cells-only');
const rowSlotsOnly = process.argv.includes('--row-slots-only');
const focusedRendererSuite = [
  [presentationOnly, testPresentation],
  [process.argv.includes('--monaco-json-string-only'), testMonacoJsonString],
  [process.argv.includes('--monaco-row-draft-only'), testMonacoRowDraftDiagnostics],
  [process.argv.includes('--monaco-inline-array-only'), testMonacoInlineArrayDiagnostics],
  [process.argv.includes('--host-presentation-only'), testWebComponentPresentation],
  [process.argv.includes('--host-delegated-events-only'), testWebComponentDelegatedEvents],
  [process.argv.includes('--pending-actions-only'), testPendingAction],
  [process.argv.includes('--grid-error-navigation-only'), testGridErrorAfterEdit],
  [process.argv.includes('--table-error-navigation-only'), testTableErrorAfterEdit],
  [process.argv.includes('--table-pagination-only'), testOrdinaryPagination],
  [process.argv.includes('--table-row-details-only'), testTableRowDetails],
  [process.argv.includes('--grid-detail-toggle-only'), testGridDetailToggle],
  [process.argv.includes('--grid-columns-only'), testGridColumnVariants],
  [process.argv.includes('--table-column-labels-only'), testTableColumnLabels],
  [process.argv.includes('--required-markers-only'), testRequiredMarkers],
  [process.argv.includes('--grid-pagination-only'), testGridPagination],
  [process.argv.includes('--grid-theme-only'), testGridTheme],
  [process.argv.includes('--grid-auto-page-size-only'), testGridAutoPageSize],
  [process.argv.includes('--grid-reordering-only'), testGridMutationPermissions],
  [process.argv.includes('--equal-grid-rows-only'), testEqualGridRows],
  [process.argv.includes('--adapter-operations-only'), testAdapterOperationPolicy],
  [process.argv.includes('--choices-only'), testChoices],
  [process.argv.includes('--choice-cell-labels-only'), testChoiceCellLabels],
  [process.argv.includes('--choice-required-only'), testChoiceRequired],
  [process.argv.includes('--radio-permissions-only'), testNativeRadioPermissions],
  [process.argv.includes('--radio-feedback-only'), testRadioFeedback],
  [process.argv.includes('--radio-clear-focus-only'), testClearWithReplacedRadioOptions],
  [process.argv.includes('--dropdown-permissions-only'), testNativeDropdownPermissions],
  [process.argv.includes('--mixed-type-only'), testMixedSelection],
  [process.argv.includes('--mixed-json-only'), testMixedJson],
  [process.argv.includes('--metaschema-arrays-only'), testMetaschemaArrays],
  [process.argv.includes('--mixed-tree-delete-context-only'), testMixedTreeDeleteContext],
  [process.argv.includes('--mixed-tree-navigation-only'), testMixedTreeDraftNavigation],
  [process.argv.includes('--mixed-tree-fixed-types-only'), testMixedTreeFixedTypes],
  [process.argv.includes('--mixed-tree-array-positions-only'), testMixedTreeArrayPositions],
  [process.argv.includes('--mixed-tree-property-names-only'), testMixedTreeNameFeedback],
  [choiceCardsOnly, testChoiceCards],
  [process.argv.includes('--sole-choice-card-branch-only'), testSoleChoiceCardBranch],
  [process.argv.includes('--enclosing-discriminator-only'), testEnclosingChoiceDiscriminator],
  [suggestionsOnly, testReferencedSuggestions],
  [tableSummariesOnly, testTableSummaries],
  [process.argv.includes('--text-cells-only'), testTextCells],
  [process.argv.includes('--numeric-only'), testNumericControl],
  [process.argv.includes('--array-initialization-only'), testArrayInitialization],
  [process.argv.includes('--data-provider-only'), testDataProvider],
  [process.argv.includes('--composite-dialogs-only'), testCompositeDialogActions],
  [process.argv.includes('--composed-table-cells-only'), testComposedTableCells],
  [rowSlotsOnly, testRowSlots],
  [scalarCellsOnly, testScalarCompositionCells],
  [recursiveRenameOnly, testRecursiveRenameComposition],
  [recursiveTupleOnly, testRecursiveTuple],
  [process.argv.includes('--tuple-tail-validation-only'), testTupleTailValidation],
  [compositeEmptyOnly, testCompositeEmptyDialect],
  [treeContainsOnly, testTreeContainsRemoval],
  [containsOnly, testContains],
  [mixedRenameOnly, testPropertyRenaming],
  [process.argv.includes('--additional-properties-only'), testAdditionalPropertiesSpec],
  [process.argv.includes('--rejected-properties-only'), testRejectedAdditionalProperties],
  [process.argv.includes('--property-names-only'), testAdditionalPropertyNameValidation],
  [process.argv.includes('--unicode-property-patterns-only'), testUnicodePropertyPatterns],
  [arrayChoicesOnly, testArrayChoices],
  [radioOnly, testChoiceGroups],
  [collectionsOnly, testCollectionPanels],
  [process.argv.includes('--collection-toolbars-only'), testCollectionToolbars],
  [
    process.argv.includes('--collection-reorder-permissions-only'),
    testCollectionReorderPermissions,
  ],
  [process.argv.includes('--collection-removal-only'), testCollectionRemoval],
  [process.argv.includes('--collection-summary-only'), testCollectionErrorSummary],
  [conditionalFieldsOnly, testConditionalFields],
  [layoutsOnly, testLayouts],
  [containerIndicatorsOnly, testSectionIndicators],
  [process.argv.includes('--object-validation-only'), testObjectValidation],
  [process.argv.includes('--unevaluated-feedback-only'), testUnevaluatedFeedback],
  [process.argv.includes('--object-boundaries-only'), testObjectBoundaries],
  [process.argv.includes('--validator-localization-only'), testValidatorLocalization],
  [oneOfOnly, testOneOfDropdown],
  [branchFeedbackOnly, testBranchFeedback],
  [process.argv.includes('--required-discriminator-only'), testRequiredDiscriminator],
  [categorizationOnly, testCategorization],
  [process.argv.includes('--clock-drafts-only'), testVuetifyClockDrafts],
  [process.argv.includes('--shadcn-clock-host-updates-only'), testShadcnClockHostUpdates],
  [process.argv.includes('--time-mode-change-only'), testVuetifyTimeModeChange],
  [process.argv.includes('--date-mode-change-only'), testVuetifyDateModeChange],
  [process.argv.includes('--date-time-mode-change-only'), testVuetifyDateTimeModeChange],
  [process.argv.includes('--moving-date-time-bounds-only'), testMovingDateTimeBounds],
  [process.argv.includes('--time-offset-bounds-only'), testTimeOffsetBounds],
  [process.argv.includes('--daylight-saving-gap-only'), testDaylightSavingGap],
  [process.argv.includes('--picker-explicit-offsets-only'), testPickerExplicitOffsets],
  [process.argv.includes('--picker-literal-offsets-only'), testPickerLiteralOffsets],
  [process.argv.includes('--calendar-period-locale-only'), testCalendarPeriodLocale],
  [templatesOnly, testTemplates],
  [process.argv.includes('--markup-label-only'), testLabelInterpolation],
  [temporalOnly, testTemporalPickers],
  [process.argv.includes('--temporal-mask-only'), testTemporalMask],
  [process.argv.includes('--temporal-readonly-only'), testReadonlyTemporal],
  [process.argv.includes('--temporal-format-applicability-only'), testTemporalFormatApplicability],
  [process.argv.includes('--temporal-save-formats-only'), testTemporalSaveFormats],
  [process.argv.includes('--literal-date-bounds-only'), testLiteralDateBounds],
  [process.argv.includes('--staged-date-cell-only'), testVuetifyStagedDateCell],
  [colorOnly, testColorProfile],
  [fileOnly, testFiles],
  [process.argv.includes('--file-array-cell-only'), testFileArrayCells],
  [process.argv.includes('--file-tuple-applicability-only'), testFileTupleApplicability],
  [process.argv.includes('--file-grid-only'), testFileGridOperations],
  [cronOnly, testCronControl],
  [durationOnly, testDuration],
  [scalarCompositionOnly, testScalarComposition],
  [readonlyOnly, testReadonlyValidity],
  [process.argv.includes('--text-permissions-only'), testNativeTextPermissions],
  [process.argv.includes('--pre-touch-errors-only'), testPreTouchErrors],
  [process.argv.includes('--vuetify-text-replacement-only'), testVuetifyTextReplacement],
  [process.argv.includes('--mask-presentation-only'), testMaskPresentationUpdates],
  [process.argv.includes('--masks-only'), testMaskedStrings],
  [primitivesOnly, testPrimitivePresence],
  [recursiveTreeOnly, testRecursiveTree],
  [process.argv.includes('--enclosing-tree-constraints-only'), testEnclosingTreeConstraints],
  [process.argv.includes('--recursive-literal-only'), testRecursiveLiteralMembers],
  [process.argv.includes('--recursive-object-only'), testRecursiveObject],
  [process.argv.includes('--recursive-detail-modes-only'), testRecursiveDetailModes],
  [schemaResourcesOnly, testSchemaResources],
  [defaultsOnly, testComputedDefaults],
  [validatorProfileOnly, testTransformedConst],
  [ruleIsolationOnly, testRuleIsolation],
  [inferenceOnly, testSchemaInference],
  [passwordOnly, testPasswordControls],
  [inputAdornmentsOnly, testControlAdornments],
].find(([enabled]) => enabled)?.[1];
const focusedWebComponentSuite = [
  [monacoOnly, testMonacoSpec],
  [process.argv.includes('--vuetify-monaco-load-failure-only'), testVuetifyMonacoUnavailable],
  [process.argv.includes('--monaco-external-selection-only'), testMonacoExternalSelection],
  [process.argv.includes('--monaco-fullscreen-only'), testMonacoFullscreen],
  [mixedFamily || mixedSelectorsOnly, testMixedSpec],
  [focusedRendererSuite, focusedRendererSuite],
  [tuplesOnly, testTupleSpec],
  [tablesOnly, testTableSpec],
  [sliderOnly || spec13Only, testSliderSpec],
].find(([enabled]) => enabled)?.[1];
const fontsOnly = process.argv.includes('--fonts-only');
const measureCoverage = process.argv.includes('--coverage');
assert.ok(!(packed && measureCoverage), 'Collect browser coverage from workspace builds');
if (familyArgument) {
  assert.ok(rendererFamilies.includes(elementFamily), 'Choose --family=antdv, shadcn, or vuetify');
  assert.ok(!(demosOnly || measureCoverage), '--family selects standalone or packed elements');
  assert.ok(!mixedFamily || mixedFamily === elementFamily, 'Conflicting renderer families');
}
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

async function testChoices(page, tag) {
  await testChoiceIdentity(page, tag);
  await testChoiceSearch(page, tag);
  await testChoiceClearing(page, tag);
  await testReferencedSuggestions(page, tag);
}

async function testTextCells(page, tag) {
  await testTextTable(page, tag);
  await testSuggestionCells(page, tag);
  await testTableTextClear(page, tag);
  await testTableTextClear(page, tag, true);
}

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
  await numeric.evaluate((form) => {
    form.locale = 'en';
    form.data = { quantity: 3 };
    form.config = { separateReadonlyFromDisabled: true };
    const native = { disabled: false, readonly: false };
    form.uischema = {
      ...form.uischema,
      options: {
        antdv: { InputNumber: native },
        shadcn: { NumberInput: native },
        vuetify: { 'v-text-field': native },
      },
    };
    form.readonly = true;
  });
  await input.and(numeric.locator('input[readonly]:enabled')).waitFor({ timeout: 5000 });
  await input.press('ArrowUp');
  assert.equal(await clear.count(), 0);
  assert.equal(await input.inputValue(), '3');

  await numeric.evaluate((form) => {
    form.readonly = false;
    const native = { disabled: true };
    form.uischema = {
      ...form.uischema,
      options: {
        antdv: { InputNumber: native },
        shadcn: { NumberInput: native },
        vuetify: { 'v-text-field': native },
      },
    };
  });
  await input.and(numeric.locator('input:disabled')).waitFor({ timeout: 5000 });
  assert.equal(await clear.count(), 0);
  assert.equal(await input.inputValue(), '3');
  assert.equal(await page.locator('body').getAttribute('data-quantity'), '{"quantity":3}');

  await numeric.evaluate((form) => {
    const native = { readonly: true };
    form.uischema = {
      ...form.uischema,
      options: {
        antdv: { InputNumber: native },
        shadcn: { NumberInput: native },
        vuetify: { 'v-text-field': native },
      },
    };
  });
  await input.and(numeric.locator('input[readonly]:enabled')).waitFor({ timeout: 5000 });
  await input.press('ArrowDown');
  assert.equal(await clear.count(), 0);
  assert.equal(await page.locator('body').getAttribute('data-quantity'), '{"quantity":3}');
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
      form.config = { restrict: false, focus: true };
      form.locale = 'en';
      form.translations = {
        en: { 'file.reading': 'Preparing attachment' },
        bg: {
          'file.reading': 'Подготовка на прикачения файл',
          'file.cancel': 'Отказ на прикачването',
          'error.formatMaximum': 'Най-много {limit} байта',
        },
      };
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
            options: {
              format: 'file',
              formatMaximum: 3,
              shadcn: { input: { disabled: false } },
              vuetify: { 'v-file-input': { disabled: false } },
            },
          },
          { type: 'Button', action: 'readFile', label: 'Read file', options: { focus: false } },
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
      const HeldReader = class extends OriginalReader {
        readAsDataURL(file) {
          window.releaseFileRead = () =>
            new Promise((resolve) => {
              window.FileReader = OriginalReader;
              this.addEventListener('loadend', resolve, { once: true });
              super.readAsDataURL(file);
            });
        }
      };
      window.holdFileRead = () => {
        delete window.releaseFileRead;
        window.FileReader = HeldReader;
      };
      window.holdFileRead();
    },
    { tag, schema: input.schema, expected },
  );

  const form = page.locator(tag).last();
  const chooser = form.locator('input[type="file"]');
  const antdv = tag.endsWith('antdv');
  const focusTarget = antdv ? form.getByRole('button', { name: /^Choose file/ }) : chooser;
  await focusTarget.and(page.locator(':focus')).waitFor({ timeout: 5000 });
  if (antdv) {
    assert.equal(await focusTarget.getAttribute('aria-label'), 'Choose file for Attachment');
  }
  const command = form.getByRole('button', { name: 'Read file' });
  await command.focus();
  await form.evaluate((el) => (el.config = { ...el.config, focus: false }));
  await form.evaluate((el) => (el.config = { ...el.config, focus: true }));
  assert.ok(await command.evaluate((el) => el.getRootNode().activeElement === el));
  assert.equal(await chooser.getAttribute('accept'), input.file.mediaType);
  const file = {
    name: input.file.name,
    mimeType: input.file.mediaType,
    buffer: Buffer.from(input.file.utf8Contents),
  };
  await chooser.setInputFiles(file);
  await page.waitForFunction(() => !!window.releaseFileRead);
  const reading = tag.endsWith('antdv')
    ? form.getByText('Preparing attachment', { exact: true })
    : form.getByRole('progressbar', { name: 'Preparing attachment', exact: true });
  await reading.waitFor({ timeout: 5000 });
  await form.evaluate((el) => (el.locale = 'bg'));
  const localizedReading = tag.endsWith('antdv')
    ? form.getByText('Подготовка на прикачения файл', { exact: true })
    : form.getByRole('progressbar', { name: 'Подготовка на прикачения файл', exact: true });
  await localizedReading.waitFor({ timeout: 5000 });
  await form
    .getByRole('button', { name: 'Отказ на прикачването', exact: true })
    .waitFor({ timeout: 5000 });
  await form.evaluate((el) => (el.locale = 'en'));
  assert.deepEqual(
    await form.evaluate((el) => ({
      pending: el.latestValidity.pending,
      keywords: el.latestValidity.additionalErrors.map(({ keyword }) => keyword),
    })),
    { pending: true, keywords: ['hostAttachment'] },
  );
  await command.evaluate(async (el) => {
    el.click();
    await new Promise(requestAnimationFrame);
  });
  assert.equal(await page.locator('body').getAttribute('data-action-file'), null);

  const abort = form.getByRole('button', { name: 'Cancel attachment', exact: true });
  await abort.focus();
  await abort.press('Enter');
  await focusTarget.and(page.locator(':focus')).waitFor({ timeout: 5000 });
  await abort.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.body.dataset.attachedFile === '');
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestValidity?.pending === false,
    tag,
  );
  await page.evaluate(() => window.releaseFileRead());
  assert.equal(await page.locator('body').getAttribute('data-attached-file'), '');
  await form.evaluate((el, attachment) => (el.data = { attachment }), expected.committedValue);
  await page.waitForFunction(
    (value) => document.body.dataset.attachedFile === value,
    expected.committedValue,
  );
  await page.evaluate(() => window.holdFileRead());
  await chooser.setInputFiles(file);
  await abort.waitFor({ timeout: 5000 });

  await form.evaluate((el) => {
    el.config = { ...el.config, separateReadonlyFromDisabled: true };
    el.readonly = true;
  });
  await inspectFileNames(form, ['Attachment']);
  assert.equal(await form.evaluate((el) => el.latestValidity.pending), false);
  await page.evaluate(() => window.releaseFileRead());
  assert.equal(
    await page.locator('body').getAttribute('data-attached-file'),
    expected.committedValue,
  );
  await form.evaluate((el) => (el.readonly = false));
  await form.getByRole('button', { name: 'Clear value' }).click();
  await focusTarget.and(page.locator(':focus')).waitFor();
  await page.waitForFunction(() => document.body.dataset.attachedFile === '');
  assert.equal(await form.evaluate((el) => el.latestValidity.pending), false);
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
  await form.evaluate((el) => {
    el.config = { ...el.config, restrict: true };
  });
  await chooser.setInputFiles(file);
  await form.getByText('Choose a file no larger than 3 bytes.', { exact: true }).waitFor();
  await form.evaluate((el) => (el.locale = 'bg'));
  await form.getByText('Най-много 3 байта', { exact: true }).waitFor({ timeout: 5000 });
  assert.equal(
    await page.locator('body').getAttribute('data-attached-file'),
    expected.committedValue,
  );
  await form.evaluate((el) => (el.locale = 'en'));
  await chooser.dispatchEvent('cancel', { bubbles: true, composed: true });
  await page.waitForFunction(() => document.body.dataset.attachedFile === '');
  await page.waitForFunction(() => document.body.dataset.attachmentErrors === '["hostAttachment"]');
  await form.evaluate((el) => (el.readonly = true));
  const empty = form.getByText('No attachments', { exact: true });
  await empty.focus();
  assert.ok(await empty.evaluate((el) => el.getRootNode().activeElement === el));
  await form.evaluate((el) => {
    el.config = { ...el.config, separateReadonlyFromDisabled: false };
  });
  await chooser.and(form.locator(':disabled')).waitFor({ state: 'attached' });
}

async function inspectFileNames(form, expected) {
  const filenames = form.locator('.jsonforms-file-attachments li > span');
  await filenames.first().waitFor({ timeout: 5000 });
  assert.deepEqual(await filenames.allTextContents(), expected);
  const first = filenames.first();
  await first.focus();
  assert.equal(await first.getAttribute('title'), expected[0]);
  assert.ok(await first.evaluate((el) => el.getRootNode().activeElement === el));
  await first.press('Enter');
  assert.equal(await form.locator('input[type="file"]').count(), 0);
  const removals = form
    .locator('.jsonforms-file-attachments')
    .getByRole('button', { name: /^Remove / });
  const clear = form.getByRole('button', { name: /^(Clear value|Clear all attachments)$/ });
  assert.equal(await removals.count(), 0);
  assert.equal(await clear.count(), 0);
}

async function testFiles(page, tag) {
  await testFileFieldFeedback(page, tag);
  await testFileTupleApplicability(page, tag);
  await testFileSelection(page, tag);
  await testReferencedFileArray(page, tag);
  await testFileArrayCells(page, tag);
  await testFileGridOperations(page, tag);
}

async function testFileFieldFeedback(page, tag) {
  const hint = 'Attach the approved copy.';
  const error = 'The attached copy is outdated.';
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      required: ['attachment'],
      properties: {
        attachment: { title: 'Approved copy', description: hint, type: 'string', format: 'uri' },
      },
    },
    uischema: { type: 'Control', scope: '#/properties/attachment', options: { format: 'file' } },
    config: { showUnfocusedDescription: true },
    data: { attachment: 'data:text/plain;base64,YQ==' },
    translations: { bg: { 'control.required': 'Задължително поле' } },
  });
  const button = tag.endsWith('-antdv');
  const chooser = button
    ? form.getByRole('button', { name: 'Choose file for Approved copy', exact: true })
    : form.locator('input[type="file"]');
  async function description() {
    return chooser.evaluate((el) => {
      const ids = el.getAttribute('aria-describedby')?.split(/\s+/) ?? [];
      return (
        ids
          .map((id) => el.getRootNode().getElementById(id)?.textContent?.trim())
          .filter(Boolean)
          .join(' ') || el.getAttribute('aria-description')
      );
    });
  }
  await chooser.waitFor();
  assert.equal(await description(), button ? `Required field ${hint}` : hint);
  if (!button) assert.equal(await chooser.getAttribute('aria-required'), 'true');
  await form.evaluate((el, error) => {
    el.config = { ...el.config, hideRequiredAsterisk: true };
    el.locale = 'bg';
    el.additionalErrors = [
      {
        instancePath: '/attachment',
        schemaPath: '',
        keyword: 'server',
        params: {},
        message: error,
      },
    ];
  }, error);
  await chooser.and(form.locator('[aria-invalid="true"]')).waitFor({ timeout: 5000 });
  if (button) assert.equal(await description(), `Задължително поле ${error}`);
  else assert.ok((await description())?.includes(error));
  if (!button) assert.equal(await chooser.getAttribute('aria-required'), 'true');
  await form.evaluate((el) => el.remove());
}

async function testFileArrayCells(page, tag) {
  await page.emulateMedia({ colorScheme: 'light' });
  await testFileArrayCell(page, tag);
  try {
    await page.emulateMedia({ colorScheme: 'dark' });
    await testFileArrayCell(page, tag, true);
  } finally {
    await page.emulateMedia({ colorScheme: null });
  }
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
          properties: {
            files: {
              $ref: '#/definitions/fileList',
              minItems: 1,
              allOf: [{ maxItems: 3 }, { contains: { const: existing } }],
            },
          },
        },
        definitions: {
          ...attachmentSchema.definitions,
          fileList: { type: 'array', items: attachmentSchema.items },
        },
      };
      form.data = [{ files: [existing] }];
      form.uischema = {
        type: 'Control',
        scope: '#',
        options: {
          table: true,
          columnDefs: [{ field: 'files', headerName: 'Supporting files' }],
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
  await checkAttachmentPickerName(form, chooser, tag);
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
  assert.equal(
    await form
      .getByRole('button', {
        name: /^(Remove Attachment 1|Remove existing logo[.]png|Clear all attachments)$/,
      })
      .count(),
    0,
  );
  await chooser.setInputFiles({
    name: 'extra.png',
    mimeType: 'image/png',
    buffer: Buffer.from('extra'),
  });
  const warningColor = await inspectFileWarning(page, form, tag, grid ? 'dark' : 'light');
  assert.equal(
    await page.locator('body').getAttribute('data-file-array'),
    JSON.stringify([existing, first, second]),
  );
  const names = await form.locator('.jsonforms-file-attachments li > span').allTextContents();
  await form.evaluate((el) => {
    el.config = { ...el.config, separateReadonlyFromDisabled: true };
    el.readonly = true;
  });
  await inspectFileNames(form, names);
  await form
    .getByRole('list', { name: 'Supporting files', exact: true })
    .waitFor({ timeout: 8000 });
  assert.equal(
    await page.locator('body').getAttribute('data-file-array'),
    JSON.stringify([existing, first, second]),
  );
  await form.evaluate((el) => (el.readonly = false));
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
  await inspectFileReadError(page, form, chooser, tag, warningColor, existing);
  if (grid) await testFileGridFilters(form);
}

const fileSeverityIcons = {
  antdv: { warning: '.anticon-warning', error: '.anticon-close-circle' },
  shadcn: { warning: '.lucide-triangle-alert', error: '.lucide-circle-alert' },
  vuetify: { warning: '.mdi-alert-outline', error: '.mdi-alert-circle-outline' },
};

async function inspectFileWarning(page, form, tag, scheme) {
  const message = 'Choose no more than 3 attachments.';
  const warning = form.getByRole('button', { name: /Choose no more than 3 attachments/ });
  let tooltip = form.getByRole('tooltip');
  if (tag.endsWith('-shadcn')) tooltip = form.locator('[data-slot="tooltip-content"]');
  if (tag.endsWith('-vuetify')) tooltip = tooltip.locator('.v-overlay__content');
  tooltip = tooltip.filter({ hasText: message });
  await warning.hover();
  await tooltip.waitFor({ timeout: 5000 });
  await page.mouse.move(0, 0);
  await tooltip.waitFor({ state: 'hidden', timeout: 5000 });
  await warning.focus();
  await tooltip.waitFor({ timeout: 5000 });
  await warning.press('Escape');
  await tooltip.waitFor({ state: 'hidden', timeout: 5000 });
  await warning.press('Enter');
  await tooltip.waitFor({ timeout: 5000 });
  assert.ok(await warning.evaluate((el) => el.getRootNode().activeElement === el));
  const icon = warning.locator(fileSeverityIcons[tag.split('-').at(-1)].warning);
  await icon.waitFor({ timeout: 5000 });
  assert.equal(await icon.evaluate((el) => getComputedStyle(el).colorScheme), scheme);
  return icon.evaluate((el) => getComputedStyle(el).color);
}

async function inspectFileReadError(page, form, chooser, tag, warningColor, existing) {
  await page.evaluate(() => {
    const Reader = window.FileReader;
    window.FileReader = class extends Reader {
      readAsDataURL() {
        window.FileReader = Reader;
        queueMicrotask(() => this.dispatchEvent(new ProgressEvent('error')));
      }
    };
  });
  await chooser.setInputFiles({
    name: 'unreadable.png',
    mimeType: 'image/png',
    buffer: Buffer.from('x'),
  });
  const error = form.getByRole('button', { name: /Failed to process file/ });
  const icon = error.locator(fileSeverityIcons[tag.split('-').at(-1)].error);
  await icon.waitFor({ timeout: 5000 });
  assert.notEqual(await icon.evaluate((el) => getComputedStyle(el).color), warningColor);
  assert.equal(
    await page.locator('body').getAttribute('data-file-array'),
    JSON.stringify([existing]),
  );
}

async function checkAttachmentPickerName(form, chooser, tag) {
  if (tag.endsWith('antdv')) {
    await form
      .getByRole('button', { name: 'Choose files for Supporting files', exact: true })
      .waitFor({ timeout: 8000 });
    return;
  }
  await chooser
    .and(form.getByLabel('Supporting files', { exact: true }))
    .waitFor({ state: 'attached', timeout: 8000 });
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

async function testLayouts(page, tag) {
  await testGroupRegions(page, tag);
  await testLayoutParts(page, tag);
}

async function testSectionIndicators(page, tag) {
  await testContainerValidation(page, tag);
  await testGroupCollectionIndicators(page, tag);
}

async function testTuples(page, tag) {
  await testTupleControls(page, tag);
  await testTupleDialect(page, tag);
  await testTupleTailValidation(page, tag);
  await testTuplePositionLayouts(page, tag);
  await testTupleComplexDetails(page, tag);
  await testContainsRemoval(page, tag);
}

async function testContains(page, tag) {
  await testContainsRemoval(page, tag);
  await testContainsRemoval(page, tag, 'list');
  await testContainsRemoval(page, tag, 'expandable');
  await testArrayChoiceContains(page, tag);
  await testTreeContainsRemoval(page, tag);
  await testCompositeEmptyDialect(page, tag);
  console.log(`Verified ${tag} constrained removals in collections and trees`);
}

async function testArrayChoices(page, tag) {
  await testMultiChoice(page, tag);
  await testArrayChoiceClearing(page, tag);
  await testArrayChoiceContains(page, tag);
  await testChips(page, tag);
  await testArrayChoiceFeedback(page, tag);
  if (arrayChoicesOnly) {
    await testArrayChoiceContains(page, tag, true);
    await testChoiceGroups(page, tag);
    console.log(`Verified ${tag} array choices and restricted removals`);
  }
}

async function testCollectionPanels(page, tag) {
  await testArrayInitialization(page, tag);
  await testArrayPanel(page, tag);
  await testCollectionItemValidation(page, tag);
  if (collectionsOnly) await testAdditionalPropertyPagination(page, tag);
  console.log(`Verified ${tag} collection panels and item validation`);
}

async function testTemporalPickers(page, tag) {
  await testTemporalFormatApplicability(page, tag);
  await testTemporalSaveFormats(page, tag);
  await testReadonlyTemporal(page, tag);
  await testTemporalDate(page, tag);
  await testTemporalClock(page, tag);
  await testTimeOffsetBounds(page, tag);
  await testPickerExplicitOffsets(page, tag);
  await testPickerLiteralOffsets(page, tag);
  await testTemporalDateTime(page, tag);
  await testTemporalClearing(page, tag);
  await testTemporalMask(page, tag);
  await testTemporalPickerPeriod(page, tag);
}

async function testTemplates(page, tag) {
  await testTemplateComposition(page, tag);
  await testConditionalTemplate(page, tag);
  const isolated = await page.context().browser().newPage();
  try {
    await testRactiveEngineUnavailable(isolated, tag, page.url());
  } finally {
    await isolated.close();
  }
}

async function testControlAdornments(page, tag) {
  await testInputAdornments(page, tag);
  await testPickerAdornments(page, tag);
}

async function testPropertyRenaming(page, tag) {
  await testAdditionalProperties(page, tag);
  await testAdditionalPropertyTypeRename(page, tag);
  await testMixedTreePropertyNames(page, tag);
  await testMixedTreeRenameComposition(page, tag);
  console.log(`Verified ${tag} additional-property layout and rename behavior`);
}

async function testMonacoSpec(page, tag, baseUrl) {
  await testMonacoInitialFocus(page, tag);
  await testMonacoExternalSelection(page, tag);
  await testMonacoPermissions(page, tag);
  await testMonacoConvertedDraft(page, tag);
  await testMonacoLanguages(page, tag);
  await testMonacoThemes(page, tag);
  await testMonacoSizing(page, tag);
  await testMonacoDiagnostics(page, tag);
  await testMonacoJsonString(page, tag);
  await testMonacoFullscreen(page, tag);
  await testMonacoWorkerAssets(page, baseUrl);
  if (tag.endsWith('vuetify')) await testVuetifyMonacoGlobalPalette(page, tag);
  console.log(`Verified ${tag} Monaco focus, themes, diagnostics, embedded JSON, and workers`);
}

async function testMixedSpec(page, tag) {
  await testMixedNumericControl(page, tag);
  await testMixedSelection(page, tag);
  await testMixedTree(page, tag);
  await testMixedTreeRenameComposition(page, tag);
  await testMixedLayout(page, tag);
  await testMixedLayout(page, tag, 'tree');
  await testTreeContainsRemoval(page, tag);
  await testUnrestrictedArray(page, tag);
  console.log(`Verified ${tag} mixed selection and structured panels`);
}

async function testMixedTreeNameFeedback(page, tag) {
  await testMixedTree(page, tag);
  await testMixedTreePropertyNames(page, tag);
  await testMixedTreeImportedName(page, tag);
  console.log(`Verified ${tag} mixed-tree editing and property-name feedback`);
}

async function testAdditionalPropertiesSpec(page, tag) {
  await testAdditionalProperties(page, tag);
  await testPropertyPatterns(page, tag);
  await testPropertyPatterns(page, tag, true);
  await testDeclaredPropertyPatterns(page, tag);
  await testAdditionalPropertyPagination(page, tag);
  console.log(`Verified ${tag} additional properties, property patterns, and pagination`);
}

async function testTupleSpec(page, tag) {
  await testTuples(page, tag);
  console.log(`Verified ${tag} tuple layouts, editing, and trailing deletion`);
}

async function testTableSpec(page, tag, baseUrl, browser) {
  await testTableColumns(page, tag);
  await testTablePagination(page, tag);
  await testTableRowDetails(page, tag);
  await testScalarCompositionCells(page, tag);
  await testRowSlots(page, tag);
  await testCompositeDialogActions(page, tag);
  await testCompositeEmptyDialect(page, tag);
  await testCompositeSummary(page, tag);
  await testComposedTableCells(page, tag);
  await withTouchPage(browser, baseUrl, tag, (touchPage) =>
    testCompositeSummaryTouch(touchPage, tag),
  );
  console.log(`Verified ${tag} table columns, row details, composite cells, and dialogs`);
}

async function testSliderSpec(page, tag) {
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
  if (!fontsOnly && !focusedWebComponentSuite) await testManualElement(page, baseUrl, tag);
  await page.goto(baseUrl);
  await page.waitForFunction((tag) => customElements.get(tag), tag);
  if (focusedWebComponentSuite) {
    await focusedWebComponentSuite(page, tag, baseUrl, browser);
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
    await testSoleChoiceCardBranch(page, tag);
    await testEnclosingChoiceDiscriminator(page, tag);
    await testPresentation(page, tag);
    await testLabelInterpolation(page, tag);
    await testAdapterOperationPolicy(page, tag);
    await testTemplateComposition(page, tag);
    await testConditionalTemplate(page, tag);
    await testConditionalFields(page, tag);
    await testCategorization(page, tag);
    await testSchemaInference(page, tag);
    await testUnrestrictedArray(page, tag);
    await testMetaschemaArrays(page, tag);
    await testRuleIsolation(page, tag);
    await testValidatorTransforms(page, tag);
    await testComputedDefaults(page, tag);
    await testLayouts(page, tag);
    await testTableSummaries(page, tag);
    await testTablePagination(page, tag);
    await testTableColumns(page, tag);
    await testTableRowDetails(page, tag);
    await testCompositeDialogActions(page, tag);
    await testCompositeEmptyDialect(page, tag);
    await testCompositeSummary(page, tag);
    await testContainerValidation(page, tag);
    await testComposedTableCells(page, tag);
    await testObjectValidation(page, tag);
    await testObjectBoundaries(page, tag);
    await testValidatorLocalization(page, tag);
    await testCollectionItemValidation(page, tag);
    await testCollectionErrorSummary(page, tag);
    await testArrayPanel(page, tag);
    await testArrayInitialization(page, tag);
    await testArrayChoices(page, tag);
    await testAdditionalProperties(page, tag);
    await testRejectedAdditionalProperties(page, tag);
    await testAdditionalPropertyNameValidation(page, tag);
    await testAdditionalPropertyTypeRename(page, tag);
    await testAdditionalPropertyPagination(page, tag);
    await testTuples(page, tag);
    await testPropertyPatterns(page, tag);
    await testPropertyPatterns(page, tag, true);
    await testDeclaredPropertyPatterns(page, tag);
    await testUnevaluatedFeedback(page, tag);
    await testUnicodePropertyPatterns(page, tag);
    await testMixedTree(page, tag);
    await testMixedTreePropertyNames(page, tag);
    await testMixedTreeImportedName(page, tag);
    await testMixedTreeRenameComposition(page, tag);
    await testMixedLayout(page, tag);
    await testMixedLayout(page, tag, 'tree');
    await testPendingAction(page, tag);
    await testReadonlyValidity(page, tag);
    await testPreTouchErrors(page, tag);
    await testOneOfDropdown(page, tag);
    await testScalarComposition(page, tag);
    await testBranchFeedback(page, tag);
    await testRecursiveTree(page, tag);
    await testTreeContainsRemoval(page, tag);
    await testRecursiveObject(page, tag);
    await testSchemaResources(page, tag);
    await testTextTable(page, tag);
    await testScalarCompositionCells(page, tag);
    await testRowSlots(page, tag);
    await testTableTextClear(page, tag);
    await testTableTextClear(page, tag, true);
    await testMaskedStrings(page, tag);
    await testTextClearing(page, tag);
    await testPasswordControls(page, tag);
    await testControlAdornments(page, tag);
    await testCronControl(page, tag);
    await testPrimitivePresence(page, tag);
    await testDuration(page, tag);
    await testTemporalPickers(page, tag);
    await testTextLifecycleClearing(page, tag);
    await testFiles(page, tag);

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
    await testMonacoInitialFocus(page, tag);
    await testMonacoExternalSelection(page, tag);
    await testMonacoPermissions(page, tag);
    await testMonacoConvertedDraft(page, tag);
    await testMonacoLanguages(page, tag);
    await testMonacoSizing(page, tag);
    await testMonacoDiagnostics(page, tag);
    await testMonacoJsonString(page, tag);
    await testDataProvider(page, tag);
    await testWebComponentPresentation(page, tag);
    await testWebComponentDelegatedEvents(page, tag);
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
      await testRactiveEngineUnavailable(unavailablePage, tag, baseUrl);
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
    if (elementFamily && tag !== `jsonforms-vue-${elementFamily}`) continue;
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
      const extraction = ['-xzf', archive, '-C', unpacked];
      if (!measureCoverage) extraction.unshift('--exclude=*.map');
      execFileSync('tar', extraction);
      await testElement(join(unpacked, 'package', 'dist'), tag, browser);
    } finally {
      rmSync(unpacked, { recursive: true, force: true });
    }
  }
}

async function testDemoWorkspaceSplit(page, origin, tag, webcomponent) {
  await page.goto(origin);
  if (tag.endsWith('-vuetify')) await testVuetifyWorkspaceSplit(page, origin, webcomponent);
  else await testWorkspacePanels(page, origin, tag, webcomponent);
}

const demoOnlySuite = [
  ['--demo-grid-only', testDemoGrid],
  ['--demo-grid-theme-only', testDemoGridTheme, ['vuetify']],
  ['--demo-editor-palette-only', testDemoEditorPalette],
  ['--antdv-shell-only', testAntdvShell, ['antdv']],
  ['--vuetify-shell-only', testVuetifyShell, ['vuetify']],
  ['--shadcn-workspace-only', testShadcnWorkspace, ['shadcn']],
  ['--demo-workspace-only', testDemoWorkspace, ['antdv', 'shadcn']],
  ['--workspace-split-only', testDemoWorkspaceSplit],
  ['--demo-subpath-only', testDemoMonaco, undefined, '/published/demos/'],
  ['--navigation-only', testDemoNavigation],
  ['--additional-errors-only', testDemoAdditionalErrors],
  ['--demo-host-switch-only', testDemoHostSwitch],
  ['--array-detail-demos-only', testArrayDetailDemos],
  ['--destructive-confirmation-only', testDestructiveConfirmationDemo],
  ['--object-control-demo-only', testObjectControlDemo],
  ['--tree-max-depth-demo-only', testTreeMaxDepthDemo],
  ['--json-editor-demo-only', testJsonEditorDemo],
  ['--draft-07-metaschema-only', testDraft07MetaschemaDemo],
  ['--spec-split-layout-only', testSpecSplitLayoutDemo],
  ['--form-document-only', testWorkspaceFormDocument],
  ['--registry-editor-only', testRegistryEditor],
  ['--schema-editor-only', testSchemaEditorDrafts],
  ['--vuetify-workspace-schema-only', testWorkspaceSchema, ['vuetify']],
  ['--workspace-schema-only', testWorkspaceSchema],
  ['--example-sources-only', testExampleSources],
  ['--demo-browser-locale-only', testDemoBrowserLocale],
  ['--demo-literal-offsets-only', testDemoPickerLiteralOffsets],
  ['--editor-details-only', testEditorDetailsExample],
  ['--masked-table-demo-only', testMaskedTableExample],
  ['--button-demo-only', testButtonExample],
  ['--spec-button-actions-only', testSpecButtonActionsDemo],
  ['--job-theme-only', testJobTheme],
  ['--published-job-actions-only', testPublishedJobActions],
  ['--published-font-example-only', testPublishedFontExample],
  ['--demo-monaco-external-selection-only', testDemoMonacoExternalSelection],
  ['--split-layout-only', testSplitLayoutExample],
].find(([flag]) => process.argv.includes(flag));

const focusedDemoSuite = [
  [spec13Only, testDemoSpec13],
  [monacoOnly, testDemoMonaco],
  [process.argv.includes('--pre-touch-errors-only'), testDemoPreTouchErrors],
  [validatorProfileOnly, testValidatorProfileDemo],
  [conditionalFieldsOnly, testConditionalFieldsExample],
  [recursiveTreeOnly, testRecursiveTreeExample],
  [schemaResourcesOnly, testSchemaResourcesExample],
  [tablesOnly, testTableDetailExample],
  [tableSummariesOnly, testTableSummaryExample],
  [containerIndicatorsOnly, testGroupDefaultsExample],
  [collectionsOnly, testListLabelExample],
  [passwordOnly, testPasswordExample],
  [durationOnly, testDurationExample],
  [temporalOnly, testTemporalClearingExample],
  [templatesOnly, testTemplateLanguagesExample],
  [oneOfOnly, testOneOfExample],
  [primitivesOnly, testPrimitiveExamples],
  [arrayChoicesOnly, testArrayChoiceClearingExample],
  [radioOnly, testChoiceClearingExample],
  [choiceCardsOnly, testChoiceCardsClearingExample],
  [suggestionsOnly, testSuggestionClearingExample],
  [branchFeedbackOnly, testBranchFeedbackExample],
  [categorizationOnly, testCategorizationExample],
  [colorOnly, testColorExample],
  [sliderOnly, testSliderExample],
  [presentationOnly, testPresentationDemo],
  [fileOnly, testFileExample],
  [cronOnly, testCronExample],
  [tuplesOnly, testTupleExample],
  [inferenceOnly, testInferenceExample],
  [mixedRenameOnly, testAdditionalPropertiesExample],
].find(([enabled]) => enabled)?.[1];

const mixedDemo = demosOnly && (mixedFamily || mixedSelectorsOnly);
const focusRequested = process.argv.some((argument) => argument.endsWith('-only'));
const selectedFocus = demosOnly
  ? mixedDemo || focusedDemoSuite
  : fontsOnly || focusedWebComponentSuite;
assert.ok(
  !focusRequested || demoOnlySuite || selectedFocus,
  `No focused ${demosOnly ? 'demo' : 'Web Component'} suite matches the requested options`,
);

const browser = await chromium.launch();
try {
  if (demoOnlySuite) {
    const [, run, families, base] = demoOnlySuite;
    await testDemoHosts(browser, measureCoverage ? browserHits : undefined, run, families, base);
  } else if (mixedDemo) {
    await testDemoHosts(browser, undefined, testMixedDemo, mixedFamily ? [mixedFamily] : undefined);
  } else if (demosOnly || (measureCoverage && (!focusRequested || focusedDemoSuite))) {
    await testDemoHosts(browser, measureCoverage ? browserHits : undefined, focusedDemoSuite);
  }
  if (!demosOnly && !demoOnlySuite) await testWebComponents(browser);
} finally {
  await browser.close();
}
if (measureCoverage) await reportBrowserCoverage(browserHits);

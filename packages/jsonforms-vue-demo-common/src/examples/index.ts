import { createCollapsibleGroupsExample } from './collapsible-groups/index.js';
import { createHorizontalSizingExample } from './horizontal-sizing/index.js';
import { createPresentationRenderersExample } from './presentation-renderers/index.js';
import { getExamples } from '@jsonforms/examples';
import { mergeDemoExamples } from '../app/useExampleFilter';
import { createButtonExample } from './button/index.js';
import { createCombinatorPropertiesExample } from './combinator-properties/index.js';
import { createColorExample } from './color/index.js';
import { createDurationExample } from './duration/index.js';
import { createErrorMessageExample } from './error-message/index.js';
import { createExtendedControlOptionsExample } from './extended-control-options/index.js';
import { createFileExample } from './file/index.js';
import { type DemoExample, type DemoExamplesVariant } from './definitions.js';
import { createJobExample } from './job/index.js';
import { getMigratedExamples } from './legacy-examples.js';
import { createMainExample } from './main/index.js';
import { createMonacoEditorExample } from './monaco-editor/index.js';
import { createNullControlExample } from './null-control/index.js';
import { createSplitLayoutExample } from './split-layout/index.js';
import { createSpecSplitLayout } from './spec/split-layout.js';
import { createTemplateLayoutExample } from './template-layout/index.js';
import { createTemplateSlotExample } from './template-slot/index.js';
import { createTableCellsExample } from './table-cells/index.js';
import { createSpecAdditionalProperties } from './spec/additional-properties.js';
import { createSpecAdditionalErrors } from './spec/additional-errors.js';
import { createSpecAdditionalItemsPagination } from './spec/additional-items-pagination.js';
import { createSpecArrayDetailModes } from './spec/array-detail-modes.js';
import { createSpecPreTouchErrors } from './spec/pre-touch-errors.js';
import { createSpecValidatorProfile } from './spec/validator-profile.js';
import { createSpecDestructiveConfirmation } from './spec/destructive-confirmation.js';
import { createSpecMixedControl } from './spec/mixed-control.js';
import { createSpecCodeEditor } from './spec/code-editor.js';
import { createSpecFileControl } from './spec/file-control.js';
import { createSpecSignatureCapture } from './spec/signature-capture.js';
import { createSpecColorControl } from './spec/color-control.js';

import { createTupleDraft2020Example } from './tuple-draft-2020/index.js';
import { createSpecTupleControl } from './spec/tuple-control.js';
import { createSpecPropertyPagination } from './spec/property-pagination.js';
import { createSpecBooleanControls } from './spec/boolean-controls.js';
import { createSpecButtonActions } from './spec/button-actions.js';
import { createSpecNullControl } from './spec/null-control.js';
import { createSpecCronControl } from './spec/cron-control.js';
import { createSpecInputAdornments } from './spec/input-adornments.js';
import { createSpecNumericControls } from './spec/numeric-controls.js';
import { createSpecPasswordControl } from './spec/password-control.js';
import { createSpecStringControls } from './spec/string-controls.js';
import { createSpecArrayControls } from './spec/array-controls.js';
import { createSpecArrayChoices } from './spec/array-choices.js';
import { createSpecContainerValidation } from './spec/container-validation.js';
import { createSpecCollectionPagination } from './spec/collection-pagination.js';
import { createSpecMarkupLabel } from './spec/markup-label.js';
import { createSpecLabelInterpolation } from './spec/label-interpolation.js';
import { createSpecTableColumns } from './spec/table-columns.js';
import { createSpecTableRowDetails } from './spec/table-row-details.js';
import { createSpecTableSummaries } from './spec/table-summaries.js';
import { createSpecGroupLayout } from './spec/group-layout.js';
import { createSpecLayoutSizing } from './spec/layout-sizing.js';
import { createSpecConditionalFields } from './spec/conditional-fields.js';
import { createSpecCategorization } from './spec/categorization.js';
import { createSpecJsonInference } from './spec/json-inference.js';
import { createSpecJsonEditor } from './spec/json-editor.js';
import { createSpecDraft07Metaschema } from './spec/draft-07-metaschema.js';
import { createSpecConditionalTemplateSlots } from './spec/conditional-template-slots.js';
import { createSpecTemplateLayout } from './spec/template-layout.js';
import { createSpecTemplateSlots } from './spec/template-slots.js';
import { createSpecPresentation } from './spec/presentation.js';
import { createSpecChoiceControls } from './spec/choice-controls.js';
import { createSpecCombinators } from './spec/combinators.js';
import { createSpecRecursiveTree } from './spec/recursive-tree.js';
import { createSpecEditorDetails } from './spec/editor-details.js';
import { createSpecObjectControl } from './spec/object-control.js';
import { createSpecTreeMaxDepth } from './spec/tree-max-depth.js';
import { createRecursiveObjectExample } from './spec/recursive-object.js';
import { createSchemaResourcesExample } from './spec/schema-resources.js';
import { createSpecTemporalControls } from './spec/temporal-controls.js';

export type { DemoExample, DemoExamplesVariant } from './definitions.js';

export const createDemoExamples = (
  variant: DemoExamplesVariant,
  getLocale: () => string,
  setLocale?: (locale: 'en' | 'bg') => void,
): DemoExample[] => {
  const customExamples: DemoExample[] = [
    createSpecNumericControls(getLocale),
    createSpecInputAdornments(getLocale),
    createSpecCronControl(getLocale),
    createSpecBooleanControls(getLocale),
    createSpecNullControl(getLocale),
    createSpecPasswordControl(getLocale),
    createSpecStringControls(getLocale),
    createSpecTemporalControls(getLocale),
    createSpecChoiceControls(getLocale),
    createSpecCombinators(getLocale),
    createSpecRecursiveTree(getLocale),
    createSpecEditorDetails(getLocale),
    createSpecObjectControl(getLocale),
    createSpecTreeMaxDepth(getLocale),
    createRecursiveObjectExample(getLocale),
    createSchemaResourcesExample(getLocale),
    createSpecCollectionPagination(getLocale),
    createSpecContainerValidation(getLocale),
    createSpecMarkupLabel(getLocale),
    createSpecLabelInterpolation(getLocale),
    createSpecPresentation(getLocale),
    createSpecTemplateSlots(getLocale),
    createSpecTemplateLayout(getLocale),
    createSpecGroupLayout(getLocale, setLocale),
    createSpecLayoutSizing(getLocale),
    createSpecConditionalFields(getLocale),
    createSpecCategorization(getLocale),
    createSpecJsonInference(getLocale),
    createSpecJsonEditor(getLocale),
    createSpecDraft07Metaschema(getLocale),
    createSpecConditionalTemplateSlots(getLocale),
    createSpecTableSummaries(getLocale),
    createSpecTableColumns(getLocale, variant === 'vuetify'),
    createSpecTableRowDetails(getLocale, variant === 'vuetify'),
    createSpecArrayChoices(getLocale),
    createSpecArrayControls(getLocale, variant === 'vuetify'),
    createSpecArrayDetailModes(getLocale),
    createSpecFileControl(getLocale),
    createSpecSignatureCapture(getLocale),
    createSpecColorControl(getLocale),

    createSpecMixedControl(getLocale),
    createSpecAdditionalProperties(getLocale),
    createSpecPropertyPagination(getLocale),
    createSpecTupleControl(getLocale),
    createSpecAdditionalItemsPagination(getLocale),
    createTupleDraft2020Example(getLocale),
    createCollapsibleGroupsExample(),
    createHorizontalSizingExample(),
    createPresentationRenderersExample(),
    createButtonExample(getLocale),
    createSpecButtonActions(getLocale, setLocale),
    createCombinatorPropertiesExample(),
    createColorExample(),
    createDurationExample(),
    createErrorMessageExample(getLocale),
    createExtendedControlOptionsExample(),
    createNullControlExample(),
    createSplitLayoutExample(),
    createSpecSplitLayout(getLocale),
    createTemplateLayoutExample(getLocale),
    createTemplateSlotExample(),
    createTableCellsExample(),
    createFileExample(getLocale),
    createJobExample(getLocale),
    createMainExample(getLocale),
    createSpecCodeEditor(getLocale),
    createSpecAdditionalErrors(getLocale),
    createSpecPreTouchErrors(getLocale),
    createSpecValidatorProfile(getLocale),
    createSpecDestructiveConfirmation(getLocale, variant === 'vuetify'),
    createMonacoEditorExample(),
    ...getMigratedExamples(),
  ];

  const builtinExamples: DemoExample[] = getExamples().map((example) => ({
    ...example,
    source: 'jsonforms',
  }));
  return mergeDemoExamples(builtinExamples, customExamples);
};

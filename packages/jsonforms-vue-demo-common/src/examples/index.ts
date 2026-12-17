import { createCollapsibleGroupsExample } from './collapsible-groups/index.js';
import { createHorizontalSizingExample } from './horizontal-sizing/index.js';
import { createPresentationRenderersExample } from './presentation-renderers/index.js';
import { getExamples } from '@jsonforms/examples';
import { mergeDemoExamples, originalExamplePrefix } from '../app/useExampleFilter';
import { createPublishedExamples } from './publishedCatalog';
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
import { createTemplateLayoutExample } from './template-layout/index.js';
import { createTemplateSlotExample } from './template-slot/index.js';
import { createTableCellsExample } from './table-cells/index.js';
import { createSpecArrayDetailModes } from './spec/array-detail-modes.js';
import { createSpecDestructiveConfirmation } from './spec/destructive-confirmation.js';

import { createTupleDraft2020Example } from './tuple-draft-2020/index.js';
import { createSpecTupleControl } from './spec/tuple-control.js';
import { createSpecButtonActions } from './spec/button-actions.js';
import { createSpecNullControl } from './spec/null-control.js';
import { createSpecTableColumns } from './spec/table-columns.js';
import { createSpecTableSummaries } from './spec/table-summaries.js';
import { createSpecGroupLayout } from './spec/group-layout.js';
import { createSpecJsonInference } from './spec/json-inference.js';
import { createSpecJsonEditor } from './spec/json-editor.js';
import { createSpecDraft07Metaschema } from './spec/draft-07-metaschema.js';
import { createSpecTemplateLayout } from './spec/template-layout.js';
import { createSpecTemplateSlots } from './spec/template-slots.js';
import { createSpecChoiceControls } from './spec/choice-controls.js';
import { createSpecRecursiveTree } from './spec/recursive-tree.js';
import { createSpecEditorDetails } from './spec/editor-details.js';
import { createSpecObjectControl } from './spec/object-control.js';
import { createSpecTreeMaxDepth } from './spec/tree-max-depth.js';
import { createRecursiveObjectExample } from './spec/recursive-object.js';
import { createSchemaResourcesExample } from './spec/schema-resources.js';

export type { DemoExample, DemoExamplesVariant } from './definitions.js';

export const createDemoExamples = (
  _variant: DemoExamplesVariant,
  getLocale: () => string,
  setLocale?: (locale: 'en' | 'bg') => void,
): DemoExample[] => {
  const customExamples: DemoExample[] = [
    createSpecNullControl(getLocale),
    createSpecChoiceControls(getLocale),
    createSpecRecursiveTree(getLocale),
    createSpecEditorDetails(getLocale),
    createSpecObjectControl(getLocale),
    createSpecTreeMaxDepth(getLocale),
    createRecursiveObjectExample(getLocale),
    createSchemaResourcesExample(getLocale),
    createSpecTemplateSlots(getLocale),
    createSpecTemplateLayout(getLocale),
    createSpecGroupLayout(getLocale, setLocale),
    createSpecJsonInference(getLocale),
    createSpecJsonEditor(getLocale),
    createSpecDraft07Metaschema(getLocale),
    createSpecTableSummaries(getLocale),
    createSpecTableColumns(getLocale),
    createSpecArrayDetailModes(getLocale),

    createSpecTupleControl(getLocale),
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
    createTemplateLayoutExample(getLocale),
    createTemplateSlotExample(),
    createTableCellsExample(),
    createFileExample(getLocale),
    createJobExample(getLocale),
    createMainExample(getLocale),
    createSpecDestructiveConfirmation(getLocale),
    createMonacoEditorExample(),
    ...getMigratedExamples(),
  ];

  const builtinExamples: DemoExample[] = getExamples().map((example) => ({
    ...example,
    name: originalExamplePrefix + example.name,
    label: `JSON Forms: ${example.label}`,
    source: 'jsonforms',
  }));
  return mergeDemoExamples(builtinExamples, createPublishedExamples(getLocale, customExamples));
};

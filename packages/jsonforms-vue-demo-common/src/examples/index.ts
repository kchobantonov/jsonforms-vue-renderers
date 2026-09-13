import { createCollapsibleGroupsExample } from './collapsible-groups/index.js';
import { createHorizontalSizingExample } from './horizontal-sizing/index.js';
import { createPresentationRenderersExample } from './presentation-renderers/index.js';
import { getExamples } from '@jsonforms/examples';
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

export type { DemoExample, DemoExamplesVariant } from './definitions.js';

export const createDemoExamples = (
  _variant: DemoExamplesVariant,
  getLocale: () => string,
): DemoExample[] => {
  const customExamples: DemoExample[] = [
    createCollapsibleGroupsExample(),
    createHorizontalSizingExample(),
    createPresentationRenderersExample(),
    createButtonExample(getLocale),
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
    createMonacoEditorExample(),
    ...getMigratedExamples(),
  ];

  const builtinExamples = getExamples() as DemoExample[];
  const mergedExamples = [...builtinExamples, ...customExamples];
  const uniqueByName = new Map(mergedExamples.map((example) => [example.name, example]));

  return Array.from(uniqueByName.values()).sort((a, b) => a.label.localeCompare(b.label));
};

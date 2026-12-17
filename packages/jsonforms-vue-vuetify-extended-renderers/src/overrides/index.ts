import { oneOfDropdownRendererEntry } from './OneOfDropdownRenderer.entry';
import { choiceCardsRendererEntry } from './ChoiceCardsRenderer.entry';
import {
  createAllOfRendererEntry,
  isBase64FileControl,
  isColorControl,
  isConditionalObjectControl,
  isDurationControl,
  isFileArrayControl,
  scalarCompositionCellEntry,
  scalarCompositionRendererEntry,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  isArrayTableRequested,
  isCheckboxChoiceGroup,
  isChipsChoiceArray,
  isMultiSelectChoiceArray,
  isMixedControl,
  isPasswordControl,
  isDateStringControl,
  isDateTimeStringControl,
  isTimeStringControl,
  labelCellSummary,
  oneOfBranchControlTester,
  referencedRootTester,
  stringEnumSuggestions,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  and,
  hasOption,
  isAnyOfControl,
  isBooleanControl,
  isEnumControl,
  isOneOfEnumControl,
  isIntegerControl,
  isNumberControl,
  isObjectControl,
  isObjectArrayControl,
  isObjectArrayWithNesting,
  isPrimitiveArrayControl,
  isRangeControl,
  isStringControl,
  not,
  optionIs,
  or,
  rankWith,
  schemaMatches,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { anyOfStringOrEnumControlRendererEntry as upstreamStringSuggestions } from '@jsonforms/vue-vuetify';
import AnyOfRenderer from './AnyOfRenderer.vue';
import PrimitiveControlRenderer from './PrimitiveControlRenderer.vue';
import OneOfTabRenderer from './OneOfTabRenderer.vue';
import MultiEnumSelectRenderer from './MultiEnumSelectRenderer.vue';
import ChipsControlRenderer from './ChipsControlRenderer.vue';
import CheckboxChoiceRenderer from './CheckboxChoiceRenderer.vue';
import TableCompositeCellRenderer from './TableCompositeCellRenderer.vue';
import ArrayTableRenderer from './ArrayTableRenderer.vue';
import DateControlRenderer from './DateControlRenderer';
import DateTimeControlRenderer from './DateTimeControlRenderer';
import {
  EnumChoiceRenderer,
  OneOfEnumChoiceRenderer,
  RadioChoiceRenderer,
  OneOfRadioChoiceRenderer,
} from './EnumControlRenderers';
import MixedRenderer from './MixedRenderer.vue';
import NumericControlRenderer from './NumericControlRenderer.vue';
import ObjectRenderer, { recursiveObjectButton } from './ObjectRenderer';
import PasswordControlRenderer from './PasswordControlRenderer.vue';
import SliderControlRenderer from './SliderControlRenderer.vue';
import TextControlRenderer from './TextControlRenderer.vue';
import TimeControlRenderer from './TimeControlRenderer';

const tableArray = and(
  or(isObjectArrayControl, isPrimitiveArrayControl),
  not(optionIs('variant', 'ag-grid')),
);

// Upstream number and integer controls rank 1. The upstream slider ranks 4.
const ordinaryObject = rankWith(
  3,
  and(referencedRootTester(isObjectControl), not(optionIs('format', 'code'))),
);
const stringSuggestions = referencedRootTester(
  schemaMatches((schema, rootSchema) => stringEnumSuggestions(schema, rootSchema) !== undefined),
);
const anyOfControl = referencedRootTester(isAnyOfControl);
const anyOfFallback = rankWith(4, anyOfControl);
const composedTableCell = schemaMatches((schema) =>
  [schema.allOf, schema.anyOf, schema.oneOf].some((branches) => Boolean(branches?.length)),
);
export const vuetifyAllOfRendererEntry = createAllOfRendererEntry(recursiveObjectButton);

export const vuetifyControlOverrides: JsonFormsRendererRegistryEntry[] = [
  choiceCardsRendererEntry,
  { tester: rankWith(5, isRangeControl), renderer: SliderControlRenderer },
  { tester: rankWith(4, isBooleanControl), renderer: PrimitiveControlRenderer },
  oneOfDropdownRendererEntry,
  scalarCompositionRendererEntry,
  vuetifyAllOfRendererEntry,
  {
    tester: (...args) => {
      const fallback = anyOfFallback(...args);
      if (fallback < 0) return fallback;
      const upstream = upstreamStringSuggestions.tester(...args);
      // Upstream also matches untyped enums containing non-string values.
      return upstream >= fallback && !stringSuggestions(...args) ? upstream + 1 : fallback;
    },
    renderer: AnyOfRenderer,
  },
  {
    tester: rankWith(6, and(anyOfControl, stringSuggestions)),
    renderer: TextControlRenderer,
  },
  {
    tester: rankWith(
      5,
      and(oneOfBranchControlTester, or(optionIs('variant', 'tab'), optionIs('format', 'tabs'))),
    ),
    renderer: OneOfTabRenderer,
  },
  {
    tester: rankWith(
      30,
      and(
        optionIs('table', true),
        optionIs('tableCell', true),
        or(
          (ui, schema, context) => scalarCompositionCellEntry.tester(ui, schema, context) >= 0,
          (ui) => ui.type === 'Control' && !!labelCellSummary(ui.options?.summary),
          and(
            or(
              isObjectControl,
              isObjectArrayControl,
              isPrimitiveArrayControl,
              isMixedControl,
              composedTableCell,
            ),
            not(
              or(
                isEnumControl,
                isOneOfEnumControl,
                isFileArrayControl,
                isChipsChoiceArray,
                isMultiSelectChoiceArray,
                isCheckboxChoiceGroup,
              ),
            ),
          ),
        ),
      ),
    ),
    renderer: TableCompositeCellRenderer,
  },
  { tester: rankWith(11, isChipsChoiceArray), renderer: ChipsControlRenderer },
  {
    tester: rankWith(6, and(isCheckboxChoiceGroup, not(optionIs('variant', 'ag-grid')))),
    renderer: CheckboxChoiceRenderer,
  },
  {
    tester: rankWith(11, isMultiSelectChoiceArray),
    renderer: MultiEnumSelectRenderer,
  },
  {
    tester: rankWith(22, and(isEnumControl, optionIs('format', 'radio'))),
    renderer: RadioChoiceRenderer,
  },
  {
    tester: rankWith(22, and(isOneOfEnumControl, optionIs('format', 'radio'))),
    renderer: OneOfRadioChoiceRenderer,
  },
  { tester: rankWith(11, isEnumControl), renderer: EnumChoiceRenderer },
  { tester: rankWith(11, isOneOfEnumControl), renderer: OneOfEnumChoiceRenderer },
  { tester: rankWith(4, isPasswordControl), renderer: PasswordControlRenderer },
  { tester: rankWith(3, isDateStringControl), renderer: DateControlRenderer },
  { tester: rankWith(3, isDateTimeStringControl), renderer: DateTimeControlRenderer },
  { tester: rankWith(3, isTimeStringControl), renderer: TimeControlRenderer },
  {
    tester: rankWith(4, and(tableArray, not(isObjectArrayWithNesting))),
    renderer: ArrayTableRenderer,
  },
  {
    tester: rankWith(6, and(tableArray, or(isArrayTableRequested, hasOption('cells')))),
    renderer: ArrayTableRenderer,
  },
  {
    tester: rankWith(
      3,
      and(
        isStringControl,
        not(
          or(
            isEnumControl,
            isAnyOfControl,
            isDateStringControl,
            isDateTimeStringControl,
            isTimeStringControl,
            isPasswordControl,
            optionIs('format', 'code'),
            isBase64FileControl,
            isColorControl,
            isConditionalObjectControl,
            isDurationControl,
            isMixedControl,
          ),
        ),
      ),
    ),
    renderer: TextControlRenderer,
  },
  { tester: rankWith(2, or(isIntegerControl, isNumberControl)), renderer: NumericControlRenderer },
  {
    tester: (ui, schema, context) =>
      isConditionalObjectControl(ui, schema, context) ? 5 : ordinaryObject(ui, schema, context),
    renderer: ObjectRenderer,
  },
  // The upstream rank-20 mixed renderer delegates through an expansion panel.
  { tester: rankWith(21, isMixedControl), renderer: MixedRenderer },
];

import { oneOfDropdownRendererEntry } from './OneOfDropdownRenderer.entry';
import { choiceCardsRendererEntry } from './ChoiceCardsRenderer.entry';
import {
  allOfRendererEntry,
  isBase64FileControl,
  isColorControl,
  isConditionalObjectControl,
  isDurationControl,
  isFileArrayControl,
  scalarCompositionCellEntry,
  scalarCompositionRendererEntry,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  isCheckboxChoiceGroup,
  isChipsChoiceArray,
  isMultiSelectChoiceArray,
  isMixedControl,
  isPasswordControl,
  labelCellSummary,
  stringEnumSuggestions,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  and,
  hasOption,
  isAnyOfControl,
  isBooleanControl,
  isDateControl,
  isDateTimeControl,
  isEnumControl,
  isOneOfControl,
  isOneOfEnumControl,
  isIntegerControl,
  isNumberControl,
  isObjectControl,
  isObjectArrayControl,
  isObjectArrayWithNesting,
  isPrimitiveArrayControl,
  isRangeControl,
  isStringControl,
  isTimeControl,
  not,
  optionIs,
  or,
  rankWith,
  schemaMatches,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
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
import ObjectRenderer from './ObjectRenderer';
import PasswordControlRenderer from './PasswordControlRenderer.vue';
import SliderControlRenderer from './SliderControlRenderer.vue';
import TextControlRenderer from './TextControlRenderer.vue';
import TimeControlRenderer from './TimeControlRenderer';

const tableArray = and(
  or(isObjectArrayControl, isPrimitiveArrayControl),
  not(optionIs('variant', 'ag-grid')),
);

// Upstream number and integer controls rank 1. The upstream slider ranks 4.
const ordinaryObject = rankWith(3, and(isObjectControl, not(optionIs('format', 'code'))));

export const vuetifyControlOverrides: JsonFormsRendererRegistryEntry[] = [
  choiceCardsRendererEntry,
  { tester: rankWith(5, isRangeControl), renderer: SliderControlRenderer },
  { tester: rankWith(4, isBooleanControl), renderer: PrimitiveControlRenderer },
  oneOfDropdownRendererEntry,
  scalarCompositionRendererEntry,
  allOfRendererEntry,
  { tester: rankWith(4, isAnyOfControl), renderer: AnyOfRenderer },
  {
    tester: rankWith(
      6,
      and(
        isAnyOfControl,
        schemaMatches((schema) => stringEnumSuggestions(schema) !== undefined),
      ),
    ),
    renderer: TextControlRenderer,
  },
  {
    tester: rankWith(
      5,
      and(isOneOfControl, or(optionIs('variant', 'tab'), optionIs('format', 'tabs'))),
    ),
    renderer: OneOfTabRenderer,
  },
  {
    tester: rankWith(
      30,
      and(
        optionIs('table', true),
        or(
          (ui, schema, context) => scalarCompositionCellEntry.tester(ui, schema, context) >= 0,
          (ui) => ui.type === 'Control' && !!labelCellSummary(ui.options?.summary),
          and(
            or(hasOption('detail'), optionIs('tableCell', true)),
            or(isObjectControl, isObjectArrayControl, isPrimitiveArrayControl),
            not(
              or(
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
  { tester: rankWith(3, isDateControl), renderer: DateControlRenderer },
  { tester: rankWith(3, isDateTimeControl), renderer: DateTimeControlRenderer },
  { tester: rankWith(3, isTimeControl), renderer: TimeControlRenderer },
  {
    tester: rankWith(4, and(tableArray, not(isObjectArrayWithNesting))),
    renderer: ArrayTableRenderer,
  },
  {
    tester: rankWith(
      6,
      and(
        tableArray,
        or(
          optionIs('table', true),
          optionIs('format', 'table'),
          hasOption('cells'),
          hasOption('columnDefs'),
          hasOption('rowDetail'),
        ),
      ),
    ),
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
            isDateControl,
            isDateTimeControl,
            isTimeControl,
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

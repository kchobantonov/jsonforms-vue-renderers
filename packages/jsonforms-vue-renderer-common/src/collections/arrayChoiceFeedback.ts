import {
  composePaths,
  defaultErrorTranslator,
  errorAt,
  getCombinedErrorMessage,
  Resolve,
  subErrorsAt,
  type JsonSchema,
} from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import isEqual from 'lodash/isEqual';
import { computed, type Ref } from 'vue';
import { displayImported, type ArrayChoiceTarget } from '../controls/checkboxChoices';

export type ArrayChoiceField = ArrayChoiceTarget & {
  id: string;
  path: string;
  rootSchema: JsonSchema;
  schema: JsonSchema;
};

export function useArrayChoiceValidation(control: Readonly<Ref<ArrayChoiceField>>) {
  const form = useJsonForms();
  const translate = useTranslator();
  const itemSchema = computed(() =>
    Resolve.schema(control.value.schema, 'items', control.value.rootSchema),
  );

  function message(index: number) {
    const schema = itemSchema.value;
    const core = form.core;
    if (!schema || !core) return '';
    const path = composePaths(control.value.path, String(index));
    return getCombinedErrorMessage(
      [...errorAt(path, schema)(core), ...subErrorsAt(path, schema)(core)],
      form.i18n?.translateError ?? defaultErrorTranslator,
      translate.value,
      schema,
      control.value.uischema,
      path,
    );
  }

  return { itemSchema, message };
}

export function useArrayChoiceFeedback(
  control: Readonly<Ref<ArrayChoiceField>>,
  showImported = false,
) {
  const { message } = useArrayChoiceValidation(control);
  const translate = useTranslator();
  const id = computed(() => control.value.id + '-choice-feedback');
  const entries = computed(() => {
    const { data, options } = control.value;
    if (!Array.isArray(data)) return [];
    return data.flatMap((value, index) => {
      const choice = options?.find((option) => isEqual(option.value, value));
      const imported = showImported && !choice;
      const error = message(index);
      if (!imported && !error) return [];
      return [
        {
          index,
          value,
          label: choice?.label ?? displayImported(value),
          message: error || translate.value('arrayChoices.unavailable', 'Value is unavailable.'),
          invalid: !!error,
          imported,
        },
      ];
    });
  });
  const describedBy = computed(() => (entries.value.length ? id.value : undefined));
  const invalid = computed(
    () => !!control.value.errors || entries.value.some((entry) => entry.invalid),
  );
  return { id, entries, describedBy, invalid };
}

export function useCheckboxChoiceFeedback(
  control: Readonly<Ref<ArrayChoiceField & { required?: boolean }>>,
) {
  const feedback = useArrayChoiceFeedback(control, true);
  const requiredId = computed(() =>
    control.value.required ? `${feedback.id.value}-required` : undefined,
  );
  const describedBy = computed(
    () => [requiredId.value, feedback.describedBy.value].filter(Boolean).join(' ') || undefined,
  );
  return { ...feedback, requiredId, describedBy };
}

import { toDataPathSegments, type ControlElement, type JsonSchema } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';
import { displayableErrors, objectPointer } from '../validation/errorPaths';
import { requiredBranchDiscriminatorKeys } from './choiceCards';

export function useOneOfSelectorErrors(
  props: { path: string; uischema: ControlElement },
  getControl: () => { schema: JsonSchema; errors: string },
  getBranches: () => JsonSchema[],
) {
  const form = useJsonForms();
  const translate = useTranslator();
  const requiredKeys = computed(() =>
    requiredBranchDiscriminatorKeys(getBranches(), getControl().schema),
  );
  const missing = computed(() => {
    if (!requiredKeys.value.length) return false;
    const path = props.path ? props.path.split('.') : [];
    const pointer = objectPointer([...path, ...toDataPathSegments(props.uischema.scope)]);
    const { schema, additional } = displayableErrors(form.core);
    return [...schema, ...additional].some(
      ({ instancePath, keyword, params }) =>
        instancePath === pointer &&
        ((keyword === 'required' && requiredKeys.value.includes(params.missingProperty)) ||
          (keyword === 'discriminator' &&
            params.tagValue === undefined &&
            requiredKeys.value.includes(params.tag))),
    );
  });
  return computed(() => {
    const { errors } = getControl();
    if (!missing.value) return errors;
    const guidance = translate.value('oneOf.chooseKind', 'Choose a kind.');
    return [guidance, errors].filter(Boolean).join('\n');
  });
}

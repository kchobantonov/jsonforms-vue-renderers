<template>
  <div v-if="caption?.label">{{ caption.label }}</div>
  <p v-if="caption?.description">{{ caption.description }}</p>
  <DispatchRenderer
    v-bind="$attrs"
    :schema="schema"
    :uischema="uischema"
    :path="path"
    :enabled="enabled"
    :readonly="branchReadonly"
    :renderers="renderers"
    :cells="cells"
  />
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import {
  getI18nKeyPrefixBySchema,
  isControl,
  isInherentlyReadonly,
  isLayout,
  Resolve,
  type JsonSchema,
  type UISchemaElement,
} from '@jsonforms/core';
import { rendererProps, useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, provide, reactive, toRefs, type PropType } from 'vue';
import {
  shareErrorOwnership,
  branchErrors,
  branchValidator,
  mergeBranchErrors,
  schemaIsReadonly,
  sharePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';

defineOptions({ inheritAttrs: false });
const props = defineProps({
  ...rendererProps(),
  direct: Boolean,
  validateActiveBranch: { type: Boolean, default: undefined },
  validationSchema: Object as PropType<JsonSchema>,
});
const parent = useJsonForms();
const translate = useTranslator();
const authoredSchema = computed(() => props.validationSchema ?? props.schema);

function hasRootControl(element: UISchemaElement): boolean {
  if (isControl(element)) return element.scope === '#';
  return isLayout(element) && element.elements.some(hasRootControl);
}

const branchPrefix = computed(
  () =>
    getI18nKeyPrefixBySchema(authoredSchema.value, undefined) ??
    getI18nKeyPrefixBySchema(props.schema, undefined),
);
function translateAnnotation(key: 'label' | 'description', fallback?: string) {
  const prefix = branchPrefix.value;
  return prefix ? translate.value(`${prefix}.${key}`, fallback) : fallback;
}
const caption = computed(() => {
  // A root-bound field already presents the branch's own schema annotations.
  if (!props.direct || hasRootControl(props.uischema)) return;
  const title = props.schema.title;
  const description = authoredSchema.value.description ?? props.schema.description;
  return {
    label: translateAnnotation('label', title),
    description: translateAnnotation('description', description),
  };
});
const branchReadonly = computed(() => {
  const core = parent.core;
  const locked = schemaIsReadonly(authoredSchema.value, core?.schema ?? props.schema, core?.ajv);
  return isInherentlyReadonly(
    { jsonforms: parent },
    props,
    props.uischema,
    locked ? { readOnly: true } : undefined,
    core?.data,
    parent.config,
  );
});
const validator = computed(() => {
  const core = parent.core;
  if (
    !core?.ajv ||
    core.validationMode === 'NoValidation' ||
    core.validationMode === 'ValidateAndHide' ||
    !(props.validateActiveBranch ?? parent.config?.validateActiveBranch ?? true)
  )
    return;
  return branchValidator(core.ajv, authoredSchema.value, core.schema);
});
const localErrors = computed(() => {
  const validate = validator.value;
  if (!validate || !parent.core) return [];
  return branchErrors(validate, Resolve.data(parent.core.data, props.path), props.path);
});
const presentation = reactive({
  ...toRefs(parent),
  core: computed(() => {
    const core = parent.core;
    const errors = localErrors.value;
    return core && errors.length
      ? { ...core, errors: mergeBranchErrors(core.errors ?? [], errors) }
      : core;
  }),
});
sharePendingEdits(parent, presentation);
shareErrorOwnership(parent, presentation);
provide('jsonforms', presentation);
</script>

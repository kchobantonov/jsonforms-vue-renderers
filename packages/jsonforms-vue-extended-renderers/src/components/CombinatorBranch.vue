<template>
  <DispatchRenderer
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
import { isInherentlyReadonly, Resolve, type JsonSchema } from '@jsonforms/core';
import { rendererProps, useJsonForms } from '@jsonforms/vue';
import { computed, provide, reactive, toRefs, type PropType } from 'vue';
import {
  shareErrorOwnership,
  branchErrors,
  branchValidator,
  mergeBranchErrors,
  schemaIsReadonly,
  sharePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps({
  ...rendererProps(),
  validateActiveBranch: { type: Boolean, default: undefined },
  validationSchema: Object as PropType<JsonSchema>,
});
const parent = useJsonForms();
const authoredSchema = computed(() => props.validationSchema ?? props.schema);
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

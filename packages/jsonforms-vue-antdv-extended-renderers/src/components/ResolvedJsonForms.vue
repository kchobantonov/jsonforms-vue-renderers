<script setup lang="ts">
import { JsonForms } from '@jsonforms/vue';
import { Alert } from 'ant-design-vue';
import {
  type FormContext,
  type JsonFormsProps,
  resolvedFormEmits,
  useResolvedFormHost,
} from '@chobantonov/jsonforms-vue-extended-renderers';

const props = defineProps<{
  state: JsonFormsProps;
}>();

const emit = defineEmits(resolvedFormEmits);

const { formInstance, properties, resolvedSchema, resolvingSchemaMessage, errorTitle, onChange } =
  useResolvedFormHost<FormContext>(() => props.state, emit);
</script>

<template>
  <json-forms
    v-if="resolvedSchema.resolved && resolvedSchema.error === undefined"
    ref="formInstance"
    v-bind="properties"
    @change="onChange"
  />
  <div v-else-if="!resolvedSchema.resolved" class="jsonforms-resolving-schema">
    {{ resolvingSchemaMessage }}
  </div>
  <Alert
    v-else-if="resolvedSchema.error !== undefined"
    type="error"
    show-icon
    :message="errorTitle"
    :description="resolvedSchema.error"
  />
</template>

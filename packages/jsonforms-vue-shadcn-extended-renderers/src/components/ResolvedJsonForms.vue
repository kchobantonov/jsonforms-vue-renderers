<script setup lang="ts">
import { JsonForms } from '@jsonforms/vue';
import {
  createAjv,
  type FormContext,
  type JsonFormsProps,
  useResolvedJsonForms,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Alert, AlertDescription, AlertTitle } from '@chobantonov/jsonforms-vue-shadcn-renderers';

const props = defineProps<{
  state: JsonFormsProps;
}>();

const emits = defineEmits(['change', 'handle-action']);

const { properties, resolvedSchema, resolvingSchemaMessage, errorTitle, onChange } =
  useResolvedJsonForms<FormContext>({
    state: () => props.state,
    emit: (event, payload) => emits(event as 'change' | 'handle-action', payload),
    createAjv: (i18n) => createAjv(i18n),
  });
</script>

<template>
  <json-forms
    v-if="resolvedSchema.resolved && resolvedSchema.error === undefined"
    v-bind="properties"
    @change="onChange"
  />
  <div v-else-if="!resolvedSchema.resolved" class="jsonforms-resolving-schema">
    {{ resolvingSchemaMessage }}
  </div>
  <Alert
    v-else-if="resolvedSchema.error !== undefined"
    class="jsonforms-resolve-error"
    variant="destructive"
  >
    <AlertTitle>{{ errorTitle }}</AlertTitle>
    <AlertDescription>{{ resolvedSchema.error }}</AlertDescription>
  </Alert>
</template>

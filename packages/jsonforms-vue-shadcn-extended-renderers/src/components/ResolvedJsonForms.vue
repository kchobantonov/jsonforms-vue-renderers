<script setup lang="ts">
import { JsonForms } from '@jsonforms/vue';
import {
  type FormContext,
  type JsonFormsProps,
  resolvedFormEmits,
  useResolvedFormHost,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Alert, AlertDescription, AlertTitle } from '@jsonforms-vue-shadcn-ui/alert';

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
    class="jsonforms-resolve-error"
    variant="destructive"
  >
    <AlertTitle>{{ errorTitle }}</AlertTitle>
    <AlertDescription>{{ resolvedSchema.error }}</AlertDescription>
  </Alert>
</template>

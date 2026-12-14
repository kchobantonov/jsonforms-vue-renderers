<script setup lang="ts">
import { JsonForms } from '@jsonforms/vue';
import {
  createAjv,
  type FormContext,
  type JsonFormsProps,
  type JsonFormsValidityEvent,
  useResolvedJsonForms,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Alert, AlertDescription, AlertTitle } from '@jsonforms-vue-shadcn-ui/alert';

const props = defineProps<{
  state: JsonFormsProps;
}>();

const emits = defineEmits({
  change: null,
  'handle-action': null,
  'validity-change': (_event: JsonFormsValidityEvent) => true,
});

const { formInstance, properties, resolvedSchema, resolvingSchemaMessage, errorTitle, onChange } =
  useResolvedJsonForms<FormContext>({
    state: () => props.state,
    emit: (event, payload) => {
      if (event === 'change') emits('change', payload);
      else emits('handle-action', payload);
    },
    onValidityChange: (event) => emits('validity-change', event),
    createAjv: (i18n, dialect) => createAjv(i18n, undefined, dialect),
  });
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

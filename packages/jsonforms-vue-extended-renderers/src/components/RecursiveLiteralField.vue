<template>
  <IsolatedValueEditor
    v-if="control.visible"
    :schema="control.schema"
    :root-schema="control.rootSchema"
    :value="value"
    :segments="segments"
    :uischema="localUi"
    :readonly="!editable"
    :renderers="control.renderers"
    :update="update"
    share-pending
  />
</template>

<script setup lang="ts">
import { resolveData, toDataPathSegments, type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonForms, useJsonFormsControl } from '@jsonforms/vue';
import { computed, toRaw } from 'vue';
import { objectProperties, readSegments } from '@chobantonov/jsonforms-vue-renderer-common';
import IsolatedValueEditor from './IsolatedValueEditor.vue';

const props = defineProps(rendererProps<ControlElement>());
const form = useJsonForms();
const { control, handleChange } = useJsonFormsControl(props);
const property = computed(() => toDataPathSegments(props.uischema.scope)[0]);
const segments = computed(() => [...(props.path ? props.path.split('.') : []), property.value]);
const parent = computed(() => objectProperties(resolveData(form.core?.data, props.path)));
const value = computed(() => readSegments(parent.value, [property.value]));
const editable = computed(
  () => control.value.visible && control.value.enabled && !control.value.readonly,
);
const localUi = computed<ControlElement>(() => ({
  ...props.uischema,
  label: props.uischema.label ?? control.value.label,
  scope: '#',
  rule: undefined,
}));

function update(previous: unknown, valueAfterEdit: unknown) {
  if (!editable.value || !Object.is(toRaw(previous), toRaw(value.value))) return false;
  const key = property.value;
  const next = { ...parent.value, [key]: valueAfterEdit };
  if (valueAfterEdit === undefined) delete next[key];
  handleChange(props.path, next);
  return true;
}
</script>

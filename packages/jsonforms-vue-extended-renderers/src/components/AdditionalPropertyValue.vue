<template>
  <div :class="{ 'jsonforms-property-name-feedback': item.nameError }">
    <PropertyNameIndicator
      v-if="nameTooltip"
      :name="item.name"
      :message="item.nameError"
      :tooltip="nameTooltip"
    />
    <IsolatedValueEditor
      v-if="item.literal"
      :schema="item.schema"
      :segments="item.segments"
      :root-schema="rootSchema"
      :value="item.value"
      :uischema="item.uischema"
      :readonly="item.readonly"
      :update="update"
    />
    <DispatchRenderer
      v-else
      :schema="item.schema"
      :uischema="item.uischema"
      :path="item.path"
      :enabled="enabled"
      :readonly="item.readonly"
      :renderers="form.renderers"
      :cells="form.cells"
    />
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import { provide, type Component } from 'vue';
import { MixedTreeNavigationContextSymbol } from '@chobantonov/jsonforms-vue-renderer-common';
import IsolatedValueEditor from './IsolatedValueEditor.vue';
import PropertyNameIndicator from './PropertyNameIndicator.vue';

const props = defineProps<{
  item: {
    name: string;
    nameError?: string;
    value: unknown;
    schema: JsonSchema;
    uischema: UISchemaElement;
    path: string;
    segments: string[];
    readonly: boolean;
    literal: boolean;
  };
  rootSchema: JsonSchema;
  nameTooltip?: Component;
  enabled: boolean;
  updateLiteralValue: (key: string, previous: unknown, value: unknown) => boolean;
}>();
const form = useJsonForms();
if (props.item.literal) {
  // A local path in the nested form cannot navigate an outer tree.
  provide(MixedTreeNavigationContextSymbol, { active: () => false, selectPath: () => {} });
}
const update = (previous: unknown, value: unknown) =>
  props.updateLiteralValue(props.item.name, previous, value);
</script>

<style scoped>
.jsonforms-property-name-feedback {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}
.jsonforms-property-name-feedback > :last-child {
  flex: 1;
  min-inline-size: 0;
}
</style>

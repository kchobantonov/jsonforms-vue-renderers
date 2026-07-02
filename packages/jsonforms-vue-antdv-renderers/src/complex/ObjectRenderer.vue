<template>
  <div v-if="input.control.value.visible" class="jsonforms-antdv-object-control">
    <DispatchRenderer
      v-bind="dispatchProps(input.control, input.control.value.schema, detailUiSchema)"
    />

    <AdditionalProperties v-if="showAdditionalProperties" :input="input" />
  </div>
</template>

<script setup lang="ts">
import {
  findUISchema,
  Generate,
  type ControlElement,
  type GroupLayout,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsControlWithDetail,
  type RendererProps,
} from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEmpty from 'lodash/isEmpty';
import { computed, provide } from 'vue';
import {
  IsDynamicPropertyContext,
  useAntdvControl,
  useControlAppliedOptions,
} from '../util';
import AdditionalProperties from './components/AdditionalProperties.vue';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvControl(
  useJsonFormsControlWithDetail(props as RendererProps<ControlElement>),
);
provide(IsDynamicPropertyContext, false);
const appliedOptions = useControlAppliedOptions(input);

const detailUiSchema = computed<UISchemaElement>(() => {
  const control = input.control.value;
  const generator = () => {
    const generated = Generate.uiSchema(
      control.schema,
      'Group',
      undefined,
      control.rootSchema,
    );
    if (isEmpty(control.path)) {
      generated.type = 'VerticalLayout';
    } else {
      (generated as GroupLayout).label = control.label;
    }
    return generated;
  };

  const result = findUISchema(
    control.uischemas,
    control.schema,
    control.uischema.scope,
    control.path,
    generator,
    control.uischema,
    control.rootSchema,
  );
  return cloneDeep(result);
});

const hasAdditionalProperties = computed(() => {
  const schema = input.control.value.schema;
  return (
    !!schema.patternProperties ||
    typeof schema.additionalProperties === 'object' ||
    schema.additionalProperties === true
  );
});

const showAdditionalProperties = computed(() => {
  const schema = input.control.value.schema;
  return (
    hasAdditionalProperties.value ||
    (appliedOptions.value.allowAdditionalPropertiesIfMissing === true &&
      schema.additionalProperties === undefined)
  );
});
</script>

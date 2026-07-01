<template>
  <DispatchRenderer
    v-if="input.control.value.visible"
    v-bind="dispatchProps(input.control, input.control.value.schema, detailUiSchema)"
  />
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
import { IsDynamicPropertyContext, useAntdvControl } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvControl(
  useJsonFormsControlWithDetail(props as RendererProps<ControlElement>),
);
provide(IsDynamicPropertyContext, false);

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
</script>

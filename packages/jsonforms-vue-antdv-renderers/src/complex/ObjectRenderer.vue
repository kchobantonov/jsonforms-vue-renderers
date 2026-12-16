<template>
  <div v-if="input.control.value.visible" class="jsonforms-antdv-object-control">
    <ObjectDetailDispatch
      v-bind="controlDispatchProps(input.control, object.schema.value, object.detail.value)"
    />
  </div>
</template>

<script setup lang="ts">
import { controlDispatchProps } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControlWithDetail, type RendererProps } from '@jsonforms/vue';
import {
  ObjectDetailDispatch,
  useObjectDetail,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { h, provide } from 'vue';
import { IsDynamicPropertyContext, useAntdvControl, useControlAppliedOptions } from '../util';
import AdditionalProperties from './components/AdditionalProperties.vue';
import { Card } from 'ant-design-vue';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvControl(
  useJsonFormsControlWithDetail(props as RendererProps<ControlElement>),
);
provide(IsDynamicPropertyContext, false);
const appliedOptions = useControlAppliedOptions(input);
const allowAdditionalPropertiesIfMissing = () =>
  appliedOptions.value.allowAdditionalPropertiesIfMissing;

const object = useObjectDetail(input.control, {
  frame: Card,
  allowAdditionalPropertiesIfMissing,
  additional: (show, embedded) =>
    show(allowAdditionalPropertiesIfMissing())
      ? h(AdditionalProperties, { input, embedded })
      : undefined,
});
</script>

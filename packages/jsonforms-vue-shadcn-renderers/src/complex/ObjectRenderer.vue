<template>
  <div v-if="input.control.value.visible" class="jsonforms-shadcn-object-control">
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
import { IsDynamicPropertyContext, useControlAppliedOptions } from '../util';
import AdditionalProperties from './components/AdditionalProperties.vue';
import ObjectDetailFrame from './components/ObjectDetailFrame.vue';

const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsControlWithDetail(props as RendererProps<ControlElement>);
provide(IsDynamicPropertyContext, false);
const appliedOptions = useControlAppliedOptions(input);
const allowAdditionalPropertiesIfMissing = () =>
  appliedOptions.value.allowAdditionalPropertiesIfMissing;

const object = useObjectDetail(input.control, {
  frame: ObjectDetailFrame,
  allowAdditionalPropertiesIfMissing,
  additional: (show, embedded) =>
    show(allowAdditionalPropertiesIfMissing())
      ? h(AdditionalProperties, { input, embedded })
      : undefined,
});
</script>

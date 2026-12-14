<template>
  <div v-if="input.control.value.visible" class="jsonforms-antdv-object-control">
    <DispatchRenderer
      v-bind="dispatchProps(input.control, object.schema.value, object.detail.value)"
    />

    <AdditionalProperties v-if="showAdditionalProperties" :input="input" />
  </div>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsControlWithDetail,
  type RendererProps,
} from '@jsonforms/vue';
import { useObjectDetail } from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, provide } from 'vue';
import { IsDynamicPropertyContext, useAntdvControl, useControlAppliedOptions } from '../util';
import AdditionalProperties from './components/AdditionalProperties.vue';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvControl(
  useJsonFormsControlWithDetail(props as RendererProps<ControlElement>),
);
provide(IsDynamicPropertyContext, false);
const appliedOptions = useControlAppliedOptions(input);

const object = useObjectDetail(input.control);
const showAdditionalProperties = computed(() =>
  object.showAdditional(appliedOptions.value.allowAdditionalPropertiesIfMissing),
);
</script>

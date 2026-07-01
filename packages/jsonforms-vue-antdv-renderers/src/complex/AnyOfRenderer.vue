<template>
  <Tabs
    v-if="input.control.value.visible"
    :active-key="selected"
    :items="items"
    v-bind="input.antdvProps('Tabs')"
    @update:active-key="selected = String($event)"
  />
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, useJsonFormsAnyOfControl, type RendererProps } from '@jsonforms/vue';
import { Tabs } from 'ant-design-vue';
import { computed, h, ref } from 'vue';
import { useAntdvControl } from '../util';
import { dispatchProps, renderInfos } from './common';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvControl(useJsonFormsAnyOfControl(props as RendererProps<ControlElement>));
const selected = ref(String(input.control.value.indexOfFittingSchema ?? 0));
const infos = computed(() => renderInfos(input.control, 'anyOf'));
const items = computed(() =>
  infos.value.map((info, index) => ({
    key: String(index),
    label: info.label,
    children:
      selected.value === String(index)
        ? h(
            DispatchRenderer,
            dispatchProps(
              input.control,
              info.schema,
              info.uischema,
              input.control.value.path,
              input.control.value.path + '-anyOf-' + index,
            ),
          )
        : null,
  })),
);
</script>

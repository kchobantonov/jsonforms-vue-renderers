<template>
  <Tabs
    v-if="input.control.value.visible"
    :active-key="selected"
    v-bind="input.antdvProps('Tabs')"
    @update:active-key="selected = String($event)"
  >
    <TabPane v-for="(info, index) in infos" :key="String(index)" :tab="info.label">
      <DispatchRenderer
        v-if="selected === String(index)"
        v-bind="
          dispatchProps(
            input.control,
            info.schema,
            info.uischema,
            input.control.value.path,
            input.control.value.path + '-allOf-' + index,
          )
        "
      />
    </TabPane>
  </Tabs>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsAllOfControl,
  type RendererProps,
} from '@jsonforms/vue';
import { TabPane, Tabs } from 'ant-design-vue';
import { computed, ref } from 'vue';
import { useAntdvControl } from '../util';
import { dispatchProps, renderInfos } from './common';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvControl(useJsonFormsAllOfControl(props as RendererProps<ControlElement>));
const selected = ref(String(input.control.value.indexOfFittingSchema ?? 0));
const infos = computed(() => renderInfos(input.control, 'allOf'));
</script>

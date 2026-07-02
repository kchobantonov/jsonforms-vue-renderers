<template>
  <TabsRoot
    v-if="input.control.value.visible"
    class="jsonforms-ark-categorization"
    :model-value="active"
    @value-change="active = String($event.value)"
  >
    <TabList class="jsonforms-ark-tabs-list">
      <TabTrigger
        v-for="(info, index) in infos"
        :key="'tab-' + index"
        :value="String(index)"
        class="jsonforms-ark-tab-trigger"
      >
        {{ info.label }}
      </TabTrigger>
    </TabList>
    <TabContent
      v-for="(info, index) in infos"
      :key="'content-' + index"
      :value="String(index)"
    >
      <DispatchRenderer
        v-if="active === String(index)"
        :schema="info.schema"
        :uischema="info.uischema"
        :path="input.control.value.path"
        :enabled="input.control.value.enabled"
        :readonly="input.control.value.readonly"
        :renderers="input.control.value.renderers"
        :cells="input.control.value.cells"
      />
    </TabContent>
  </TabsRoot>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, useJsonFormsAnyOfControl, type RendererProps } from '@jsonforms/vue';
import { TabContent, TabList, TabsRoot, TabTrigger } from '@ark-ui/vue/tabs';
import { computed, ref } from 'vue';
import { renderInfos } from './common';

const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsAnyOfControl(props as RendererProps<ControlElement>);
const active = ref('0');
const infos = computed(() => renderInfos(input.control, 'anyOf'));
</script>

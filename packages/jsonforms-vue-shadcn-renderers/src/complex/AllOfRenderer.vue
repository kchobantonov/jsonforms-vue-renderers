<template>
  <Tabs
    v-if="input.control.value.visible"
    class="jsonforms-shadcn-categorization"
    :model-value="active"
    @update:model-value="active = String($event)"
  >
    <TabsList class="jsonforms-shadcn-tabs-list">
      <TabsTrigger
        v-for="(info, index) in infos"
        :key="'tab-' + index"
        :value="String(index)"
        class="jsonforms-shadcn-tab-trigger"
      >
        {{ info.label }}
      </TabsTrigger>
    </TabsList>
    <TabsContent v-for="(info, index) in infos" :key="'content-' + index" :value="String(index)">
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
    </TabsContent>
  </Tabs>
</template>

<script setup lang="ts">
import { combinatorRenderInfos } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsAllOfControl,
  type RendererProps,
} from '@jsonforms/vue';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@jsonforms-vue-shadcn-ui/tabs';
import { computed, ref } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsAllOfControl(props as RendererProps<ControlElement>);
const active = ref('0');
const infos = computed(() => combinatorRenderInfos(input.control, 'allOf'));
</script>

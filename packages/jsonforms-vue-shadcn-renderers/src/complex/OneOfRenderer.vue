<template>
  <TabsRoot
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
    <TabsContent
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
    </TabsContent>
  </TabsRoot>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, useJsonFormsOneOfControl, type RendererProps } from '@jsonforms/vue';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui';
import { computed, ref } from 'vue';
import { renderInfos } from './common';

const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsOneOfControl(props as RendererProps<ControlElement>);
const active = ref('0');
const infos = computed(() => renderInfos(input.control, 'oneOf'));
</script>

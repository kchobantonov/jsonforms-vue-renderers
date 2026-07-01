<template>
  <TabsRoot
    v-if="input.layout.value.visible"
    :model-value="active"
    :class="input.styles.categorization.root"
    v-bind="input.rekaProps('TabsRoot')"
    @update:model-value="active = String($event)"
  >
    <TabsList class="jsonforms-reka-tabs-list" v-bind="input.rekaProps('TabsList')">
      <TabsTrigger
        v-for="(element, index) in categories"
        :key="'tab-' + index"
        :value="String(index)"
        class="jsonforms-reka-tab-trigger"
        v-bind="input.rekaProps('TabsTrigger[' + index + ']')"
      >
        {{ element.label }}
      </TabsTrigger>
    </TabsList>
    <TabsContent
      v-for="(element, index) in categories"
      :key="'content-' + index"
      :value="String(index)"
      v-bind="input.rekaProps('TabsContent[' + index + ']')"
    >
      <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
    </TabsContent>
  </TabsRoot>
</template>

<script setup lang="ts">
import { type Categorization } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui';
import { computed, ref } from 'vue';
import { useRekaLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Categorization>());
const input = useRekaLayout(useJsonFormsLayout(props as RendererProps<Categorization>));
const categories = computed(() => (input.layout.value.uischema as Categorization).elements ?? []);
const active = ref('0');
</script>

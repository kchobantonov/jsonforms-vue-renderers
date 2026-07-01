<template>
  <TabsRoot
    v-if="input.layout.value.visible"
    :model-value="active"
    :class="input.styles.categorization.root"
    v-bind="input.arkProps('TabsRoot')"
    @value-change="active = String($event.value)"
  >
    <TabList class="jsonforms-ark-tabs-list" v-bind="input.arkProps('TabsList')">
      <TabTrigger
        v-for="(element, index) in categories"
        :key="'tab-' + index"
        :value="String(index)"
        class="jsonforms-ark-tab-trigger"
        v-bind="input.arkProps('TabsTrigger[' + index + ']')"
      >
        {{ element.label }}
      </TabTrigger>
    </TabList>
    <TabContent
      v-for="(element, index) in categories"
      :key="'content-' + index"
      :value="String(index)"
      v-bind="input.arkProps('TabsContent[' + index + ']')"
    >
      <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
    </TabContent>
  </TabsRoot>
</template>

<script setup lang="ts">
import { type Categorization } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { TabContent, TabList, TabsRoot, TabTrigger } from '@ark-ui/vue/tabs';
import { computed, ref } from 'vue';
import { useArkLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Categorization>());
const input = useArkLayout(useJsonFormsLayout(props as RendererProps<Categorization>));
const categories = computed(() => (input.layout.value.uischema as Categorization).elements ?? []);
const active = ref('0');
</script>

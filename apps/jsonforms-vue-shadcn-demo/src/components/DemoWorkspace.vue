<template>
  <section class="workspace" :data-form-only="formOnly || undefined">
    <header v-if="showWorkspace" class="workspace-title"><h1>{{ title }}</h1></header>
    <Tabs
      :model-value="visibleTab"
      :dir="rtl ? 'rtl' : 'ltr'"
      class="demo-tabs"
      @update:model-value="visibleTab = String($event)"
    >
      <TabsList v-show="showWorkspace" class="tabs-list" aria-label="Example workspace">
        <DemoWorkspaceTab :show-data="showData" :validation="validation" />
        <TabsTrigger v-for="tab in tabs" :key="tab.key" :value="tab.key">{{
          tab.label
        }}</TabsTrigger>
      </TabsList>
      <TabsContent v-show="visibleTab === 'demo'" value="demo" force-mount>
        <DemoDataSplitter :show-data="showData" :rtl="rtl">
          <slot name="demo" />
          <template #data><slot name="editor" :tab="{ key: 'data', label: 'Data' }" /></template>
        </DemoDataSplitter>
      </TabsContent>
      <TabsContent
        v-for="tab in tabs"
        v-show="visibleTab === tab.key"
        :key="tab.key"
        :value="tab.key"
        force-mount
      >
        <slot name="editor" :tab="tab" />
      </TabsContent>
    </Tabs>
  </section>
</template>

<script setup lang="ts">
import {
  useVisibleDemoTab,
  type DemoWorkspaceProps,
  type DemoWorkspaceSlots,
} from '@chobantonov/jsonforms-vue-demo-common';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@jsonforms-vue-shadcn-ui/tabs';
import { computed } from 'vue';
import DemoDataSplitter from './DemoDataSplitter.vue';
import DemoWorkspaceTab from './DemoWorkspaceTab.vue';

const props = defineProps<DemoWorkspaceProps>();
defineSlots<DemoWorkspaceSlots>();
const activeTab = defineModel<string>({ required: true });
const visibleTab = useVisibleDemoTab(activeTab, () => props.formOnly === true);
const showWorkspace = computed(() => !props.formOnly);
const showData = computed(() => showWorkspace.value && props.layout === 'demo-and-data');
</script>

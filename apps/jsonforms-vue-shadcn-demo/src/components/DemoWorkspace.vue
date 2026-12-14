<template>
  <Tabs
    :model-value="activeTab"
    :dir="rtl ? 'rtl' : 'ltr'"
    class="demo-tabs"
    @update:model-value="activeTab = String($event)"
  >
    <TabsList class="tabs-list" aria-label="Example workspace">
      <Tooltip>
        <TooltipTrigger>
          <TabsTrigger value="demo">
            {{ layout === 'demo-and-data' ? 'Demo and Data' : 'Demo' }}
            <span
              v-if="errorCount"
              class="demo-tab-validation"
              :aria-label="`${errorCount} validation errors`"
            >
              <CircleAlertIcon aria-hidden="true" />
              <span class="demo-tab-validation-badge" aria-hidden="true">{{ errorCount }}</span>
            </span>
          </TabsTrigger>
        </TooltipTrigger>
        <TooltipContent v-if="errorCount">
          <div class="demo-validation-tooltip">
            <strong>Validation Errors</strong>
            <span v-for="(message, index) in messages" :key="index">{{ message }}</span>
          </div>
        </TooltipContent>
      </Tooltip>
      <TabsTrigger v-for="tab in tabs" :key="tab.key" :value="tab.key">{{ tab.label }}</TabsTrigger>
    </TabsList>
    <TabsContent value="demo">
      <DemoDataSplitter v-if="layout === 'demo-and-data'" :rtl="rtl">
        <slot name="demo" />
        <template #data><slot name="editor" :tab="{ key: 'data', label: 'Data' }" /></template>
      </DemoDataSplitter>
      <div v-else class="panel demo-panel">
        <slot name="demo" />
      </div>
    </TabsContent>
    <TabsContent
      v-for="tab in tabs"
      v-show="activeTab === tab.key"
      :key="tab.key"
      :value="tab.key"
      force-mount
    >
      <slot name="editor" :tab="tab" />
    </TabsContent>
  </Tabs>
</template>

<script setup lang="ts">
import type { DemoEditorKind } from '@chobantonov/jsonforms-vue-demo-common';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@jsonforms-vue-shadcn-ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
import { CircleAlertIcon } from '@lucide/vue';
import DemoDataSplitter from './DemoDataSplitter.vue';

type EditorTab = { key: DemoEditorKind; label: string };
defineProps<{
  tabs: EditorTab[];
  layout: string;
  rtl: boolean;
  errorCount: number;
  messages: string[];
}>();
defineSlots<{
  demo(): void;
  editor(props: { tab: EditorTab }): void;
}>();
const activeTab = defineModel<string>({ required: true });
</script>

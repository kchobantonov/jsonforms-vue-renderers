<template>
  <section class="workspace" :data-form-only="formOnly || undefined">
    <header v-if="!formOnly" class="workspace-title"><h1>{{ title }}</h1></header>
    <Card class="workspace-card" :body-style="{ padding: 0 }">
      <Tabs v-model:active-key="visibleTab" class="demo-tabs">
        <TabPane key="demo">
          <template #tab>
            <span class="demo-tab-label">
              {{ layout === 'demo-and-data' ? 'Demo and Data' : 'Demo' }}
              <Tooltip v-if="validation.label" placement="bottom" :trigger="['hover', 'focus']">
                <template #title>
                  <DemoValidationDetails :validation="validation" />
                </template>
                <span
                  class="demo-tab-validation"
                  tabindex="0"
                  role="status"
                  :aria-label="validation.label"
                >
                  <Badge
                    v-if="validation.errorCount"
                    :count="validation.errorCount"
                    :overflow-count="Number.MAX_SAFE_INTEGER"
                    aria-hidden="true"
                  >
                    <ExclamationCircleOutlined />
                  </Badge>
                  <span v-if="validation.pending" aria-hidden="true">…</span>
                </span>
              </Tooltip>
            </span>
          </template>
          <DemoSplitter :show-data="!formOnly && layout === 'demo-and-data'" :rtl="rtl">
            <slot name="demo" />
            <template #data>
              <slot name="editor" :tab="{ key: 'data', label: 'Data' }" />
            </template>
          </DemoSplitter>
        </TabPane>
        <TabPane v-for="tab in tabs" :key="tab.key" :tab="tab.label">
          <slot name="editor" :tab="tab" />
        </TabPane>
      </Tabs>
    </Card>
  </section>
</template>

<script setup lang="ts">
import { ExclamationCircleOutlined } from '@ant-design/icons-vue';
import {
  DemoSplitter,
  DemoValidationDetails,
  useVisibleDemoTab,
  type DemoWorkspaceProps,
  type DemoWorkspaceSlots,
} from '@chobantonov/jsonforms-vue-demo-common';
import { Badge, Card, TabPane, Tabs, Tooltip } from 'ant-design-vue';

const props = defineProps<DemoWorkspaceProps>();
defineSlots<DemoWorkspaceSlots>();
const activeTab = defineModel<string>({ required: true });
const visibleTab = useVisibleDemoTab(activeTab, () => props.formOnly === true);
</script>

<style scoped>
[data-form-only] .demo-tabs :deep(> .ant-tabs-nav) {
  display: none;
}
</style>

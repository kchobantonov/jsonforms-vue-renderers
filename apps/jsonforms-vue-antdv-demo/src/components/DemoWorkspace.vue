<template>
  <Card class="workspace-card" :body-style="{ padding: 0 }">
    <Tabs v-model:active-key="activeTab" class="demo-tabs">
      <TabPane key="demo">
        <template #tab>
          <span class="demo-tab-label">
            {{ layout === 'demo-and-data' ? 'Demo and Data' : 'Demo' }}
            <Tooltip v-if="errorCount" placement="bottom">
              <template #title>
                <div class="demo-validation-tooltip">
                  <strong>Validation Errors</strong>
                  <span v-for="(message, index) in messages" :key="index">{{ message }}</span>
                </div>
              </template>
              <span
                class="demo-tab-validation"
                tabindex="0"
                :aria-label="`${errorCount} validation errors`"
              >
                <Badge
                  :count="errorCount"
                  :overflow-count="Number.MAX_SAFE_INTEGER"
                  aria-hidden="true"
                >
                  <ExclamationCircleOutlined />
                </Badge>
              </span>
            </Tooltip>
          </span>
        </template>
        <DemoSplitter v-if="layout === 'demo-and-data'" :rtl="rtl">
          <slot name="demo" />
          <template #data>
            <slot name="editor" :tab="{ key: 'data', label: 'Data' }" />
          </template>
        </DemoSplitter>
        <div v-else class="panel"><slot name="demo" /></div>
      </TabPane>
      <TabPane v-for="tab in tabs" :key="tab.key" :tab="tab.label">
        <slot name="editor" :tab="tab" />
      </TabPane>
    </Tabs>
  </Card>
</template>

<script setup lang="ts">
import { ExclamationCircleOutlined } from '@ant-design/icons-vue';
import {
  DemoSplitter,
  type DemoWorkspaceProps,
  type DemoWorkspaceSlots,
} from '@chobantonov/jsonforms-vue-demo-common';
import { Badge, Card, TabPane, Tabs, Tooltip } from 'ant-design-vue';

defineProps<DemoWorkspaceProps>();
defineSlots<DemoWorkspaceSlots>();
const activeTab = defineModel<string>({ required: true });
</script>

<template>
  <div class="editor-panel panel">
    <div class="editor-heading">
      <h2>{{ title }}</h2>
      <Space>
        <Tooltip :title="`Reload ${title}`">
          <Button :aria-label="`Reload ${title}`" @click="emit('reload')">
            <template #icon><ReloadOutlined aria-hidden="true" /></template>
          </Button>
        </Tooltip>
        <Tooltip :title="`Apply ${title}`">
          <Button type="primary" :aria-label="`Apply ${title}`" @click="emit('apply')">
            <template #icon><SaveOutlined aria-hidden="true" /></template>
          </Button>
        </Tooltip>
      </Space>
    </div>
    <MonacoEditor v-model="model" :dark="dark" />
  </div>
</template>

<script setup lang="ts">
import { ReloadOutlined, SaveOutlined } from '@ant-design/icons-vue';
import { MonacoEditor } from '@chobantonov/jsonforms-vue-demo-common';
import { Button, Space, Tooltip } from 'ant-design-vue';

defineProps<{ title: string; dark?: boolean }>();
const emit = defineEmits<{ reload: []; apply: [] }>();
const model = defineModel<string>({ required: true });
</script>

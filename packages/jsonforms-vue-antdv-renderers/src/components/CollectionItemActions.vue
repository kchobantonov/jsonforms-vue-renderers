<template>
  <Space size="small">
    <Button
      v-for="action in collection.itemActions(index, classes)"
      :key="action.key"
      size="small"
      :danger="action.key === 'remove'"
      :class="action.className"
      :disabled="action.disabled"
      :aria-label="action.label"
      :title="action.tooltip"
      @click="action.run"
    >
      <component :is="icons[action.key]" aria-hidden="true" />
    </Button>
  </Space>
</template>

<script setup lang="ts">
import type { useArrayItems } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button, Space } from 'ant-design-vue';
import { DeleteOutlined, DownOutlined, UpOutlined } from '@ant-design/icons-vue';

const icons = { up: UpOutlined, down: DownOutlined, remove: DeleteOutlined };

defineProps<{
  collection: ReturnType<typeof useArrayItems>;
  index: number;
  classes: { itemMoveUp?: string; itemMoveDown?: string; itemDelete?: string };
}>();
</script>

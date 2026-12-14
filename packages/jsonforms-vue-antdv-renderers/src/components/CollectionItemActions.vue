<template>
  <Space size="small">
    <Button
      v-if="collection.showSortButtons.value"
      size="small"
      :class="classes.itemMoveUp"
      :disabled="index === 0 || !collection.editable.value"
      :aria-label="collection.translations.value.upAriaLabel"
      :title="collection.translations.value.up"
      @click="collection.moveUp(index)"
      ><UpOutlined
    /></Button>
    <Button
      v-if="collection.showSortButtons.value"
      size="small"
      :class="classes.itemMoveDown"
      :disabled="index === collection.dataLength.value - 1 || !collection.editable.value"
      :aria-label="collection.translations.value.downAriaLabel"
      :title="collection.translations.value.down"
      @click="collection.moveDown(index)"
      ><DownOutlined
    /></Button>
    <Button
      danger
      size="small"
      :class="classes.itemDelete"
      :disabled="!collection.removal.canRemove([index])"
      :aria-label="collection.translations.value.removeAriaLabel"
      :title="collection.translations.value.removeTooltip"
      @click="collection.removal.requestRemoval([index], $event)"
      ><DeleteOutlined
    /></Button>
  </Space>
</template>

<script setup lang="ts">
import type { useArrayItems } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button, Space } from 'ant-design-vue';
import { DeleteOutlined, DownOutlined, UpOutlined } from '@ant-design/icons-vue';

defineProps<{
  collection: ReturnType<typeof useArrayItems>;
  index: number;
  classes: { itemMoveUp?: string; itemMoveDown?: string; itemDelete?: string };
}>();
</script>

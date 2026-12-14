<template>
  <div class="jsonforms-antdv-mixed-tree-title" :data-mixed-tree-root="root || undefined">
    <Input
      v-if="renaming"
      v-model:value="renameValue"
      class="jsonforms-antdv-mixed-rename-input"
      size="small"
      autofocus
      @click.stop
      @keydown.stop.enter="emit('commit-rename')"
      @keydown.stop.esc="emit('cancel-rename')"
      @blur="emit('commit-rename')"
    />
    <template v-else>
      <JsonTypeIcon
        v-if="node?.jsonType"
        class="jsonforms-antdv-mixed-tree-type"
        :type="node.jsonType"
      />
      <span class="jsonforms-antdv-mixed-tree-label">
        {{ node?.title ?? title }}
      </span>
    </template>

    <div class="jsonforms-antdv-mixed-tree-actions">
      <Tooltip v-if="root" :title="primitiveToggleLabel" :trigger="['hover', 'focus']">
        <Button
          type="text"
          size="small"
          shape="circle"
          :aria-label="primitiveToggleLabel"
          :aria-pressed="showPrimitives"
          @keydown.stop
          @click.stop="emit('toggle-primitives')"
        >
          <template #icon>
            <EyeOutlined v-if="showPrimitives" aria-hidden="true" />
            <EyeInvisibleOutlined v-else aria-hidden="true" />
          </template>
        </Button>
      </Tooltip>
      <Button
        v-if="node?.canRename"
        class="jsonforms-antdv-mixed-tree-action jsonforms-antdv-mixed-tree-secondary-action"
        size="small"
        type="text"
        shape="circle"
        aria-label="Rename"
        title="Rename"
        @click.stop="emit('start-rename')"
      >
        <MixedTreeIcon name="pencil" :size="12" />
      </Button>
      <Button
        v-if="node?.canDelete"
        class="jsonforms-antdv-mixed-tree-action jsonforms-antdv-mixed-tree-secondary-action"
        danger
        size="small"
        type="text"
        shape="circle"
        aria-label="Delete"
        title="Delete"
        @click.stop="emit('delete')"
      >
        <MixedTreeIcon name="trash" :size="12" />
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { EyeOutlined, EyeInvisibleOutlined } from '@ant-design/icons-vue';
import { JsonTypeIcon, MixedTreeIcon } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { MixedTreeNode } from '@chobantonov/jsonforms-vue-renderer-common';
import { Button, Input, Tooltip } from 'ant-design-vue';
import { computed } from 'vue';

const props = defineProps<{
  node?: MixedTreeNode;
  title: string;
  renaming: boolean;
  primitiveToggleLabel: string;
  showPrimitives: boolean;
}>();
const root = computed(() => props.node?.segments.length === 0);
const renameValue = defineModel<string>('renameValue', { required: true });
const emit = defineEmits<{
  'toggle-primitives': [];
  'start-rename': [];
  'commit-rename': [];
  'cancel-rename': [];
  delete: [];
}>();
</script>

<style scoped>
.jsonforms-antdv-mixed-tree-title {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 2rem;
  min-width: 0;
  width: 100%;
}

.jsonforms-antdv-mixed-tree-label {
  flex: 1 1 auto;
  min-width: 0;
  color: rgb(17 24 39);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.jsonforms-antdv-mixed-tree-type {
  flex: 0 0 auto;
  color: rgb(100 116 139);
  font-size: 0.75rem;
  font-weight: 650;
}

.jsonforms-antdv-mixed-tree-actions {
  display: flex;
  flex: 0 0 auto;
  gap: 0.25rem;
}

.jsonforms-antdv-mixed-tree-secondary-action {
  opacity: 0;
  transition: opacity 120ms ease;
}

.jsonforms-antdv-mixed-tree-title:hover .jsonforms-antdv-mixed-tree-secondary-action,
.jsonforms-antdv-mixed-tree-title:focus-within .jsonforms-antdv-mixed-tree-secondary-action {
  opacity: 1;
}

.jsonforms-antdv-mixed-rename-input {
  min-height: 1.9rem;
}
</style>

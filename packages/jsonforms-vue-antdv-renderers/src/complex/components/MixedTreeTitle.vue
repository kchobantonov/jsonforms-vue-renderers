<template>
  <div
    class="jsonforms-antdv-mixed-tree-title"
    role="treeitem"
    :aria-label="node.title || t('mixed.treeLabel', 'Value structure')"
    :aria-level="node.segments.length + 1"
    :aria-selected="selected"
    :aria-expanded="node.children?.length ? expanded : undefined"
    :data-mixed-tree-root="root || undefined"
  >
    <Input
      v-if="renaming"
      v-model:value="renameValue"
      class="jsonforms-antdv-mixed-rename-input"
      size="small"
      :aria-label="t('mixed.rename', 'Rename')"
      autofocus
      @click.stop
      @keydown.stop.enter="emit('commit-rename')"
      @keydown.stop.esc="emit('cancel-rename')"
      @blur="emit('commit-rename')"
    />
    <template v-else>
      <JsonTypeIcon
        v-if="node.jsonType"
        class="jsonforms-antdv-mixed-tree-type"
        :type="node.jsonType"
      />
      <span class="jsonforms-antdv-mixed-tree-label">
        {{ node.title }}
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
        v-if="node.canRename"
        class="jsonforms-antdv-mixed-tree-action jsonforms-antdv-mixed-tree-secondary-action"
        size="small"
        type="text"
        shape="circle"
        :aria-label="t('mixed.rename', 'Rename')"
        :title="t('mixed.rename', 'Rename')"
        @click.stop="emit('start-rename')"
      >
        <EditOutlined aria-hidden="true" />
      </Button>
      <Button
        v-if="node.canDelete"
        class="jsonforms-antdv-mixed-tree-action jsonforms-antdv-mixed-tree-secondary-action"
        danger
        size="small"
        type="text"
        shape="circle"
        :aria-label="t('mixed.delete', 'Delete')"
        :title="t('mixed.delete', 'Delete')"
        @click.stop="emit('delete')"
      >
        <DeleteOutlined aria-hidden="true" />
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
} from '@ant-design/icons-vue';
import { JsonTypeIcon } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { MixedTreeNode } from '@chobantonov/jsonforms-vue-renderer-common';
import { Button, Input, Tooltip, theme } from 'ant-design-vue';
import { computed } from 'vue';
import { useTranslator } from '@jsonforms/vue';

const props = defineProps<{
  node: MixedTreeNode;
  selected: boolean;
  expanded: boolean;
  renaming: boolean;
  primitiveToggleLabel: string;
  showPrimitives: boolean;
}>();
const root = computed(() => props.node.segments.length === 0);
const t = useTranslator();
const { token } = theme.useToken();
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
  color: v-bind('token.colorText');
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.jsonforms-antdv-mixed-tree-type {
  flex: 0 0 auto;
  color: v-bind('token.colorTextSecondary');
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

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
    <FormItem
      v-if="renaming"
      class="jsonforms-mixed-rename-field"
      :help="renameError"
      :validate-status="renameStatus"
    >
      <Input
        v-model:value="renameValue"
        class="jsonforms-antdv-mixed-rename-input"
        size="small"
        :aria-label="t('mixed.rename', 'Rename')"
        :aria-invalid="!!renameError"
        autofocus
        @click.stop
        v-on="renameInputEvents(node)"
      />
    </FormItem>
    <template v-else>
      <JsonTypeIcon
        v-if="node.jsonType"
        class="jsonforms-antdv-mixed-tree-type"
        :type="node.jsonType"
      />
      <span class="jsonforms-antdv-mixed-tree-label">
        {{ node.title }}
      </span>
      <PropertyNameIndicator :name="nodeName" :message="nameError" :tooltip="ActionTooltip" />
    </template>

    <div class="jsonforms-antdv-mixed-tree-actions">
      <ActionTooltip v-if="root" :label="primitiveToggleLabel">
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
      </ActionTooltip>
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
import ActionTooltip from '../../components/ActionTooltip.vue';
import { JsonTypeIcon, PropertyNameIndicator } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { MixedTreeNode, useMixedControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { Button, Form, Input, theme } from 'ant-design-vue';
import { computed } from 'vue';
import { useTranslator } from '@jsonforms/vue';

const props = defineProps<{
  renameInputEvents: ReturnType<typeof useMixedControl>['renameInputEvents'];
  node: MixedTreeNode;
  nameError?: string;
  renameError?: string;
  selected: boolean;
  expanded: boolean;
  renaming: boolean;
  primitiveToggleLabel: string;
  showPrimitives: boolean;
}>();
const FormItem = Form.Item;
const renameStatus = computed(() => (props.renameError ? 'error' : undefined));
const nodeName = computed(() => props.node.segments[props.node.segments.length - 1] ?? '');
const root = computed(() => props.node.segments.length === 0);
const t = useTranslator();
const { token } = theme.useToken();
const renameValue = defineModel<string>('renameValue', { required: true });
const emit = defineEmits<{
  'toggle-primitives': [];
  'start-rename': [];
  delete: [];
}>();
</script>

<style scoped>
.jsonforms-mixed-rename-field {
  flex: 1;
  min-inline-size: 0;
  margin-block-end: 0;
}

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

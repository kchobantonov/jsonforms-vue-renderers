<template>
  <div
    class="jsonforms-shadcn-mixed-tree-row"
    :class="{ active }"
    :style="{ paddingInlineStart: `${depth * 1.15}rem` }"
  >
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      class="jsonforms-shadcn-mixed-tree-expander"
      :disabled="!expandable || filterActive"
      :aria-label="`${opened ? 'Collapse' : 'Expand'} ${node.title}`"
      :aria-expanded="expandable ? filterActive || opened : undefined"
      @click="emit('toggle')"
    >
      <MixedTreeIcon
        v-if="expandable"
        name="chevron-right"
        :class="{
          'jsonforms-shadcn-mixed-tree-expander-open': filterActive || opened,
        }"
      />
    </Button>
    <Button
      v-if="!renaming"
      type="button"
      variant="ghost"
      class="jsonforms-shadcn-mixed-tree-label"
      @click="emit('select')"
    >
      <JsonTypeIcon class="jsonforms-shadcn-mixed-tree-type" :type="node.jsonType" />
      <span class="jsonforms-shadcn-mixed-tree-label-text">{{ node.title }}</span>
    </Button>
    <Input
      v-else
      v-model="renameValue"
      class="jsonforms-shadcn-input jsonforms-shadcn-mixed-rename-input"
      autofocus
      @keydown.enter="emit('commit-rename')"
      @keydown.esc="emit('cancel-rename')"
      @blur="emit('commit-rename')"
    />
    <div class="jsonforms-shadcn-mixed-tree-actions">
      <Button
        v-if="node.canRename"
        type="button"
        variant="ghost"
        size="icon-xs"
        class="jsonforms-shadcn-mixed-tree-action jsonforms-shadcn-mixed-tree-secondary-action"
        aria-label="Rename"
        title="Rename"
        @click.stop="emit('start-rename')"
      >
        <MixedTreeIcon name="pencil" :size="12" />
      </Button>
      <Button
        v-if="node.canDelete"
        type="button"
        variant="destructive"
        size="icon-xs"
        class="jsonforms-shadcn-mixed-tree-action jsonforms-shadcn-mixed-tree-secondary-action"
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
import { JsonTypeIcon, MixedTreeIcon } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { MixedTreeNode } from '@chobantonov/jsonforms-vue-renderer-common';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { computed } from 'vue';

const props = defineProps<{
  node: MixedTreeNode;
  depth: number;
  active: boolean;
  opened: boolean;
  filterActive: boolean;
  renaming: boolean;
}>();
const expandable = computed(() => !!props.node.children?.length);
const renameValue = defineModel<string>('renameValue', { required: true });
const emit = defineEmits<{
  toggle: [];
  select: [];
  'start-rename': [];
  'commit-rename': [];
  'cancel-rename': [];
  delete: [];
}>();
</script>

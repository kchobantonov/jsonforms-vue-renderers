<template>
  <TreeRoot
    v-slot="{ flattenItems }"
    v-model:expanded="expanded"
    as="div"
    :items="items"
    :get-key="itemKey"
    :get-children="itemChildren"
    :model-value="selectedItem"
  >
    <TreeItem
      v-for="item in flattenItems"
      :key="item._id"
      v-bind="item.bind"
      as="div"
      class="recursive-tree-item"
      :style="{ '--node-depth': item.level - 1 }"
      :aria-label="item.value.title"
      @select.prevent="emit('select', item._id)"
      @toggle="preventClickToggle"
    >
      <Button
        v-if="item.value.children"
        type="button"
        variant="ghost"
        size="icon-xs"
        :aria-label="
          expanded.includes(item._id) ? t('tree.collapse', 'Collapse') : t('tree.expand', 'Expand')
        "
        :aria-expanded="expanded.includes(item._id)"
        @click.stop="toggle(item._id)"
        @keydown.enter.stop
        @keydown.space.stop
      >
        <ChevronRightIcon
          :class="expanded.includes(item._id) ? 'expanded' : 'collapsed'"
          aria-hidden="true"
        />
      </Button>
      <slot :item="item.value" />
    </TreeItem>
  </TreeRoot>
</template>

<script setup lang="ts">
import type {
  RecursiveTreeItem,
  RecursiveTreeViewProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useTranslator } from '@jsonforms/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { ChevronRightIcon } from '@lucide/vue';
import { TreeItem, TreeRoot } from 'reka-ui';
import { computed } from 'vue';

const props = defineProps<RecursiveTreeViewProps>();
const expanded = defineModel<string[]>('expanded', { required: true });
const emit = defineEmits<{ select: [key: string] }>();
const t = useTranslator();
const itemKey = (item: RecursiveTreeItem) => item.key;
const itemChildren = (item: RecursiveTreeItem) => item.children;
const selectedItem = computed(() => ({ key: props.selectedKey }));

function toggle(key: string) {
  expanded.value = expanded.value.includes(key)
    ? expanded.value.filter((value) => value !== key)
    : [...expanded.value, key];
}

function preventClickToggle(event: CustomEvent<{ originalEvent: Event }>) {
  if (event.detail.originalEvent.type === 'click') event.preventDefault();
}
</script>

<style scoped>
.recursive-tree-item {
  display: flex;
  align-items: flex-start;
  padding-inline-start: min(calc(var(--node-depth) * 0.75rem), 30%);
}
.expanded {
  transform: rotate(90deg);
}
.collapsed:dir(rtl) {
  transform: scaleX(-1);
}
</style>

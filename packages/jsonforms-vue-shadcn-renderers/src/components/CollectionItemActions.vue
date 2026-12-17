<template>
  <div :class="actionClass">
    <Button
      v-for="action in collection.itemActions(index, classes)"
      :key="action.key"
      type="button"
      size="icon-xs"
      :variant="action.key === 'remove' ? 'destructive' : 'outline'"
      :class="action.className"
      :disabled="action.disabled"
      :aria-label="action.label"
      :title="action.tooltip"
      @click="action.run"
    >
      <component :is="icons[action.key]" aria-hidden="true" />
    </Button>
  </div>
</template>

<script setup lang="ts">
import type { useArrayItems } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { ChevronDownIcon, ChevronUpIcon, Trash2Icon } from '@lucide/vue';

const icons = { up: ChevronUpIcon, down: ChevronDownIcon, remove: Trash2Icon };

defineProps<{
  collection: ReturnType<typeof useArrayItems>;
  index: number;
  classes: { itemMoveUp?: string; itemMoveDown?: string; itemDelete?: string };
  actionClass: string;
}>();
</script>

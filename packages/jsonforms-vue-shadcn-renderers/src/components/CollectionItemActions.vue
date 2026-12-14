<template>
  <div :class="actionClass">
    <Button
      v-if="collection.showSortButtons.value"
      type="button"
      variant="outline"
      size="icon-xs"
      :class="classes.itemMoveUp"
      :disabled="index === 0 || !collection.editable.value"
      :aria-label="collection.translations.value.upAriaLabel"
      :title="collection.translations.value.up"
      @click="collection.moveUp(index)"
      ><ChevronUpIcon aria-hidden="true"
    /></Button>
    <Button
      v-if="collection.showSortButtons.value"
      type="button"
      variant="outline"
      size="icon-xs"
      :class="classes.itemMoveDown"
      :disabled="index === collection.dataLength.value - 1 || !collection.editable.value"
      :aria-label="collection.translations.value.downAriaLabel"
      :title="collection.translations.value.down"
      @click="collection.moveDown(index)"
      ><ChevronDownIcon aria-hidden="true"
    /></Button>
    <Button
      type="button"
      variant="destructive"
      size="icon-xs"
      :class="classes.itemDelete"
      :disabled="!collection.removal.canRemove([index])"
      :aria-label="collection.translations.value.removeAriaLabel"
      :title="collection.translations.value.removeTooltip"
      @click="collection.removal.requestRemoval([index], $event)"
      ><Trash2Icon aria-hidden="true"
    /></Button>
  </div>
</template>

<script setup lang="ts">
import type { useArrayItems } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { ChevronDownIcon, ChevronUpIcon, Trash2Icon } from '@lucide/vue';

defineProps<{
  collection: ReturnType<typeof useArrayItems>;
  index: number;
  classes: { itemMoveUp?: string; itemMoveDown?: string; itemDelete?: string };
  actionClass: string;
}>();
</script>

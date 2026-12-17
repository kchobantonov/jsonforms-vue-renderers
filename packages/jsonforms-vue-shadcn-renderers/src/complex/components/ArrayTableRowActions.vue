<template>
  <div class="jsonforms-shadcn-array-actions">
    <RowDetailActions :buttons="detailButtons" :state="table.detail" :index="index" />
    <template v-if="table.editable.value">
      <Button
        v-if="showSortButtons"
        type="button"
        variant="outline"
        size="icon-xs"
        :disabled="index === 0"
        :aria-label="table.translations.value.upAriaLabel"
        :title="table.translations.value.up"
        @click="table.moveUp(index)"
      >
        <ChevronUpIcon aria-hidden="true" />
      </Button>
      <Button
        v-if="showSortButtons"
        type="button"
        variant="outline"
        size="icon-xs"
        :disabled="index === table.dataLength.value - 1"
        :aria-label="table.translations.value.downAriaLabel"
        :title="table.translations.value.down"
        @click="table.moveDown(index)"
      >
        <ChevronDownIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="destructive"
        size="icon-xs"
        v-bind="
          arrayRemoveButtonProps(
            table.translations.value,
            !table.removal.canRemove([index]),
            removeButtonProps,
          )
        "
        @click="table.remove(index, $event)"
      >
        <Trash2Icon aria-hidden="true" />
      </Button>
    </template>
  </div>
</template>

<script setup lang="ts">
import { RowDetailActions } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  arrayRemoveButtonProps,
  type useArrayTableControl,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { detailButtons } from '../../components/rowDetailButtons';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { ChevronDownIcon, ChevronUpIcon, Trash2Icon } from '@lucide/vue';

defineProps<{
  table: ReturnType<typeof useArrayTableControl>;
  index: number;
  showSortButtons: boolean;
  removeButtonProps?: Record<string, unknown>;
}>();
</script>

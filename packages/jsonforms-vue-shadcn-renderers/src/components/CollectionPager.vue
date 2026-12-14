<template>
  <SharedCollectionPager v-bind="$props" :button="buttons">
    <template #size-control="{ label, value, sizes, change }">
      <NativeSelect :aria-label="label" :value="value" @change="selectSize($event, value, change)">
        <option v-for="size in sizes" :key="size" :value="size">{{ size }}</option>
      </NativeSelect>
    </template>
  </SharedCollectionPager>
</template>

<script setup lang="ts">
import {
  AdditionalPropertiesPager as SharedCollectionPager,
  type CollectionPagerProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { NativeSelect } from '@jsonforms-vue-shadcn-ui/native-select';

defineProps<CollectionPagerProps>();
const buttons = { component: Button, props: { type: 'button', variant: 'outline', size: 'sm' } };

function selectSize(event: Event, current: number, change: (size: number) => void) {
  const select = event.target as HTMLSelectElement;
  const size = Number(select.value);
  select.value = String(current);
  change(size);
}
</script>

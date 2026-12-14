<template>
  <CollectionPager
    v-bind="model.pagerProps.value"
    :button="buttons"
    @page="model.goToPage"
    @size="model.changePageSize"
    @issue="model.revealIssue"
  >
    <template #size-control="{ label, value, sizes, change }">
      <NativeSelect :aria-label="label" :value="value" @change="selectSize($event, value, change)">
        <option v-for="size in sizes" :key="size" :value="size">{{ size }}</option>
      </NativeSelect>
    </template>
  </CollectionPager>
</template>

<script setup lang="ts">
import {
  AdditionalPropertiesPager as CollectionPager,
  type useArrayItems,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { NativeSelect } from '@jsonforms-vue-shadcn-ui/native-select';

defineProps<{ model: ReturnType<typeof useArrayItems> }>();
const buttons = { component: Button, props: { type: 'button', variant: 'outline', size: 'sm' } };

function selectSize(event: Event, current: number, change: (size: number) => void) {
  const select = event.target as HTMLSelectElement;
  const size = Number(select.value);
  select.value = String(current);
  change(size);
}
</script>

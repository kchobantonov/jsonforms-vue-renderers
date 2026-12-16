<template>
  <SharedCollectionPager v-bind="$props" :button="buttons">
    <template #size-control="{ label, value, sizes, change }">
      <NativeSelect :aria-label="label" :value="value" @change="selectSize($event, value, change)">
        <option v-for="size in sizes" :key="size" :value="size">{{ size }}</option>
      </NativeSelect>
    </template>
    <template #page-navigation="{ previousLabel, nextLabel, pageLabel, change }">
      <PaginationRoot
        as="div"
        class="pagination"
        :page="page + 1"
        :total="pageCount"
        :items-per-page="1"
        :sibling-count="1"
        @update:page="change($event - 1)"
      >
        <PaginationPrev as-child>
          <Button v-bind="buttons.props" :aria-label="previousLabel">{{ previousLabel }}</Button>
        </PaginationPrev>
        <PaginationList v-slot="{ items }" class="pagination">
          <template v-for="(item, index) in items" :key="item.type === 'page' ? item.value : index">
            <PaginationListItem v-if="item.type === 'page'" :value="item.value" as-child>
              <Button
                type="button"
                size="icon-xs"
                :variant="item.value === page + 1 ? 'default' : 'outline'"
                :aria-label="pageLabel(item.value)"
              >
                {{ item.value }}
              </Button>
            </PaginationListItem>
            <PaginationEllipsis v-else aria-hidden="true" />
          </template>
        </PaginationList>
        <PaginationNext as-child>
          <Button v-bind="buttons.props" :aria-label="nextLabel">{{ nextLabel }}</Button>
        </PaginationNext>
      </PaginationRoot>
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
import {
  PaginationEllipsis,
  PaginationList,
  PaginationListItem,
  PaginationNext,
  PaginationPrev,
  PaginationRoot,
} from 'reka-ui';

defineProps<CollectionPagerProps>();
const buttons = {
  component: Button,
  props: { type: 'button', variant: 'outline', size: 'sm' } as const,
};

function selectSize(event: Event, current: number, change: (size: number) => void) {
  const select = event.target as HTMLSelectElement;
  const size = Number(select.value);
  select.value = String(current);
  change(size);
}
</script>

<style scoped>
.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
}
</style>

<template>
  <footer v-if="showFooter" class="jsonforms-collection-pager">
    <nav :aria-label="t('collection.pagination', 'Pagination')">
      <slot
        v-if="showSize"
        name="size-control"
        :label="t('collection.pageSize', 'Items per page')"
        :value="pageSize"
        :sizes="pageSizes"
        :change="changeSize"
      >
        <label>
          {{ t('collection.pageSize', 'Items per page') }}
          <select :value="pageSize" @change="selectSize">
            <option v-for="size in pageSizes" :key="size" :value="size">{{ size }}</option>
          </select>
        </label>
      </slot>
      <template v-if="pageCount > 1 || (showNavigationWithSize && showSize)">
        <slot
          name="page-navigation"
          :previous-label="previousLabel"
          :next-label="nextLabel"
          :page-label="pageLabel"
          :change="changePage"
        >
          <component
            :is="button?.component ?? 'button'"
            v-bind="buttonAttrs"
            :disabled="page === 0"
            @click="changePage(page - 1)"
          >
            {{ previousLabel }}
          </component>
          <component
            :is="button?.component ?? 'button'"
            v-bind="buttonAttrs"
            :disabled="page + 1 >= pageCount"
            @click="changePage(page + 1)"
          >
            {{ nextLabel }}
          </component>
        </slot>
        <span aria-live="polite">{{ pageLabel(page + 1) }}</span>
      </template>
      <component
        :is="button?.component ?? 'button'"
        v-bind="buttonAttrs"
        v-for="issue in issues"
        :key="issue.page"
        @click="$emit('issue', issue.name)"
      >
        {{ issueLabel(issue) }}
      </component>
    </nav>
  </footer>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, type Component } from 'vue';
import type {
  CollectionPageIssue,
  CollectionPagerProps,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<
  CollectionPagerProps & {
    button?: { component: Component; props: Record<string, unknown> };
    showNavigationWithSize?: boolean;
  }
>();
const buttonAttrs = computed(() => props.button?.props ?? { type: 'button' });
const emit = defineEmits<{ page: [value: number]; size: [value: number]; issue: [name: string] }>();
const t = useTranslator();
const previousLabel = computed(() => t.value('collection.previous', 'Previous page'));
const nextLabel = computed(() => t.value('collection.next', 'Next page'));
const showSize = computed(() => props.pageSizes.length > 1 && props.total > props.pageSizes[0]);

const showFooter = computed(() => props.pageCount > 1 || showSize.value || props.issues.length > 0);
function pageLabel(current: number | string) {
  const pages = props.pageCount;
  return t.value('collection.page', `Page ${current} of ${pages}`, { current, pages });
}

function issueLabel({ page, count }: CollectionPageIssue) {
  if (page < 0)
    return t.value('collection.filteredErrors', 'Go to first filtered error', { count });
  const number = page + 1;
  return t.value(
    'collection.errorPage',
    `Page ${number}: ${count} ${count === 1 ? 'error' : 'errors'}`,
    { page: number, count },
  );
}

function selectSize(event: Event) {
  const select = event.target as HTMLSelectElement;
  const size = Number(select.value);
  // Reflect the accepted size when an editor blocks navigation.
  select.value = String(props.pageSize);
  changeSize(size);
}

function changeSize(size: number) {
  emit('size', size);
}

function changePage(page: number) {
  emit('page', page);
}
</script>

<style src="./collectionPager.css"></style>

<template>
  <footer v-if="showFooter" class="jsonforms-collection-pager">
    <nav :aria-label="t('collection.pagination', 'Pagination')">
      <label v-if="showSize">
        {{ t('collection.pageSize', 'Items per page') }}
        <select :value="pageSize" @change="selectSize">
          <option v-for="size in pageSizes" :key="size" :value="size">{{ size }}</option>
        </select>
      </label>
      <template v-if="pageCount > 1">
        <button type="button" :disabled="page === 0" @click="$emit('page', page - 1)">
          {{ t('collection.previous', 'Previous page') }}
        </button>
        <span aria-live="polite">
          {{
            t('collection.page', `Page ${page + 1} of ${pageCount}`, {
              current: page + 1,
              pages: pageCount,
            })
          }}
        </span>
        <button type="button" :disabled="page + 1 >= pageCount" @click="$emit('page', page + 1)">
          {{ t('collection.next', 'Next page') }}
        </button>
      </template>
      <button
        v-for="issue in issues"
        :key="issue.page"
        type="button"
        @click="$emit('issue', issue.name)"
      >
        {{ issueLabel(issue) }}
      </button>
    </nav>
  </footer>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';
import type {
  CollectionPageIssue,
  CollectionPagerProps,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<CollectionPagerProps>();
const emit = defineEmits<{ page: [value: number]; size: [value: number]; issue: [name: string] }>();
const t = useTranslator();
const showSize = computed(() => props.pageSizes.length > 1 && props.total > props.pageSizes[0]);

const showFooter = computed(() => props.pageCount > 1 || showSize.value || props.issues.length > 0);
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
  emit('size', size);
}
</script>

<style src="./collectionPager.css"></style>

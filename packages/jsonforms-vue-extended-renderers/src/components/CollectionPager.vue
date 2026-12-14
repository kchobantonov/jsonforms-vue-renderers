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
      <template v-if="pageCount > 1">
        <component
          :is="button?.component ?? 'button'"
          v-bind="buttonAttrs"
          :disabled="page === 0"
          @click="$emit('page', page - 1)"
        >
          {{ t('collection.previous', 'Previous page') }}
        </component>
        <span aria-live="polite">
          {{
            t('collection.page', `Page ${page + 1} of ${pageCount}`, {
              current: page + 1,
              pages: pageCount,
            })
          }}
        </span>
        <component
          :is="button?.component ?? 'button'"
          v-bind="buttonAttrs"
          :disabled="page + 1 >= pageCount"
          @click="$emit('page', page + 1)"
        >
          {{ t('collection.next', 'Next page') }}
        </component>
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
  }
>();
const buttonAttrs = computed(() => props.button?.props ?? { type: 'button' });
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
  changeSize(size);
}

function changeSize(size: number) {
  emit('size', size);
}
</script>

<style src="./collectionPager.css"></style>

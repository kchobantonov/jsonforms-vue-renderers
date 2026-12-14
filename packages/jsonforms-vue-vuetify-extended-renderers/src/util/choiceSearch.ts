import { useChoiceSearch } from '@chobantonov/jsonforms-vue-renderer-common';
import { computed } from 'vue';

export function useVuetifyChoiceSearch() {
  const { empty, matches } = useChoiceSearch();
  return computed(() => ({ customFilter: matches, noDataText: empty.value }));
}

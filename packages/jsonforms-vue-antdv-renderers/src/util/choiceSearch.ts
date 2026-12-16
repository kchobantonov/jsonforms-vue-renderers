import { useChoiceSearch } from '@chobantonov/jsonforms-vue-renderer-common';

export function useAntdvChoiceSearch() {
  const { empty, matches } = useChoiceSearch();
  return {
    empty,
    filterOption: (query: string, option?: { label?: string }) => matches(option?.label, query),
  };
}

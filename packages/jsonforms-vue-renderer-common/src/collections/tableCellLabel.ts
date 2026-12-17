import { inject, provide, type InjectionKey } from 'vue';

const TableCellLabel: InjectionKey<() => string | undefined> = Symbol('Table cell label');

export function provideTableCellLabel(label: () => string | undefined) {
  provide(TableCellLabel, () => label()?.trim() || undefined);
}

export function useTableCellLabel() {
  return inject(TableCellLabel, () => undefined);
}

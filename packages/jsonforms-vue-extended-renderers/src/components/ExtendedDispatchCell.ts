import {
  UPDATE_DATA,
  isInherentlyReadonly,
  resolveData,
  type ControlElement,
  type CoreActions,
} from '@jsonforms/core';
import {
  DispatchCell,
  rendererProps,
  useJsonForms,
  useJsonFormsDispatchCell,
} from '@jsonforms/vue';
import { computed, defineComponent, inject, provide } from 'vue';
import {
  MixedTreeValueScope,
  retainMixedTreeValueOnUpdate,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useArrayCellEditScope } from '../util/useArrayCellEditScope';

function isArrayItem(data: unknown, path: string) {
  if (!path) return false;
  const segments = path.split('.');
  const index = segments.pop()!;
  return /^(0|[1-9]\d*)$/.test(index) && Array.isArray(resolveData(data, segments.join('.')));
}

/** Preserve the slot when the cell edits an array item directly. */
export const ExtendedDispatchCell = defineComponent({
  name: 'ExtendedDispatchCell',
  extends: DispatchCell,
  props: { ...rendererProps<ControlElement>(), arrayItemPath: String },
  setup(props) {
    const input = useJsonFormsDispatchCell(props);
    const form = useJsonForms();
    const dispatch = useArrayCellEditScope(() => props.arrayItemPath);
    const inherited = inject(MixedTreeValueScope, undefined);
    const path = computed(() => props.path ?? '');
    const retainsSlot = computed(() => isArrayItem(form.core?.data, path.value));
    provide(MixedTreeValueScope, () => {
      const schema = form.core?.schema;
      return retainsSlot.value && schema ? { path: path.value, schema } : inherited?.();
    });
    provide('dispatch', (action: CoreActions) => {
      dispatch(
        retainsSlot.value && action.type === UPDATE_DATA && action.path === path.value
          ? retainMixedTreeValueOnUpdate(action, props.schema?.type)
          : action,
      );
    });
    const readonlySlot = computed(
      () =>
        retainsSlot.value &&
        isInherentlyReadonly(
          { jsonforms: form },
          props,
          props.uischema,
          props.schema,
          form.core?.data,
          input.cell.value.config,
        ),
    );
    return {
      ...input,
      cell: computed(() => ({
        ...input.cell.value,
        readonly: input.cell.value.readonly || readonlySlot.value,
      })),
    };
  },
});

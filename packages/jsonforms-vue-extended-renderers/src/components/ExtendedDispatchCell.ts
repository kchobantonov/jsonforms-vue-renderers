import {
  UPDATE_DATA,
  isInherentlyReadonly,
  resolveData,
  type ControlElement,
  type CoreActions,
  type JsonSchema,
} from '@jsonforms/core';
import {
  DispatchCell,
  rendererProps,
  useJsonForms,
  useJsonFormsDispatchCell,
} from '@jsonforms/vue';
import { computed, defineComponent, inject, provide, type PropType } from 'vue';
import {
  MixedTreeValueScope,
  provideTableCellLabel,
  retainMixedTreeValueOnUpdate,
  schemaIsReadonly,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useArrayCellEditScope } from '../util/useArrayCellEditScope';
import { AuthoredCellSchema } from '../util/authoredCellSchema';
import { scalarReferenceComposition } from '../util/scalarComposition';
import { scalarCompositionCellEntry } from './ScalarCompositionCell.entry';

function isArrayItem(data: unknown, path: string) {
  if (!path) return false;
  const segments = path.split('.');
  const index = segments.pop()!;
  return /^(0|[1-9]\d*)$/.test(index) && Array.isArray(resolveData(data, segments.join('.')));
}

/** Resolve cell permissions and preserve slots edited as whole array items. */
export const ExtendedDispatchCell = defineComponent({
  name: 'ExtendedDispatchCell',
  extends: DispatchCell,
  props: {
    ...rendererProps<ControlElement>(),
    arrayItemPath: String,
    tableCellLabel: String,
    authoredSchema: Object as PropType<JsonSchema>,
  },
  setup(props) {
    if (props.tableCellLabel !== undefined) provideTableCellLabel(() => props.tableCellLabel);
    const input = useJsonFormsDispatchCell(props);
    const form = useJsonForms();
    const dispatch = useArrayCellEditScope(() => props.arrayItemPath);
    const inherited = inject(MixedTreeValueScope, undefined);
    const path = computed(() => props.path ?? '');
    provide(AuthoredCellSchema, () => {
      if (props.authoredSchema) return { path: path.value, schema: props.authoredSchema };
    });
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
    const permissionSchema = computed(() => {
      const { schema, rootSchema } = input.cell.value;
      const authored = props.authoredSchema ?? schema;
      return schemaIsReadonly(authored, rootSchema, form.core?.ajv)
        ? { ...schema, readOnly: true }
        : schema;
    });
    const scalarSchema = computed(() => {
      const { schema, rootSchema, uischema, config } = input.cell.value;
      const candidate = scalarReferenceComposition(
        schema,
        props.authoredSchema,
        form.core?.ajv?.opts.ignoreKeywordsWithRef,
      );
      return candidate !== schema &&
        scalarCompositionCellEntry.tester(uischema, candidate, { rootSchema, config }) >= 0
        ? candidate
        : schema;
    });
    return {
      ...input,
      cell: computed(() => ({
        ...input.cell.value,
        schema: scalarSchema.value,
        readonly: isInherentlyReadonly(
          { jsonforms: form },
          props,
          props.uischema,
          permissionSchema.value,
          form.core?.data,
          form.config,
        ),
      })),
    };
  },
});

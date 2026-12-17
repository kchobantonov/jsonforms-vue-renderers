import {
  DispatchRenderer,
  rendererProps,
  useJsonForms,
  useJsonFormsRenderer,
} from '@jsonforms/vue';
import {
  authoredReferenceSchema,
  provideTableCellLabel,
  schemaIsReadonly,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, defineComponent, provide } from 'vue';
import { useArrayCellEditScope } from '../util/useArrayCellEditScope';

/** Keep Vue JSON Forms' dispatch and pass on the inherited read-only prop. */
export const ExtendedDispatchRenderer = defineComponent({
  name: 'ExtendedDispatchRenderer',
  extends: DispatchRenderer,
  props: { ...rendererProps(), arrayItemPath: String, tableCellLabel: String },
  setup(props) {
    if (props.tableCellLabel !== undefined) provideTableCellLabel(() => props.tableCellLabel);
    const input = useJsonFormsRenderer(props);
    const form = useJsonForms();
    const readonly = computed(() => {
      if (props.readonly) return true;
      const authored = authoredReferenceSchema(props.schema, props.uischema);
      return authored
        ? schemaIsReadonly(authored, input.rootSchema.value, form.core?.ajv)
        : props.readonly;
    });
    if (props.arrayItemPath !== undefined) {
      provide(
        'dispatch',
        useArrayCellEditScope(() => props.arrayItemPath),
      );
    }
    return {
      ...input,
      renderer: computed(() => ({ ...input.renderer.value, readonly: readonly.value })),
    };
  },
});

import { DispatchRenderer, rendererProps, useJsonFormsRenderer } from '@jsonforms/vue';
import { computed, defineComponent, provide } from 'vue';
import { useArrayCellEditScope } from '../util/useArrayCellEditScope';

/** Keep Vue JSON Forms' dispatch and pass on the inherited read-only prop. */
export const ExtendedDispatchRenderer = defineComponent({
  name: 'ExtendedDispatchRenderer',
  extends: DispatchRenderer,
  props: { ...rendererProps(), arrayItemPath: String },
  setup(props) {
    const input = useJsonFormsRenderer(props);
    if (props.arrayItemPath !== undefined) {
      provide(
        'dispatch',
        useArrayCellEditScope(() => props.arrayItemPath),
      );
    }
    return {
      ...input,
      renderer: computed(() => ({ ...input.renderer.value, readonly: props.readonly })),
    };
  },
});

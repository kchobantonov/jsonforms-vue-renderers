import { DispatchRenderer, rendererProps, useJsonFormsRenderer } from '@jsonforms/vue';
import { computed, defineComponent } from 'vue';

/** Keep Vue JSON Forms' dispatch and pass on the inherited read-only prop. */
export const ExtendedDispatchRenderer = defineComponent({
  name: 'ExtendedDispatchRenderer',
  extends: DispatchRenderer,
  props: rendererProps(),
  setup(props) {
    const input = useJsonFormsRenderer(props);
    return {
      ...input,
      renderer: computed(() => ({ ...input.renderer.value, readonly: props.readonly })),
    };
  },
});

import {
  ObjectDetailDispatch,
  useObjectDetail,
  withRecursiveObject,
  type RecursiveObjectButton,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { ObjectRenderer } from '@jsonforms/vue-vuetify';
import type { UISchemaElement } from '@jsonforms/core';
import { h, type Component, type SetupContext } from 'vue';
import { VBtn } from 'vuetify/components';
import ObjectDetailFrame from '../components/ObjectDetailFrame.vue';
import AdditionalProperties from './AdditionalProperties.vue';

type Detail = ReturnType<typeof useObjectDetail>;
const upstreamSetup = ObjectRenderer.setup!;

function nestedDetail(
  detail: UISchemaElement,
  nested: { level: number; parentElement?: string | false },
) {
  if (nested.level === 0) return detail;
  return {
    ...detail,
    options: {
      bare: true,
      alignLeft: nested.level >= 4 || nested.parentElement === 'array',
      ...detail.options,
    },
  };
}

// Retain the upstream bindings, component tree, and nesting behavior.
const renderer: Component = {
  ...ObjectRenderer,
  components: {
    ...ObjectRenderer.components,
    DispatchRenderer: ObjectDetailDispatch,
  },
  setup(props: Parameters<typeof upstreamSetup>[0], context: SetupContext) {
    const upstream = upstreamSetup(props, context);
    const allowAdditionalPropertiesIfMissing = () =>
      upstream.appliedOptions.value.allowAdditionalPropertiesIfMissing;
    const object = useObjectDetail(upstream.control, {
      frame: ObjectDetailFrame,
      allowAdditionalPropertiesIfMissing,
      additional: (show, embedded) =>
        show(allowAdditionalPropertiesIfMissing())
          ? h(AdditionalProperties, { input: upstream.input, embedded })
          : undefined,
    });
    return { ...upstream, object };
  },
  computed: {
    ...ObjectRenderer.computed,
    showAdditionalProperties: () => false,
    detailUiSchema(this: { object: Detail; nested: { level: number; parentElement?: string } }) {
      return nestedDetail(this.object.detail.value, this.nested);
    },
  },
};

export const recursiveObjectButton: RecursiveObjectButton = {
  component: VBtn,
  props: { type: 'button', variant: 'outlined', size: 'small' },
};
export default withRecursiveObject(renderer, recursiveObjectButton);

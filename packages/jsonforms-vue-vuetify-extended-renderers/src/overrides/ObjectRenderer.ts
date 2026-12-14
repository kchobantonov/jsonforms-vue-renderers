import {
  ExtendedDispatchRenderer,
  useObjectDetail,
  withRecursiveObject,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { ObjectRenderer } from '@jsonforms/vue-vuetify';
import type { UISchemaElement } from '@jsonforms/core';
import type { Component, SetupContext } from 'vue';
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
      ...detail.options,
      bare: true,
      alignLeft: nested.level >= 4 || nested.parentElement === 'array',
    },
  };
}

// Retain the upstream bindings, component tree, and nesting behavior.
const renderer: Component = {
  ...ObjectRenderer,
  components: {
    ...ObjectRenderer.components,
    AdditionalProperties,
    DispatchRenderer: ExtendedDispatchRenderer,
  },
  setup(props: Parameters<typeof upstreamSetup>[0], context: SetupContext) {
    const upstream = upstreamSetup(props, context);
    return { ...upstream, object: useObjectDetail(upstream.control) };
  },
  computed: {
    ...ObjectRenderer.computed,
    showAdditionalProperties(this: {
      object: Detail;
      appliedOptions: { allowAdditionalPropertiesIfMissing?: boolean };
    }) {
      return this.object.showAdditional(this.appliedOptions.allowAdditionalPropertiesIfMissing);
    },
    detailUiSchema(this: { object: Detail; nested: { level: number; parentElement?: string } }) {
      return nestedDetail(this.object.detail.value, this.nested);
    },
  },
};

export default withRecursiveObject(renderer);

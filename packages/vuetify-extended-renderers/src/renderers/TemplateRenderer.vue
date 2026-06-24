<template>
  <dispatch-renderer
    v-if="templateUISchema"
    :visible="layout.visible"
    :enabled="layout.enabled"
    :schema="layout.schema"
    :uischema="templateUISchema"
    :path="layout.path"
    :renderers="layout.renderers"
    :cells="layout.cells"
  />
</template>

<script lang="ts">
import { type Layout, type UISchemaElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  type RendererProps,
  useJsonForms,
  useJsonFormsLayout,
} from '@jsonforms/vue';
import { useVuetifyLayout } from '@jsonforms/vue-vuetify';
import {
  mergeTemplateSlotContents,
  resolveTemplateUISchema,
  TemplateRenderSlotContentsKey,
  toTemplateSlotContents,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  computed,
  defineComponent,
  inject,
  provide,
  unref,
  type ComputedRef,
} from 'vue';

const controlRenderer = defineComponent({
  name: 'template-renderer',
  components: {
    DispatchRenderer,
  },
  props: {
    ...rendererProps<Layout>(),
  },
  setup(props: RendererProps<Layout>) {
    const layout = useVuetifyLayout(useJsonFormsLayout(props));

    const jsonforms = useJsonForms();

    const elementTemplates = computed(() =>
      toTemplateSlotContents((unref(layout.layout).uischema as Layout).elements),
    );

    const parentSlotContents = inject<
      ComputedRef<Record<string, UISchemaElement>> | undefined
    >(TemplateRenderSlotContentsKey, undefined);

    const slotContents = computed(() =>
      mergeTemplateSlotContents(parentSlotContents?.value, elementTemplates.value),
    );

    provide(TemplateRenderSlotContentsKey, slotContents);

    return {
      ...layout,
      jsonforms,
    };
  },
  computed: {
    name(): string {
      return (this.layout.uischema as any).name;
    },
    templateUISchema(): UISchemaElement | undefined {
      return resolveTemplateUISchema(
        this.jsonforms.uischemas,
        this.layout.uischema as any,
      );
    },
  },
});

export default controlRenderer;
</script>

<template>
  <div v-if="templateError" class="jsonforms-shadcn-template-error" role="alert">
    Template Error: {{ templateError }}
  </div>
  <div v-if="layout.visible" ref="root" class="jsonforms-shadcn-template-root" />
  <Teleport
    v-for="slot in slots"
    :key="`${slot.name}-${slot.index}`"
    :to="slot.element"
  >
    <DispatchRenderer
      v-if="elementMap[slot.name]"
      :schema="layout.schema"
      :uischema="elementMap[slot.name]"
      :path="layout.path"
      :enabled="layout.enabled"
      :renderers="layout.renderers"
      :cells="layout.cells"
    />
  </Teleport>
</template>

<script setup lang="ts">
import {
  DispatchRenderer,
  rendererProps,
  useJsonForms,
  useJsonFormsLayout,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import {
  getTemplateContextValue,
  RactiveTemplateController,
  toNamedElementMap,
  toNamedElements,
  type TemplateSlotPlaceholder,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, markRaw, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useFormContext } from '../util';
import type { TemplateLayout } from './types';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout } = useJsonFormsLayout(props as RendererProps<TemplateLayout>);
const jsonforms = useJsonForms();
const t = useTranslator();
const context = useFormContext(true);
const root = ref<HTMLElement>();
const templateError = ref('');
const slots = ref<TemplateSlotPlaceholder[]>([]);

const namedElements = computed(() =>
  toNamedElements(layout.value.uischema.elements),
);
const elementMap = computed(() => toNamedElementMap(namedElements.value));
const template = computed(
  () => (layout.value.uischema as TemplateLayout).template,
);
const visible = computed(() => layout.value.visible);
const controller = markRaw(
  new RactiveTemplateController((mountedSlots) => {
    slots.value = mountedSlots;
  }),
);
const translate = (key: string, fallback = '') => t.value(key, fallback);

const renderTemplate = async () => {
  await nextTick();
  templateError.value = '';
  if (!root.value || !template.value) return;

  try {
    await controller.setup(
      root.value,
      template.value,
      {
        data: jsonforms.core?.data,
        errors: jsonforms.core?.errors,
        context: getTemplateContextValue(context),
        elements: namedElements.value,
        translate,
      },
      visible.value,
    );
  } catch (error) {
    templateError.value = error instanceof Error ? error.message : String(error);
  }
};

watch(
  () => [visible.value, template.value, namedElements.value],
  renderTemplate,
  { immediate: true, deep: true },
);
watch(visible, (value) => {
  void controller.updateVisibility(value);
});
watch(
  () => jsonforms.core?.data,
  (data) => controller.updateData('data', data),
  { deep: true },
);
watch(
  () => jsonforms.core?.errors,
  (errors) => controller.updateData('errors', errors),
  { deep: true },
);
watch(
  () => context?.value,
  (value) => controller.updateData('context', value ?? {}),
  { deep: true },
);
watch(
  namedElements,
  (elements) => controller.updateData('elements', elements),
  { deep: true },
);
watch(t, () => controller.updateData('translate', translate));

onBeforeUnmount(() => {
  void controller.destroy();
});
</script>

<style scoped>
.jsonforms-shadcn-template-root {
  display: contents;
}

.jsonforms-shadcn-template-error {
  border: 1px solid var(--jsonforms-shadcn-danger, #dc2626);
  border-radius: 6px;
  color: var(--jsonforms-shadcn-danger, #dc2626);
  margin-block: 0.5rem;
  padding: 0.65rem 0.75rem;
}
</style>

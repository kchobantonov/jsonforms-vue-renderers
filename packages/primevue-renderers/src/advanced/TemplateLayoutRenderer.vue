<template>
  <Message v-if="templateError" severity="error">
    Template Error: {{ templateError }}
  </Message>
  <div v-if="layout.visible" ref="root" class="jsonforms-template-root" />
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
  type RendererProps,
} from '@jsonforms/vue';
import Message from 'primevue/message';
import Ractive from 'ractive';
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useFormContext } from './composition';
import type { TemplateLayout } from './types';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout } = useJsonFormsLayout(props as RendererProps<TemplateLayout>);
const jsonforms = useJsonForms();
const context = useFormContext(true);
const root = ref<HTMLElement>();
const templateError = ref('');
const slots = ref<Array<{ name: string; element: HTMLElement; index: number }>>([]);
let instance: Ractive | undefined;

const namedElements = computed(() =>
  (layout.value.uischema.elements ?? []).map((element, index) => ({
    ...element,
    name:
      typeof (element as { name?: unknown }).name === 'string'
        ? String((element as unknown as { name: string }).name)
        : String(index),
  })),
);
const elementMap = computed(() =>
  Object.fromEntries(namedElements.value.map((element) => [element.name, element])),
);
const translate = (key: string, fallback = '') =>
  jsonforms.i18n?.translate?.(key, fallback, { uischema: layout.value.uischema }) ??
  fallback;

const renderTemplate = async () => {
  await nextTick();
  await instance?.teardown();
  instance = undefined;
  slots.value = [];
  templateError.value = '';
  if (!root.value || !layout.value.visible) return;

  try {
    const partials = Object.fromEntries(
      namedElements.value.map((element) => [
        element.name,
        `<div data-jsonforms-slot="${element.name}"></div>`,
      ]),
    );
    instance = new Ractive({
      el: root.value,
      template: (layout.value.uischema as TemplateLayout).template,
      partials,
      data: {
        data: jsonforms.core?.data,
        errors: jsonforms.core?.errors,
        context: context?.value ?? {},
        elements: namedElements.value,
        translate,
      },
      twoway: true,
    });
    const collectSlots = () => {
      slots.value = Array.from(
        root.value?.querySelectorAll<HTMLElement>('[data-jsonforms-slot]') ?? [],
      ).map((element, index) => ({
        name: element.dataset.jsonformsSlot ?? '',
        element,
        index,
      }));
    };
    instance.on('render', collectSlots);
    instance.on('update', collectSlots);
    collectSlots();
  } catch (error) {
    templateError.value = error instanceof Error ? error.message : String(error);
  }
};

watch(
  () => [
    layout.value.visible,
    (layout.value.uischema as TemplateLayout).template,
    namedElements.value,
  ],
  renderTemplate,
  { immediate: true, deep: true },
);
watch(
  () => jsonforms.core?.data,
  (data) => instance?.set('data', data),
  { deep: true },
);
watch(
  () => jsonforms.core?.errors,
  (errors) => instance?.set('errors', errors),
  { deep: true },
);
watch(
  () => context?.value.locale,
  () => instance?.set('context', context?.value ?? {}),
);

onBeforeUnmount(() => {
  void instance?.teardown();
});
</script>

<style scoped>
.jsonforms-template-root {
  display: contents;
}
</style>

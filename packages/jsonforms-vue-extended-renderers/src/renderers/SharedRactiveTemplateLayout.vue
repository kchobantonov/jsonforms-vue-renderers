<template>
  <div v-if="failure" :data-template-diagnostic="failure.code">
    <slot name="error" :title="failureTitle" :message="failure.message">
      <p role="alert">{{ failureTitle }}: {{ failure.message }}</p>
    </slot>
  </div>
  <div v-if="layout.visible" ref="root" style="display: contents" />
  <Teleport v-for="slot in slots" :key="slot.key" :to="slot.element">
    <DispatchRenderer
      v-if="elementMap[slot.name]"
      :schema="schemaFor(elementMap[slot.name])"
      :uischema="elementMap[slot.name]"
      :path="layout.path"
      :enabled="layout.enabled"
      :readonly="layout.readonly"
      :renderers="layout.renderers"
      :cells="layout.cells"
    />
  </Teleport>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import type { LayoutProps } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import { computed, inject, markRaw, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import {
  getTemplateContextValue,
  RactiveEngineLoadError,
  RactiveTemplateController,
  toNamedElementMap,
  type TemplateSlotPlaceholder,
} from '../core/template';
import { FormContextKey, type TemplateLayout } from '../core/types';
import { useTemplateElements } from '../util/useTemplateElements';
import { useTemplateUrlPolicy } from '../util/templateUrls';
import {
  presentationWarning,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{ layout: LayoutProps }>();
const form = useJsonForms();
const t = useTranslator();
const context = inject(FormContextKey, undefined);
const root = ref<HTMLElement>();
const discardBlockedUrls = useTemplateUrlPolicy(
  root,
  () => props.layout.config?.jsonformsExtended?.security?.urlPolicy,
);
const failure = shallowRef<{
  code: 'template.engineLoadFailed' | 'template.renderFailed';
  message: string;
}>();
const failureTitle = computed(() =>
  failure.value?.code === 'template.engineLoadFailed'
    ? t.value('template.engineLoadFailed', 'The Ractive template engine could not load.')
    : t.value('TemplateLayoutRenderer.template_error_title', 'Template Error'),
);
const slots = shallowRef<(TemplateSlotPlaceholder & { key: number })[]>([]);
const keys = new WeakMap<HTMLElement, number>();
let nextKey = 0;
const controller = markRaw(
  new RactiveTemplateController((anchors) => {
    slots.value = anchors.map((anchor) => {
      const key = keys.get(anchor.element) ?? nextKey++;
      keys.set(anchor.element, key);
      return { ...anchor, key };
    });
  }),
);

const template = computed(() => (props.layout.uischema as TemplateLayout).template);
const { elements, activeElements, schemaFor } = useTemplateElements(() => props.layout);
const elementMap = computed(() => toNamedElementMap(activeElements.value));
const names = computed<string[]>((previous) => {
  const next = elements.value.map(({ name }) => name);
  return previous && isEqual(previous, next) ? previous : next;
});

const translate = computed(() => {
  const translator = t.value;
  return (key: string, fallback = '') => translator(key, fallback);
});
watch(
  [root, template, names],
  async ([container, source], _previous, onCleanup) => {
    let current = true;
    onCleanup(() => {
      current = false;
    });
    failure.value = undefined;
    if (!container || source === undefined) {
      await controller.destroy();
      return;
    }

    try {
      await controller.setup(
        container,
        source,
        {
          data: cloneDeep(form.core?.data),
          errors: form.core?.errors,
          context: getTemplateContextValue(context),
          elements: activeElements.value,
          translate: translate.value,
        },
        true,
        names.value,
      );
    } catch (error) {
      if (!current) return;
      failure.value = {
        code:
          error instanceof RactiveEngineLoadError
            ? 'template.engineLoadFailed'
            : 'template.renderFailed',
        message: error instanceof Error ? error.message : String(error),
      };
      await controller.destroy();
    }
  },
  { flush: 'post' },
);

watch(
  () => form.core?.data,
  (data) => {
    discardBlockedUrls();
    controller.updateData('data', cloneDeep(data));
  },
  { deep: true },
);
watch(
  () => form.core?.errors,
  (errors) => controller.updateData('errors', errors),
  { deep: true },
);
watch(
  () => context?.value,
  (value) => controller.updateData('context', value ?? {}),
  { deep: true },
);
watch(activeElements, (value) => controller.updateData('elements', value), { deep: true });
watch(translate, (value) => controller.updateData('translate', value));
watchUIDiagnostics(() =>
  props.layout.visible && failure.value
    ? [presentationWarning(failure.value.code, `${failureTitle.value} ${failure.value.message}`)]
    : [],
);
onBeforeUnmount(() => {
  void controller.destroy();
});
</script>

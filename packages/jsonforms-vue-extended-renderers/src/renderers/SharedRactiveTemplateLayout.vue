<template>
  <div v-if="error" data-template-diagnostic="template.renderFailed">
    <slot name="error" :message="error">
      <p role="alert">
        {{ t('TemplateLayoutRenderer.template_error_title', 'Template Error') }}: {{ error }}
      </p>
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
const error = ref('');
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

const translate = (key: string, fallback = '') => t.value(key, fallback);
watch(
  [root, template, names],
  async ([container, source], _previous, onCleanup) => {
    let current = true;
    onCleanup(() => {
      current = false;
    });
    error.value = '';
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
          translate,
        },
        true,
        names.value,
      );
    } catch (failure) {
      if (!current) return;
      error.value = failure instanceof Error ? failure.message : String(failure);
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
watch(t, () => controller.updateData('translate', translate));
watchUIDiagnostics(() =>
  props.layout.visible && error.value
    ? [presentationWarning('template.renderFailed', error.value)]
    : [],
);
onBeforeUnmount(() => {
  void controller.destroy();
});
</script>

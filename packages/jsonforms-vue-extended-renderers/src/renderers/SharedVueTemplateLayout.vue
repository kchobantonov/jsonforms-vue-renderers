<template>
  <TemplateLayoutGate :layout="layout" engine="vue">
    <p v-if="failure" role="alert" :data-template-diagnostic="failure.code">
      {{ failure.message }}
    </p>
    <TemplateCompiler
      :template="source"
      :elements="elements"
      :inactive-names="inactiveNames"
      :layout-schema-for="schemaFor"
      :layout="layout"
      :component-computed="componentComputed"
      :component-directives="componentDirectives"
      :component-methods="componentMethods"
      :component-filters="componentFilters"
      :component-components="componentComponents"
      @failure="onFailure"
      @ready="failure = undefined"
    />
  </TemplateLayoutGate>
</template>

<script setup lang="ts">
import type { LayoutProps } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, inject, readonly, shallowRef, unref, type Component, type Directive } from 'vue';
import SlotElement from '../components/SlotElement.vue';
import TemplateCompiler from '../components/TemplateCompiler.vue';
import { getTemplateContextValue } from '../core/template';
import {
  FormContextKey,
  TemplateComponentsKey,
  TemplateComputedKey,
  TemplateDirectivesKey,
  TemplateFiltersKey,
  TemplateMethodsKey,
  type TemplateLayout,
} from '../core/types';
import { useTemplateElements } from '../util/useTemplateElements';
import {
  presentationWarning,
  watchUIDiagnostics,
  type UIDiagnostic,
} from '@chobantonov/jsonforms-vue-renderer-common';
import TemplateLayoutGate from './TemplateLayoutGate.vue';

const props = defineProps<{
  layout: LayoutProps;
  components?: Record<string, Component>;
  directives?: Record<string, Directive>;
}>();
const form = useJsonForms();
const t = useTranslator();
const context = inject(FormContextKey, undefined);
const source = computed(() => (props.layout.uischema as TemplateLayout).template);
const { elements, activeElements, inactiveNames, schemaFor } = useTemplateElements(
  () => props.layout,
);
const failure = shallowRef<UIDiagnostic>();
const injectedDirectives = inject(TemplateDirectivesKey, undefined);
const injectedComputed = inject(TemplateComputedKey, undefined);
const injectedMethods = inject(TemplateMethodsKey, undefined);
const injectedFilters = inject(TemplateFiltersKey, undefined);
const injectedComponents = inject(TemplateComponentsKey, undefined);

const data = computed(() => {
  const value = form.core?.data;
  return value && typeof value === 'object' ? readonly(value) : value;
});
const translate = (key: string, fallback = '') => t.value(key, fallback);
const componentComputed = computed(() => ({
  data: () => data.value,
  errors: () => form.core?.errors,
  elements: () => activeElements.value,
  context: () => getTemplateContextValue(context),
  ...unref(injectedComputed),
}));
const componentDirectives = computed(() => ({ ...props.directives, ...unref(injectedDirectives) }));
const componentMethods = computed(() => ({ translate, ...unref(injectedMethods) }));
const componentFilters = computed(() => ({ translate, ...unref(injectedFilters) }));
const componentComponents = computed(() => ({
  SlotElement,
  ...props.components,
  ...unref(injectedComponents),
}));

function onFailure(kind: 'load' | 'render', detail: string) {
  const code = kind === 'load' ? 'template.engineLoadFailed' : 'template.renderFailed';
  const title =
    kind === 'load'
      ? t.value(code, 'The Vue template engine could not load.')
      : t.value(code, 'The Vue template could not render.');
  failure.value = presentationWarning(code, `${title} ${detail}`);
}
watchUIDiagnostics(() => (props.layout.visible && failure.value ? [failure.value] : []));
</script>

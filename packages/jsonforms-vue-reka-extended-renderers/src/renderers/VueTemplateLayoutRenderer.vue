<template>
  <div
    v-if="templateError"
    class="jsonforms-reka-template-error"
    role="alert"
  >
    Template Error: {{ templateError }}
  </div>
  <TemplateCompiler
    v-else-if="layout.visible"
    :template="template"
    :elements="namedElements"
    :component-computed="componentComputed"
    :component-directives="componentDirectives"
    :component-methods="componentMethods"
    :component-filters="componentFilters"
    :component-components="componentComponents"
    :layout="layout"
  />
</template>

<script setup lang="ts">
import type { JsonFormsSubStates, UISchemaElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonForms,
  useJsonFormsLayout,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import {
  SlotElementComponent,
  TemplateCompiler,
  TemplateComponentsKey,
  TemplateComputedKey,
  TemplateDirectivesKey,
  TemplateFiltersKey,
  TemplateMethodsKey,
  getTemplateContextValue,
  toNamedElements,
  type NamedUISchemaElement,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ErrorObject } from 'ajv';
import {
  computed,
  inject,
  onErrorCaptured,
  ref,
  unref,
  type Component,
  type ComputedOptions,
  type Directive,
  type MethodOptions,
} from 'vue';
import { useFormContext } from '../util';
import type { TemplateLayout } from './types';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout } = useJsonFormsLayout(props as RendererProps<TemplateLayout>);
const jsonforms = useJsonForms();
const t = useTranslator();
const formContext = useFormContext(true);
const errorMessage = ref('');
const templateError = computed({
  get: () => errorMessage.value,
  set: (value: string) => {
    errorMessage.value = value;
  },
});

const template = computed(() => (layout.value.uischema as TemplateLayout).template);
const namedElements = computed<NamedUISchemaElement[]>(() =>
  toNamedElements((layout.value.uischema as TemplateLayout).elements),
);
const data = computed(() => (jsonforms as JsonFormsSubStates).core?.data);
const errors = computed<ErrorObject[] | undefined>(
  () => (jsonforms as JsonFormsSubStates).core?.errors,
);
const translate = (key: string, fallback = '') => t.value(key, fallback);

const injectedDirectives = inject(TemplateDirectivesKey, undefined);
const injectedComputed = inject(TemplateComputedKey, undefined);
const injectedMethods = inject(TemplateMethodsKey, undefined);
const injectedFilters = inject(TemplateFiltersKey, undefined);
const injectedComponents = inject(TemplateComponentsKey, undefined);

const componentDirectives = computed<Record<string, Directive>>(
  () => unref(injectedDirectives) ?? {},
);
const componentComputed = computed<ComputedOptions>(() => ({
  data: () => data.value,
  errors: () => errors.value,
  elements: () => namedElements.value,
  context: () => getTemplateContextValue(formContext),
  ...(unref(injectedComputed) ?? {}),
}));
const componentMethods = computed<MethodOptions>(() => ({
  translate,
  ...(unref(injectedMethods) ?? {}),
}));
const componentFilters = computed<MethodOptions>(() => ({
  translate,
  ...(unref(injectedFilters) ?? {}),
}));
const componentComponents = computed<Record<string, Component>>(() => ({
  SlotElement: SlotElementComponent,
  ...(unref(injectedComponents) ?? {}),
}));

onErrorCaptured((error, _instance, info) => {
  if (info === 'render') {
    templateError.value = error instanceof Error ? error.message : String(error);
    return false;
  }
});
</script>

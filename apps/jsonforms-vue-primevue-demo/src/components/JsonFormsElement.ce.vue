<template>
  <div class="element-host" :class="{ dark }">
    <JsonForms
      :data="data"
      :schema="schema"
      :uischema="uischema"
      :uischemas="uischemas"
      :config="config"
    :readonly="readonly"
    :validation-mode="validationMode"
    :renderers="renderers"
      :i18n="i18n"
      @change="emit('change', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import {
  createTranslator,
} from '@chobantonov/jsonforms-vue-demo-common';
import {
  extendedPrimeVueRenderers,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import {
  FormContextKey,
  primeVueExtendedRenderers,
  type ActionEvent,
  type FormContext,
} from '@chobantonov/jsonforms-vue-primevue-extended-renderers';
import type {
  JsonFormsUISchemaRegistryEntry,
  JsonSchema,
  UISchemaElement,
  ValidationMode,
} from '@jsonforms/core';
import { JsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
import { computed, provide, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    data?: unknown;
    schema?: JsonSchema;
    uischema?: UISchemaElement;
    uischemas?: JsonFormsUISchemaRegistryEntry[];
    config?: Record<string, unknown>;
    readonly?: boolean;
    validationMode?: ValidationMode;
    locale?: string;
    translations?: Record<string, unknown>;
    dark?: boolean;
    onHandleAction?: (event: ActionEvent) => void | Promise<void>;
  }>(),
  {
    uischemas: () => [],
    config: () => ({}),
    readonly: false,
    validationMode: 'ValidateAndShow',
    locale: 'en',
    translations: () => ({}),
    dark: false,
  },
);
const emit = defineEmits<{ change: [event: JsonFormsChangeEvent] }>();
const renderers = [...extendedPrimeVueRenderers, ...primeVueExtendedRenderers];
const i18n = computed(() => ({
  locale: props.locale,
  translate: createTranslator(props.locale, props.translations),
}));
const context = ref<FormContext>({
  get data() {
    return props.data;
  },
  get locale() {
    return props.locale;
  },
  get translate() {
    return i18n.value.translate;
  },
  async fireActionEvent(action, params, el, element) {
    const event: ActionEvent = {
      action,
      context: context.value,
      params: params ? { ...params } : {},
      $el: el,
      element,
    };
    await props.onHandleAction?.(event);
    await event.callback?.(event);
  },
});
provide(FormContextKey, context);
</script>

<style>
:host {
  display: block;
  color: #172033;
}
.element-host.dark {
  color: #eef4ff;
}
</style>

<template>
  <label v-if="label.visible" :class="styles.label.root">
    {{ translatedLabel }}
  </label>
</template>

<script setup lang="ts">
import type { LabelElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonForms,
  useJsonFormsLabel,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import {
  getTemplateContextValue,
  template as templateFn,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { usePrimeVueLabel } from '@chobantonov/jsonforms-vue-primevue-renderers';
import { computed } from 'vue';
import { useFormContext } from './composition';

const props = defineProps(rendererProps<LabelElement>());
const { label, styles } = usePrimeVueLabel(
  useJsonFormsLabel(props as RendererProps<LabelElement>),
);
const jsonforms = useJsonForms();
const t = useTranslator();
const formContext = useFormContext(true);
const translate = (key: string, fallback = '') => t.value(key, fallback);
const template = computed(() => {
  const uischema = label.value.uischema as LabelElement;
  if (uischema.options?.i18n) {
    return t.value(uischema.options.i18n, uischema.text);
  }
  return uischema.text;
});
const translatedLabel = computed(() =>
  templateFn(template.value, {
    imports: {
      data: jsonforms.core?.data,
      context: getTemplateContextValue(formContext),
      errors: jsonforms.core?.errors,
      translate,
    },
  })(),
);
</script>

<template>
  <Label
    v-if="input.label.value.visible"
    :class="input.styles.label.root"
    v-bind="input.shadcnProps('Label')"
  >
    {{ translatedLabel }}
  </Label>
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
import { computed } from 'vue';
import { useFormContext } from '../util';
import { useShadcnLabel } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Label } from '@jsonforms-vue-shadcn-ui/label';

const props = defineProps(rendererProps<LabelElement>());
const input = useShadcnLabel(useJsonFormsLabel(props as RendererProps<LabelElement>));
const jsonforms = useJsonForms();
const t = useTranslator();
const formContext = useFormContext(true);
const translate = (key: string, fallback = '') => t.value(key, fallback);
const template = computed(() => {
  const uischema = input.label.value.uischema as LabelElement;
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

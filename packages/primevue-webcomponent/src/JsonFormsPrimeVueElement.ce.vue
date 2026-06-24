<template>
  <div ref="root" class="jsonforms-primevue-webcomponent" :class="{ dark: effectiveDark }">
    <JsonForms
      :data="parsedData"
      :schema="parsedSchema"
      :uischema="parsedUiSchema"
      :uischemas="parsedUiSchemas"
      :config="parsedConfig"
      :readonly="parsedReadonly"
      :validation-mode="validationMode"
      :renderers="renderers"
      :i18n="i18n"
      :additional-errors="parsedAdditionalErrors"
      @change="handleChange"
    />
  </div>
</template>

<script setup lang="ts">
import {
  FormContextKey,
  primeVueExtendedRenderers,
  type ActionEvent,
  type FormContext,
} from '@chobantonov/jsonforms-vue-primevue-extended-renderers';
import {
  extendedPrimeVueRenderers,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import type {
  JsonFormsUISchemaRegistryEntry,
  JsonSchema,
  UISchemaElement,
  ValidationMode,
} from '@jsonforms/core';
import { JsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
import type { ErrorObject } from 'ajv';
import {
  computed,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  watch,
} from 'vue';
import {
  dispatchHostEvent,
  parseBoolean,
  parseData,
  parseJson,
  parseMode,
  type JsonInput,
} from './common';
import { createTranslator } from '@chobantonov/jsonforms-vue-extended-renderers';

const props = withDefaults(
  defineProps<{
    data?: JsonInput;
    schema?: JsonInput;
    uischema?: JsonInput;
    uischemas?: JsonInput;
    config?: JsonInput;
    readonly?: boolean | string;
    validationMode?: ValidationMode;
    locale?: string;
    mode?: boolean | string;
    translations?: JsonInput;
    additionalErrors?: JsonInput;
    customStyle?: string;
  }>(),
  {
    validationMode: 'ValidateAndShow',
    locale: 'en',
    mode: 'system',
    readonly: false,
    customStyle: '',
  },
);

const renderers = [...extendedPrimeVueRenderers, ...primeVueExtendedRenderers];
const root = ref<HTMLElement>();
const prefersDark = ref(false);
const errors = ref<ErrorObject[]>([]);
let mediaQuery: MediaQueryList | undefined;
let firstChange = true;

const parsedData = computed(() => parseData(props.data));
const parsedSchema = computed(() =>
  parseJson<JsonSchema | undefined>(props.schema, undefined),
);
const parsedUiSchema = computed(() =>
  parseJson<UISchemaElement | undefined>(props.uischema, undefined),
);
const parsedUiSchemas = computed(() =>
  parseJson<JsonFormsUISchemaRegistryEntry[]>(props.uischemas, []),
);
const parsedConfig = computed(() =>
  parseJson<Record<string, unknown> | undefined>(props.config, undefined),
);
const parsedTranslations = computed(() =>
  parseJson<Record<string, unknown> | undefined>(props.translations, undefined),
);
const parsedAdditionalErrors = computed(() =>
  parseJson<ErrorObject[]>(props.additionalErrors, []),
);
const parsedReadonly = computed(() => parseBoolean(props.readonly, false));
const i18n = computed(() => ({
  locale: props.locale,
  translate: createTranslator(props.locale, parsedTranslations.value),
}));
const effectiveDark = computed(() => {
  const mode = parseMode(props.mode);
  return mode === 'dark' || (mode === 'system' && prefersDark.value);
});

const host = () => {
  const node = root.value?.getRootNode();
  return node instanceof ShadowRoot ? node.host : root.value?.closest('jsonforms-vue-primevue');
};

const context = ref<FormContext>({
  get config() {
    return parsedConfig.value;
  },
  get readonly() {
    return parsedReadonly.value;
  },
  get locale() {
    return props.locale;
  },
  get translate() {
    return i18n.value.translate;
  },
  get data() {
    return parsedData.value;
  },
  get schema() {
    return parsedSchema.value;
  },
  get uischema() {
    return parsedUiSchema.value;
  },
  get errors() {
    return errors.value;
  },
  get additionalErrors() {
    return parsedAdditionalErrors.value;
  },
  async fireActionEvent(action, params, element) {
    const event: ActionEvent = {
      action,
      context: context.value,
      params: params ? { ...params } : {},
      $el: element,
    };
    dispatchHostEvent(host(), 'handle-action', event);
    await event.callback?.(event);
  },
});
provide(FormContextKey, context);

const handleChange = (event: JsonFormsChangeEvent) => {
  errors.value = event.errors ?? [];
  const dispatch = () => dispatchHostEvent(host(), 'change', event);
  if (firstChange) {
    firstChange = false;
    setTimeout(dispatch, 0);
  } else {
    dispatch();
  }
};

const applyCustomStyle = () => {
  const node = root.value?.getRootNode();
  if (!(node instanceof ShadowRoot)) return;
  const id = 'jsonforms-vue-primevue-custom-style';
  let style = node.getElementById(id) as HTMLStyleElement | null;
  if (!props.customStyle.trim()) {
    style?.remove();
    return;
  }
  if (!style) {
    style = document.createElement('style');
    style.id = id;
    node.append(style);
  }
  style.textContent = props.customStyle;
};

watch(() => props.customStyle, applyCustomStyle);
onMounted(() => {
  applyCustomStyle();
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  prefersDark.value = mediaQuery.matches;
  mediaQuery.addEventListener('change', handleMediaChange);
});
onBeforeUnmount(() => mediaQuery?.removeEventListener('change', handleMediaChange));

function handleMediaChange(event: MediaQueryListEvent) {
  prefersDark.value = event.matches;
}
</script>

<style>
:host {
  display: block;
  color-scheme: light dark;
}

.jsonforms-primevue-webcomponent {
  box-sizing: border-box;
  min-width: 0;
  color: var(--p-text-color);
  background: var(--p-content-background);
}

.jsonforms-primevue-webcomponent.dark {
  color-scheme: dark;
  --p-content-background: #111a2d;
  --p-content-color: #eef4ff;
  --p-text-color: #eef4ff;
  --p-text-muted-color: #9dafca;
  --p-surface-0: #111a2d;
  --p-surface-50: #18243a;
  --p-surface-100: #22314d;
  --p-surface-200: #2a3852;
  --p-form-field-background: #18243a;
  --p-form-field-color: #eef4ff;
  --p-form-field-border-color: #2a3852;
  --p-form-field-focus-border-color: var(--p-primary-color);
  background: var(--p-content-background);
  color: var(--p-text-color);
}
</style>

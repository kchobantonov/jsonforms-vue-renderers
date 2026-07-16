<template>
  <div
    ref="root"
    class="jsonforms-ark-webcomponent"
    :class="{ dark: effectiveDark }"
    :dir="rtlEnabled ? 'rtl' : 'ltr'"
  >
    <SlotElement name="styles"></SlotElement>

    <DynamicElement tag="style" type="text/css">
      {{ customStyleToUse }}
    </DynamicElement>

    <SlotElement name="form-header">
      <!-- Place custom content inside <div slot="form-header"></div> within <jsonforms-vue-ark> to fill this slot -->
    </SlotElement>

    <ResolvedJsonForms
      part="json-forms"
      :state="state"
      @change="onChange"
      @handle-action="onHandleAction"
    />

    <SlotElement name="form-footer">
      <!-- Place custom content inside <div slot="form-footer"></div> within <jsonforms-vue-ark> to fill this slot -->
    </SlotElement>
  </div>
</template>

<script setup lang="ts">
import {
  DynamicElement,
  FormContextKey,
  HandleActionEmitterKey,
  SlotElementComponent as SlotElement,
  parseMode,
  toBoolean,
  useWebComponentChrome,
  useWebComponentForm,
  type JsonInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ResolvedJsonForms,
  arkExtendedRenderers,
} from '@chobantonov/jsonforms-vue-ark-extended-renderers';
import { arkRenderers } from '@chobantonov/jsonforms-vue-ark-renderers';
import type { ValidationMode } from '@jsonforms/core';
import {
  computed,
  markRaw,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  type SetupContext,
  watch,
} from 'vue';

const props = withDefaults(
  defineProps<{
    data?: JsonInput;
    schema?: JsonInput;
    uischema?: JsonInput;
    schemaUrl?: string;
    uischemas?: JsonInput;
    config?: JsonInput;
    readonly?: boolean | string;
    validationMode?: ValidationMode;
    locale?: string;
    /** Deprecated alias for the shared `mode` contract. */
    dark?: boolean | string;
    /** Shared dark/light contract: "system" | "dark" | "light". */
    mode?: boolean | string;
    rtl?: boolean | string;
    translations?: JsonInput;
    additionalErrors?: JsonInput;
    uidata?: JsonInput;
    customStyle?: string;
  }>(),
  {
    validationMode: 'ValidateAndShow',
    locale: 'en',
    mode: 'system',
    rtl: 'false',
    readonly: false,
    customStyle: '',
  },
);

const emit = defineEmits(['change', 'handle-action']);

const root = ref<HTMLElement>();
const prefersDark = ref(false);
let mediaQuery: MediaQueryList | undefined;

const renderers = markRaw([...arkRenderers, ...arkExtendedRenderers]);
const locale = computed(() => props.locale ?? 'en');

const { state, context } = useWebComponentForm({
  props,
  renderers,
  locale,
});

provide(HandleActionEmitterKey, emit as SetupContext['emit']);
provide(FormContextKey, context);

const customStyleToUse = computed(() => props.customStyle);
const rtlEnabled = computed(() => toBoolean(props.rtl) ?? false);
const effectiveDark = computed(() => {
  const dark = toBoolean(props.dark);
  if (dark !== undefined) return dark;
  const mode = parseMode(props.mode);
  return mode === 'dark' || (mode === 'system' && prefersDark.value);
});

useWebComponentChrome({
  customStyle: () => props.customStyle,
  fontStyleId: 'jsonforms-ark-fonts',
  customFontStyleId: 'jsonforms-ark-fonts-custom',
});

const onChange = (event: unknown) => emit('change', event);
const onHandleAction = (event: unknown) => emit('handle-action', event);

const handleMediaChange = (event: MediaQueryListEvent) => {
  prefersDark.value = event.matches;
};

onMounted(() => {
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  prefersDark.value = mediaQuery.matches;
  mediaQuery.addEventListener('change', handleMediaChange);
});

onBeforeUnmount(() =>
  mediaQuery?.removeEventListener('change', handleMediaChange),
);

watch(root, () => {});
</script>

<style>
:host {
  display: block;
  min-width: 0;
  color-scheme: light;
  font: inherit;
}

:host,
:host *,
:host *::before,
:host *::after {
  box-sizing: border-box;
}

.jsonforms-ark-webcomponent {
  width: 100%;
  min-width: 0;
  font: inherit;
  --jsonforms-ark-background: hsl(0 0% 100%);
  --jsonforms-ark-surface: hsl(0 0% 100%);
  --jsonforms-ark-field-background: hsl(0 0% 100%);
  --jsonforms-ark-text: hsl(222.2 84% 4.9%);
  --jsonforms-ark-label-color: hsl(222.2 84% 4.9%);
  --jsonforms-ark-muted: hsl(215.4 16.3% 46.9%);
  --jsonforms-ark-muted-background: hsl(210 40% 96.1%);
  --jsonforms-ark-border: hsl(214.3 31.8% 91.4%);
  --jsonforms-ark-ring: hsl(222.2 84% 4.9%);
  --jsonforms-ark-primary: hsl(222.2 47.4% 11.2%);
  --jsonforms-ark-primary-foreground: hsl(210 40% 98%);
  --jsonforms-ark-danger: hsl(0 84.2% 60.2%);
  --jsonforms-ark-danger-background: hsl(0 84.2% 60.2% / 0.1);
  color: var(--jsonforms-ark-text);
  background: var(--jsonforms-ark-surface);
}

.jsonforms-ark-webcomponent.dark {
  color-scheme: dark;
  --jsonforms-ark-background: hsl(222.2 84% 4.9%);
  --jsonforms-ark-surface: hsl(222.2 84% 4.9%);
  --jsonforms-ark-field-background: hsl(222.2 84% 4.9%);
  --jsonforms-ark-text: hsl(210 40% 98%);
  --jsonforms-ark-label-color: hsl(210 40% 98%);
  --jsonforms-ark-muted: hsl(215 20.2% 65.1%);
  --jsonforms-ark-muted-background: hsl(217.2 32.6% 17.5%);
  --jsonforms-ark-border: hsl(217.2 32.6% 17.5%);
  --jsonforms-ark-ring: hsl(212.7 26.8% 83.9%);
  --jsonforms-ark-primary: hsl(210 40% 98%);
  --jsonforms-ark-primary-foreground: hsl(222.2 47.4% 11.2%);
  --jsonforms-ark-button-background: hsl(222.2 84% 4.9%);
}

.jsonforms-resolving-schema {
  padding: 1rem;
  color: var(--jsonforms-ark-muted);
}

.jsonforms-resolve-error {
  padding: 1rem;
  border-radius: 6px;
  color: inherit;
  background: var(--jsonforms-ark-danger-background);
}
</style>

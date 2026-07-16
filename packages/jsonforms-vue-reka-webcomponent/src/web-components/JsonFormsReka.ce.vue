<template>
  <div
    ref="root"
    class="jsonforms-reka-webcomponent"
    :class="{ dark: effectiveDark }"
    :dir="rtlEnabled ? 'rtl' : 'ltr'"
  >
    <SlotElement name="styles"></SlotElement>

    <DynamicElement tag="style" type="text/css">
      {{ customStyleToUse }}
    </DynamicElement>

    <SlotElement name="form-header">
      <!-- Place custom content inside <div slot="form-header"></div> within <jsonforms-vue-reka> to fill this slot -->
    </SlotElement>

    <ResolvedJsonForms
      part="json-forms"
      :state="state"
      @change="onChange"
      @handle-action="onHandleAction"
    />

    <SlotElement name="form-footer">
      <!-- Place custom content inside <div slot="form-footer"></div> within <jsonforms-vue-reka> to fill this slot -->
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
  rekaExtendedRenderers,
} from '@chobantonov/jsonforms-vue-reka-extended-renderers';
import { rekaRenderers } from '@chobantonov/jsonforms-vue-reka-renderers';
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

const renderers = markRaw([...rekaRenderers, ...rekaExtendedRenderers]);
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
  fontStyleId: 'jsonforms-reka-fonts',
  customFontStyleId: 'jsonforms-reka-fonts-custom',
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

onBeforeUnmount(() => mediaQuery?.removeEventListener('change', handleMediaChange));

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

.jsonforms-reka-webcomponent {
  width: 100%;
  min-width: 0;
  --jsonforms-reka-surface: #ffffff;
  --jsonforms-reka-field-background: #ffffff;
  --jsonforms-reka-text: #111827;
  --jsonforms-reka-label-color: #1f2937;
  --jsonforms-reka-muted: #64748b;
  --jsonforms-reka-border: #cbd5e1;
  --jsonforms-reka-primary: #2563eb;
  --jsonforms-reka-danger: #dc2626;
  color: var(--jsonforms-reka-text);
  background: var(--jsonforms-reka-surface);
}

.jsonforms-reka-webcomponent.dark {
  color-scheme: dark;
  --jsonforms-reka-surface: #111827;
  --jsonforms-reka-field-background: #0f172a;
  --jsonforms-reka-text: #f8fafc;
  --jsonforms-reka-label-color: #f8fafc;
  --jsonforms-reka-muted: #94a3b8;
  --jsonforms-reka-border: #334155;
  --jsonforms-reka-button-background: #1e293b;
}

.jsonforms-resolving-schema {
  padding: 1rem;
  color: var(--jsonforms-reka-muted);
}

.jsonforms-resolve-error {
  padding: 1rem;
  border-radius: 6px;
  color: inherit;
  background: rgba(220, 38, 38, 0.12);
}
</style>

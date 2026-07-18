<template>
  <div
    ref="root"
    class="jsonforms-primevue-webcomponent"
    :class="{ dark: effectiveDark, 'app-dark': effectiveDark }"
    :dir="rtlEnabled ? 'rtl' : 'ltr'"
  >
    <SlotElement name="styles"></SlotElement>

    <DynamicElement tag="style" type="text/css">
      {{ customStyleToUse }}
    </DynamicElement>

    <SlotElement name="form-header">
      <!-- Place custom content inside <div slot="form-header"></div> within <jsonforms-vue-primevue> to fill this slot -->
    </SlotElement>

    <ResolvedJsonForms
      part="json-forms"
      :state="state"
      @change="onChange"
      @handle-action="onHandleAction"
    />

    <SlotElement name="form-footer">
      <!-- Place custom content inside <div slot="form-footer"></div> within <jsonforms-vue-primevue> to fill this slot -->
    </SlotElement>
  </div>
</template>

<script setup lang="ts">
import {
  DynamicElement,
  FormContextKey,
  HandleActionEmitterKey,
  SlotElementComponent as SlotElement,
  normalizeJson,
  parseMode,
  toBoolean,
  useWebComponentChrome,
  useWebComponentForm,
  type JsonInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  primeVueExtendedRenderers,
  primeVueExtendedCells,
  ResolvedJsonForms,
} from '@chobantonov/jsonforms-vue-primevue-extended-renderers';
import {
  extendedPrimeVueRenderers,
  primeVueCells,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import { usePrimeVueShadowStyles } from './usePrimeVueShadowStyles';
import { usePreset } from '@primeuix/themes';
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
    /** PrimeVue-specific runtime options. Currently supports theme.preset. */
    primevueOptions?: JsonInput;
    customStyle?: string;
  }>(),
  {
    validationMode: 'ValidateAndShow',
    locale: 'en',
    dark: undefined,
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

const renderers = markRaw([
  ...extendedPrimeVueRenderers,
  ...primeVueExtendedRenderers,
]);
const cells = markRaw([...primeVueExtendedCells, ...primeVueCells]);

const locale = computed(() => props.locale ?? 'en');
const primevueOptions = computed<Record<string, any>>(
  () => normalizeJson(props.primevueOptions) ?? {},
);

watch(
  () => primevueOptions.value.theme?.preset,
  (preset) => {
    if (preset) usePreset(preset);
  },
  { deep: true, immediate: true },
);

// Build the shared reactive JsonForms state + form context + i18n.
const { state, context } = useWebComponentForm({
  props,
  renderers,
  cells,
  locale,
});

// Route action events out to the host DOM (defineCustomElement turns the
// `handle-action` emit into a composed CustomEvent) and expose the context.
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

// Font extraction + slot security in the shadow DOM.
useWebComponentChrome({
  customStyle: () => props.customStyle,
  fontStyleId: 'jsonforms-primevue-fonts',
  customFontStyleId: 'jsonforms-primevue-fonts-custom',
});

// PrimeVue's runtime-injected theme/component CSS lives in document.head and
// does not cross the shadow boundary; mirror it into the shadow root.
usePrimeVueShadowStyles(root);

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

// keep `root` referenced so its template ref is retained for tooling
watch(root, () => {});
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
  --p-inputtext-background: #18243a;
  --p-inputtext-color: #eef4ff;
  --p-inputtext-border-color: #2a3852;
  --p-inputtext-placeholder-color: #9dafca;
  --p-select-background: #18243a;
  --p-select-color: #eef4ff;
  --p-select-border-color: #2a3852;
  --p-select-placeholder-color: #9dafca;
  --p-select-dropdown-background: #23242a;
  --p-select-dropdown-color: #cfd7e6;
  --p-datepicker-dropdown-background: #23242a;
  --p-datepicker-dropdown-color: #cfd7e6;
  background: var(--p-content-background);
  color: var(--p-text-color);
}

.jsonforms-resolving-schema {
  padding: 1rem;
  color: var(--p-text-muted-color);
}

.jsonforms-resolve-error {
  padding: 1rem;
  border-radius: 6px;
  color: var(--p-text-color);
  background: var(--p-surface-100, rgba(255, 0, 0, 0.08));
}
</style>

<template>
  <div
    ref="root"
    class="jsonforms-shadcn-webcomponent"
    :class="{ dark: effectiveDark }"
    :dir="rtlEnabled ? 'rtl' : 'ltr'"
  >
    <SlotElement name="styles"></SlotElement>

    <DynamicElement tag="style" type="text/css">
      {{ customStyleToUse }}
    </DynamicElement>

    <SlotElement name="form-header">
      <!-- Place custom content inside <div slot="form-header"></div> within <jsonforms-vue-shadcn> to fill this slot -->
    </SlotElement>

    <ConfigProvider :dir="rtlEnabled ? 'rtl' : 'ltr'">
      <ResolvedJsonForms
        part="json-forms"
        :state="state"
        @change="onChange"
        @validity-change="$emit('validity-change', $event)"
        @handle-action="onHandleAction"
      />
    </ConfigProvider>

    <SlotElement name="form-footer">
      <!-- Place custom content inside <div slot="form-footer"></div> within <jsonforms-vue-shadcn> to fill this slot -->
    </SlotElement>
  </div>
</template>

<script setup lang="ts">
import bundledFonts from '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css?inline';
import {
  DynamicElement,
  FormContextKey,
  HandleActionEmitterKey,
  SlotElementComponent as SlotElement,
  parseMode,
  toBoolean,
  useWebComponentChrome,
  type JsonFormsProps,
  useWebComponentForm,
  type JsonInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ResolvedJsonForms,
  shadcnExtendedCells,
  shadcnExtendedRenderers,
} from '@chobantonov/jsonforms-vue-shadcn-extended-renderers';
import { shadcnCells, shadcnRenderers } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import type { ValidationMode } from '@jsonforms/core';
import { ConfigProvider } from 'reka-ui';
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
    ajv?: JsonFormsProps['ajv'];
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
    interpolationContext?: JsonInput;
    additionalErrors?: JsonInput;
    uidata?: JsonInput;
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

const emit = defineEmits(['change', 'handle-action', 'ui-diagnostic', 'validity-change']);

const root = ref<HTMLElement>();
const prefersDark = ref(false);
let mediaQuery: MediaQueryList | undefined;

const renderers = markRaw([...shadcnRenderers, ...shadcnExtendedRenderers]);
const cells = markRaw([...shadcnExtendedCells, ...shadcnCells]);
const locale = computed(() => props.locale ?? 'en');

const { state, context } = useWebComponentForm({
  props,
  renderers,
  cells,
  locale,
  onUIDiagnostic: (diagnostic) => emit('ui-diagnostic', diagnostic),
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
  fontNamespace: 'jsonforms-vue-shadcn',
  bundledFonts,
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

.jsonforms-shadcn-webcomponent {
  width: 100%;
  min-width: 0;
  --jsonforms-shadcn-wc-background: hsl(0 0% 100%);
  --jsonforms-shadcn-wc-surface: hsl(0 0% 100%);
  --jsonforms-shadcn-wc-field-background: hsl(0 0% 100%);
  --jsonforms-shadcn-wc-text: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-label-color: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-muted: hsl(215.4 16.3% 46.9%);
  --jsonforms-shadcn-wc-muted-background: hsl(210 40% 96.1%);
  --jsonforms-shadcn-wc-border: hsl(214.3 31.8% 91.4%);
  --jsonforms-shadcn-wc-ring: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-primary: hsl(222.2 47.4% 11.2%);
  --jsonforms-shadcn-wc-primary-foreground: hsl(210 40% 98%);
  --jsonforms-shadcn-wc-danger: hsl(0 84.2% 60.2%);
  --jsonforms-shadcn-wc-danger-background: hsl(0 84.2% 60.2% / 0.1);
  --jsonforms-shadcn-background: var(--jsonforms-shadcn-wc-background);
  --jsonforms-shadcn-surface: var(--jsonforms-shadcn-wc-surface);
  --jsonforms-shadcn-field-background: var(--jsonforms-shadcn-wc-field-background);
  --jsonforms-shadcn-text: var(--jsonforms-shadcn-wc-text);
  --jsonforms-shadcn-label-color: var(--jsonforms-shadcn-wc-label-color);
  --jsonforms-shadcn-muted: var(--jsonforms-shadcn-wc-muted);
  --jsonforms-shadcn-muted-background: var(--jsonforms-shadcn-wc-muted-background);
  --jsonforms-shadcn-border: var(--jsonforms-shadcn-wc-border);
  --jsonforms-shadcn-ring: var(--jsonforms-shadcn-wc-ring);
  --jsonforms-shadcn-primary: var(--jsonforms-shadcn-wc-primary);
  --jsonforms-shadcn-primary-foreground: var(--jsonforms-shadcn-wc-primary-foreground);
  --jsonforms-shadcn-danger: var(--jsonforms-shadcn-wc-danger);
  --jsonforms-shadcn-danger-background: var(--jsonforms-shadcn-wc-danger-background);
  color: var(--jsonforms-shadcn-text);
  background: var(--jsonforms-shadcn-surface);
}

.jsonforms-shadcn-webcomponent
  :is(
    .jsonforms-shadcn-control,
    .jsonforms-shadcn-mixed,
    .jsonforms-shadcn-group,
    .jsonforms-shadcn-array-list,
    .jsonforms-shadcn-categorization,
    .jsonforms-shadcn-additional-properties
  ) {
  --jsonforms-shadcn-background: var(--jsonforms-shadcn-wc-background);
  --jsonforms-shadcn-surface: var(--jsonforms-shadcn-wc-surface);
  --jsonforms-shadcn-field-background: var(--jsonforms-shadcn-wc-field-background);
  --jsonforms-shadcn-text: var(--jsonforms-shadcn-wc-text);
  --jsonforms-shadcn-label-color: var(--jsonforms-shadcn-wc-label-color);
  --jsonforms-shadcn-muted: var(--jsonforms-shadcn-wc-muted);
  --jsonforms-shadcn-muted-background: var(--jsonforms-shadcn-wc-muted-background);
  --jsonforms-shadcn-border: var(--jsonforms-shadcn-wc-border);
  --jsonforms-shadcn-ring: var(--jsonforms-shadcn-wc-ring);
  --jsonforms-shadcn-primary: var(--jsonforms-shadcn-wc-primary);
  --jsonforms-shadcn-primary-foreground: var(--jsonforms-shadcn-wc-primary-foreground);
  --jsonforms-shadcn-danger: var(--jsonforms-shadcn-wc-danger);
  --jsonforms-shadcn-danger-background: var(--jsonforms-shadcn-wc-danger-background);
}

.jsonforms-shadcn-webcomponent.dark {
  color-scheme: dark;
  --jsonforms-shadcn-wc-background: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-surface: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-field-background: hsl(222.2 84% 4.9%);
  --jsonforms-shadcn-wc-text: hsl(210 40% 98%);
  --jsonforms-shadcn-wc-label-color: hsl(210 40% 98%);
  --jsonforms-shadcn-wc-muted: hsl(215 20.2% 65.1%);
  --jsonforms-shadcn-wc-muted-background: hsl(217.2 32.6% 17.5%);
  --jsonforms-shadcn-wc-border: hsl(217.2 32.6% 17.5%);
  --jsonforms-shadcn-wc-ring: hsl(212.7 26.8% 83.9%);
  --jsonforms-shadcn-wc-primary: hsl(210 40% 98%);
  --jsonforms-shadcn-wc-primary-foreground: hsl(222.2 47.4% 11.2%);
  --jsonforms-shadcn-button-background: var(--jsonforms-shadcn-wc-background);
}

.jsonforms-resolving-schema {
  padding: 1rem;
  color: var(--jsonforms-shadcn-muted);
}
</style>

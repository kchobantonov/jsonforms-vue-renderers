<template>
  <StyleProvider :container="shadowRoot">
    <ConfigProvider
      :theme="themeConfig"
      :direction="rtlEnabled ? 'rtl' : 'ltr'"
      :get-popup-container="getPopupContainer"
    >
      <div
        ref="root"
        class="jsonforms-antdv-webcomponent"
        :class="{ dark: effectiveDark }"
        :dir="rtlEnabled ? 'rtl' : 'ltr'"
      >
        <SlotElement name="styles"></SlotElement>

        <DynamicElement tag="style" type="text/css">
          {{ customStyleToUse }}
        </DynamicElement>

        <SlotElement name="form-header">
          <!-- Place custom content inside <div slot="form-header"></div> within <jsonforms-vue-antdv> to fill this slot -->
        </SlotElement>

        <ResolvedJsonForms
          part="json-forms"
          :state="state"
          @change="onChange"
          @validity-change="$emit('validity-change', $event)"
          @handle-action="onHandleAction"
        />

        <SlotElement name="form-footer">
          <!-- Place custom content inside <div slot="form-footer"></div> within <jsonforms-vue-antdv> to fill this slot -->
        </SlotElement>
      </div>
    </ConfigProvider>
  </StyleProvider>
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
  antdvExtendedRenderers,
  antdvExtendedCells,
  ResolvedJsonForms,
} from '@chobantonov/jsonforms-vue-antdv-extended-renderers';
import { antdvCells, antdvRenderers } from '@chobantonov/jsonforms-vue-antdv-renderers';
import type { ValidationMode } from '@jsonforms/core';
import { ConfigProvider, StyleProvider, theme as antdTheme } from 'ant-design-vue';
import {
  computed,
  markRaw,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  type SetupContext,
  useShadowRoot,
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
const shadowRoot = useShadowRoot() ?? undefined;
const prefersDark = ref(false);
let mediaQuery: MediaQueryList | undefined;

const renderers = markRaw([...antdvRenderers, ...antdvExtendedRenderers]);
const cells = markRaw([...antdvExtendedCells, ...antdvCells]);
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
const themeConfig = computed(() => ({
  algorithm: effectiveDark.value ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
}));
const getPopupContainer = (triggerNode?: HTMLElement) =>
  root.value ?? triggerNode?.parentElement ?? document.body;

useWebComponentChrome({
  customStyle: () => props.customStyle,
  fontNamespace: 'jsonforms-vue-antdv',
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
  color-scheme: light dark;
}

.jsonforms-antdv-webcomponent {
  box-sizing: border-box;
  min-width: 0;
  color-scheme: light;
  color: rgba(0, 0, 0, 0.88);
  background: #ffffff;
}

.jsonforms-antdv-webcomponent.dark {
  color-scheme: dark;
  color: rgba(255, 255, 255, 0.88);
  background: #141414;
}

.jsonforms-resolving-schema {
  padding: 1rem;
  color: rgba(0, 0, 0, 0.45);
}

.jsonforms-antdv-webcomponent.dark .jsonforms-resolving-schema {
  color: rgba(255, 255, 255, 0.45);
}

.jsonforms-resolve-error {
  padding: 1rem;
  border-radius: 6px;
  color: inherit;
  background: rgba(255, 77, 79, 0.12);
}
</style>

<template>
  <VInput
    v-model="model"
    :class="[
      'v-monaco-editor v-text-field',
      {
        'v-monaco-editor--prefixed': props.prefix,
        'v-monaco-editor--suffixed': props.suffix,
        'v-text-field--prefixed': props.prefix,
        'v-text-field--suffixed': props.suffix,
        'v-monaco-editor--auto-grow': props.autoGrow,
        'v-monaco-editor--no-resize': props.noResize || props.autoGrow,
        'v-input--plain-underlined': isPlainOrUnderlined,
      },
      props.class,
    ]"
    :style="props.style"
    v-bind="{ ...rootAttrs, ...inputProps }"
    :centerAffix="centerAffix"
    :focused="isFocused"
  >
    <template #default="{ id, isDisabled, isDirty, isReadonly, isValid, hasDetails }">
      <VField
        :style="{ '--v-monaco-editor-control-height': controlHeight }"
        @click="onControlClick"
        @mousedown="onControlMousedown"
        @click:clear="onClear"
        @click:prependInner="props['onClick:prependInner']"
        @click:appendInner="props['onClick:appendInner']"
        v-bind="fieldProps"
        :id="id.value"
        :active="isActive || isDirty.value"
        :centerAffix="centerAffix"
        :dirty="isDirty.value || props.dirty"
        :disabled="isDisabled.value"
        :focused="isFocused"
        :details="hasDetails.value"
        :error="isValid.value === false"
      >
        <template #default="{ props: { class: fieldClass, ...slotProps } }">
          <template v-if="props.prefix">
            <span class="v-text-field__prefix">{{ props.prefix }}</span>
          </template>

          <div
            v-show="!loadFailed"
            ref="containerRef"
            class="v-monaco-editor-input"
            :class="[fieldClass]"
            v-bind="{ ...slotProps, ...inputAttrs }"
            dir="ltr"
            :data-editor-shown="showEditor(isDirty.value)"
            :aria-disabled="isDisabled.value || undefined"
          ></div>
          <VAlert
            v-if="alertMessage"
            role="alert"
            type="error"
            variant="tonal"
            density="compact"
            :text="alertMessage"
          />

          <template v-if="props.suffix">
            <span class="v-text-field__suffix">{{ props.suffix }}</span>
          </template>
        </template>

        <template v-for="name in fieldSlotNames" :key="name" v-slot:[name]="slotProps">
          <slot :name="name" v-bind="slotProps" />
        </template>
      </VField>
    </template>
    <template v-if="hasDetails" #details="slotProps">
      <slot name="details" v-bind="slotProps" />

      <template v-if="hasCounter">
        <span />

        <VCounter
          :active="props.persistentCounter || isFocused"
          :value="counterValue"
          :max="max"
          :disabled="props.disabled"
        >
          <template #default="counterProps">
            <slot name="counter" v-bind="counterProps">{{ counterProps.counter }}</slot>
          </template>
        </VCounter>
      </template>
    </template>

    <!-- Forward all slots except `default` and `details` -->
    <template v-for="name in inputSlotNames" :key="name" v-slot:[name]="slotProps">
      <slot :name="name" v-bind="slotProps" />
    </template>
  </VInput>
</template>

<script setup lang="ts">
import * as monaco from 'monaco-editor';
// @ts-ignore -- Monaco does not publish declarations for its ESM token registry.
import { TokenizationRegistry } from 'monaco-editor/esm/vs/editor/common/languages.js';
import {
  captureMonacoInitialFocus,
  createMonacoPalette,
  monacoBaseColors,
  observeMonacoRowMetrics,
  resolveMonacoInteraction,
  setMonacoValuePreservingView,
  resolveMonacoRowCount,
  runMonacoInitActions,
  useMonacoJsonSchema,
  useMonacoFormDiagnostics,
  useMonacoMessages,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  toRaw,
  triggerRef,
  useAttrs,
  useSlots,
  watch,
  type Slots,
} from 'vue';
import { useTheme } from 'vuetify';
import { VAlert, VField, VInput, VCounter } from 'vuetify/components';

import '../../util/monaco-setup';
import { callEvent } from '../common';
import type { MonacoEditorProps } from './types';

// Props
const props = withDefaults(defineProps<MonacoEditorProps>(), {
  rows: 5,
  useGlobalTheme: false,
});
const attrs = useAttrs();
const slots: Slots = useSlots();
const emit = defineEmits([
  // useProxiedModel emits this event from Vuetify.
  // fallow-ignore-next-line unused-component-emit
  'update:modelValue',
  'focus',
  'blur',
  'click:control',
  'mousedown:control',
  'update:rows',
  'validation',
]);
const fieldSlotNames = computed<string[]>(() =>
  Object.keys(slots).filter((name: string) => name !== 'default'),
);
const inputSlotNames = computed<string[]>(() =>
  Object.keys(slots).filter((name: string) => name !== 'default' && name !== 'details'),
);

function isMonacoModel(val: any): val is monaco.editor.ITextModel {
  return val && typeof val.getValue === 'function' && typeof val.setValue === 'function';
}

const model = useProxiedModel(props, 'modelValue');
const messages = useMonacoMessages(() => props.label);
const loadFailed = ref(false);
const operationFailed = ref(false);
const alertMessage = computed(() => {
  if (loadFailed.value) return messages.value.loadError;
  if (operationFailed.value) return messages.value.runtimeError;
});
let syncingModel = false;
let ownedModel: monaco.editor.ITextModel | undefined;
let modelSubscription: monaco.IDisposable | undefined;
let palette: ReturnType<typeof createMonacoPalette> | undefined;
const modelUri = ref<string>();
const counterModel = shallowRef<monaco.editor.ITextModel | null>();
useMonacoJsonSchema(
  () => monaco.languages.json?.jsonDefaults,
  modelUri,
  () => (props.language === 'json' ? props.jsonSchema : undefined),
);
function defaultCounter(value: MonacoEditorProps['modelValue']) {
  return isMonacoModel(value) ? value.getValueLength() : (value ?? '').length;
}

function counterText(value: MonacoEditorProps['modelValue']) {
  return isMonacoModel(value) ? value.getValue() : value;
}

const counterValue = computed(() => {
  const value = counterModel.value === undefined ? model.value : counterModel.value;
  const count = props.counterValue;
  return typeof count === 'function' ? count(counterText(value)) : defaultCounter(value);
});
const max = computed(() => {
  if (attrs.maxlength) return attrs.maxlength as string | number;

  const counter = props.counter;
  if (!counter || counter === true) return undefined;
  return counter;
});

const hasCounter = computed(() => !!(slots.counter || props.counter || props.counterValue));
const hasDetails = computed(() => !!(hasCounter.value || slots.details));
const filteredAttrs = computed(() => filterInputAttrs(attrs));
const rootAttrs = computed(() => filteredAttrs.value[0]);
const inputAttrs = computed(() => filteredAttrs.value[1]);
const inputProps = computed(() => {
  const { modelValue: _, ...rest } = VInput.filterProps(props);
  return rest;
});
const interaction = computed(() =>
  resolveMonacoInteraction(Boolean(props.disabled), Boolean(props.readonly), props.options),
);
const readOnly = computed(() => interaction.value.readOnly);
const fieldProps = computed(() => ({
  ...VField.filterProps(props),
  clearable: props.clearable && !readOnly.value && !loadFailed.value,
}));

const editor = shallowRef<monaco.editor.IStandaloneCodeEditor | undefined>();
useMonacoFormDiagnostics(
  () => props.diagnosticsTarget,
  () => monaco,
  () => editor.value,
);
defineExpose({ editor });
const containerRef = ref<HTMLElement | null>(null);
const isActive = computed(() => props.persistentPlaceholder || isFocused.value || props.active);

function showEditor(dirty: boolean) {
  return dirty || props.dirty || isActive.value || (!props.label && !slots.label);
}

function onFocus() {
  if (editor.value && !props.disabled) {
    editor.value.focus();
    isFocused.value = true;
  }
}

function onControlClick(e: MouseEvent) {
  onFocus();
  emit('click:control', e);
}

function onControlMousedown(e: MouseEvent) {
  emit('mousedown:control', e);
  if (e.target === containerRef.value) return;
  onFocus();
  e.preventDefault();
}

function onClear(e: MouseEvent) {
  e.stopPropagation();
  if (!editor.value || readOnly.value) return;
  onFocus();
  nextTick(() => {
    if (!editor.value || readOnly.value) return;
    if (isMonacoModel(model.value)) {
      model.value.setValue('');
    } else {
      model.value = '';
    }
    callEvent(props['onClick:clear'], e);
  });
}

const isFocused = ref(false);
const contentRows = ref(1);
const rowMetrics = ref({ lineHeight: 20, verticalPadding: 0 });
const rows = computed(() =>
  resolveMonacoRowCount(
    {
      rows: Number(props.rows),
      autoGrow: props.autoGrow,
      minRows: props.minRows ?? Number(props.rows),
      maxRows: Number(props.maxRows ?? Number.MAX_SAFE_INTEGER),
    },
    contentRows.value,
  ),
);
const controlHeight = computed(() => {
  const { lineHeight, verticalPadding } = rowMetrics.value;
  const height = rows.value * lineHeight + verticalPadding;
  return `calc(${height}px + var(--v-field-input-padding-top) + var(--v-field-input-padding-bottom))`;
});

const isPlainOrUnderlined = computed(() => ['plain', 'underlined'].includes(props.variant));
const centerAffix = computed(() => rows.value === 1 && !isPlainOrUnderlined.value);

const vuetifyTheme = useTheme();

const selectedTheme = useResolvedVuetifyTheme(vuetifyTheme, () => props.theme);

function cssNumber(value: string | undefined): number | undefined {
  const parsed = parseFloat(value ?? '');
  return Number.isFinite(parsed) ? parsed : undefined;
}

function editorTypography(container: HTMLElement) {
  const parent = container.parentElement;
  if (!parent) return {};
  const style = getComputedStyle(parent);
  return {
    fontFamily: style.fontFamily,
    fontSize: cssNumber(style.fontSize),
    lineHeight: cssNumber(style.lineHeight),
    letterSpacing: cssNumber(style.letterSpacing),
  };
}

function selectModel(value: monaco.editor.ITextModel | string) {
  // Passing an explicit model lets this wrapper track which models it must dispose.
  if (typeof value === 'string') {
    ownedModel = monaco.editor.createModel(value, props.language);
    return ownedModel;
  }
  ownedModel = undefined;
  return value;
}

function replaceModel(
  instance: monaco.editor.IStandaloneCodeEditor,
  value: monaco.editor.ITextModel | string,
) {
  const previous = ownedModel;
  instance.setModel(selectModel(value));
  previous?.dispose();
}

function syncModelText(instance: monaco.editor.IStandaloneCodeEditor, text: string) {
  if (!ownedModel) {
    replaceModel(instance, text);
    return;
  }
  if (instance.getValue() === text) return;
  syncingModel = true;
  try {
    setMonacoValuePreservingView(instance, text);
  } finally {
    syncingModel = false;
  }
}

watch(
  () => toRaw(model.externalValue) ?? '',
  (next) => {
    const instance = editor.value;
    if (!instance) return;
    if (typeof next === 'string') syncModelText(instance, next);
    else if (instance.getModel() !== next) replaceModel(instance, next);
  },
);
watch(rows, (val) => {
  emit('update:rows', val);
});

onBeforeUnmount(() => {
  modelSubscription?.dispose();
  palette?.dispose();
  editor.value?.dispose();
  editor.value = undefined;
  ownedModel?.dispose();
  ownedModel = undefined;
});

function createEditor(container: HTMLElement) {
  const updateOptions = props.options ?? {};
  const selected = selectModel(toRaw(model.value) ?? '');
  return monaco.editor.create(container, {
    ...editorTypography(container),
    minimap: { enabled: false },
    scrollbar: { vertical: 'auto', horizontal: 'auto' },
    // Monaco 0.52 can reject an outstanding occurrence lookup when its model is removed.
    occurrencesHighlight: 'off',
    ...updateOptions,
    ariaLabel: updateOptions.ariaLabel || messages.value.label,
    // props that should not be updated by options
    useShadowDOM: true,
    model: selected,
    value: undefined,
    language: props.language,
    ...interaction.value,
    automaticLayout: true,
    fixedOverflowWidgets: false,
    theme: undefined,
    autoDetectHighContrast: undefined,
    extraEditorClassName: `v-monaco-theme-${selectedTheme.value.name}`,
  });
}

function observeEditor(instance: monaco.editor.IStandaloneCodeEditor) {
  observeMonacoRowMetrics(instance, monaco.editor.EditorOption, (metrics) => {
    rowMetrics.value = metrics;
  });

  setupValidationListener(instance);

  const updateModel = () => {
    const current = instance.getModel();
    counterModel.value = current;
    modelUri.value = current?.uri.toString();
    contentRows.value = current?.getLineCount() ?? 1;
  };
  updateModel();
  modelSubscription = instance.onDidChangeModel(updateModel);

  instance.onDidChangeModelContent(() => {
    contentRows.value = instance.getModel()?.getLineCount() ?? 1;
    // Edits can change a host-owned model without changing its identity.
    triggerRef(counterModel);
    if (syncingModel) return;
    if (isMonacoModel(model.value)) {
      model.value = instance.getModel();
    } else {
      model.value = instance.getValue();
    }
  });

  instance.onDidFocusEditorWidget(() => {
    isFocused.value = true;
    emit('focus');
  });

  instance.onDidBlurEditorWidget(() => {
    isFocused.value = false;
    emit('blur');
  });
}

onMounted(() => {
  const container = containerRef.value;
  if (!container) return;
  const mayFocus =
    props.autofocus === true && !props.disabled ? captureMonacoInitialFocus(container) : undefined;

  try {
    editor.value = createEditor(container);
  } catch (error) {
    ownedModel?.dispose();
    ownedModel = undefined;
    loadFailed.value = true;
    console.warn('Monaco editor could not be created', error);
    return;
  }
  syncPalette();
  observeEditor(editor.value);

  if (mayFocus)
    void nextTick(() => {
      if (!props.disabled && mayFocus()) onFocus();
    });
  if (props.initActions?.length) void nextTick(initializeActions);
});

async function initializeActions() {
  const instance = editor.value;
  if (!instance || !props.initActions) return;
  try {
    await runMonacoInitActions(instance, props.initActions, () => editor.value !== instance);
  } catch (error) {
    if (!editor.value) return;
    operationFailed.value = true;
    console.warn('Monaco editor initialization failed', error);
  }
}

function syncPalette() {
  const instance = editor.value;
  const surface = instance?.getDomNode();
  if (!surface) return;
  const { name, dark } = selectedTheme.value;
  const colors = vuetifyTheme.computedThemes.value[name]?.colors;
  instance?.updateOptions({ extraEditorClassName: `v-monaco-theme-${name}` });
  if (props.useGlobalTheme && colors) {
    setGlobalPalette(name, colors, dark);
    return;
  }
  const custom = name === 'light' || name === 'dark' ? undefined : colors;
  palette ??= createMonacoPalette(surface, TokenizationRegistry);
  palette.update(
    { ...monacoBaseColors(dark), ...(custom && monacoColorsFromVuetify(custom)) },
    dark,
  );
}

function setGlobalPalette(name: string, colors: Colors, dark: boolean) {
  palette?.dispose();
  palette = undefined;
  // Monaco restricts registry names to alphanumerics and hyphens.
  const encoded = name
    .split('')
    .map((unit) => unit.charCodeAt(0).toString(16))
    .join('-');
  const id = `jsonforms-vuetify-${encoded}`;
  monaco.editor.defineTheme(id, {
    base: dark ? 'vs-dark' : 'vs',
    inherit: true,
    rules: [],
    colors: monacoColorsFromVuetify(colors),
  });
  monaco.editor.setTheme(id);
}

function monacoColorsFromVuetify(themeColors: Colors) {
  const colors: Record<string, string> = {};
  const vuetifyColors = Object.fromEntries(
    Object.entries(themeColors).map(([name, color]) => [name, RGBtoHex(parseColor(color))]),
  );
  const primary = vuetifyColors.primary?.slice(0, 7);

  const mapping: Record<string, string | undefined> = {
    // Editor text and background
    'editor.background': vuetifyColors.surface,
    'editor.foreground': vuetifyColors['on-surface'],
    'editor.lineHighlightBackground': vuetifyColors['surface-light'],
    'editor.lineHighlightBorder': vuetifyColors['surface-bright'],

    // Line numbers
    'editorLineNumber.foreground': vuetifyColors['on-surface-variant'],
    'editorLineNumber.activeForeground': vuetifyColors.primary,

    // Cursor & selection
    'editorCursor.foreground': vuetifyColors.primary,
    'editor.selectionBackground': primary && `${primary}33`,
    'editor.selectionHighlightBackground': primary && `${primary}22`,

    // Editor gutter (breakpoints, modified lines)
    'editorGutter.background': vuetifyColors['surface-light'],
    'editorGutter.modifiedBackground': vuetifyColors.secondary,
    'editorGutter.addedBackground': vuetifyColors.primary,
    'editorGutter.deletedBackground': vuetifyColors.error,

    // Editor widgets (command palette, hover, suggestions)
    'editorWidget.background': vuetifyColors['surface-light'],
    'editorWidget.border': vuetifyColors['surface-bright'],
    'editorSuggestWidget.background': vuetifyColors.surface,
    'editorSuggestWidget.border': vuetifyColors['surface-bright'],
    'editorSuggestWidget.selectedBackground': vuetifyColors['surface-light'],
    'editorHoverWidget.background': vuetifyColors.surface,
    'editorHoverWidget.border': vuetifyColors['surface-bright'],

    // Scrollbar
    'scrollbarSlider.background': vuetifyColors['surface-light'],
    'scrollbarSlider.hoverBackground': vuetifyColors['surface-bright'],
    'scrollbarSlider.activeBackground': vuetifyColors.primary,

    // Minimap
    'minimap.background': vuetifyColors.surface,
    'minimap.selectionHighlight': primary && `${primary}33`,
    'minimap.findMatchHighlight': primary && `${primary}22`,
    'minimapSlider.background': vuetifyColors['surface-light'],
    'minimapSlider.hoverBackground': vuetifyColors['surface-bright'],
    'minimapSlider.activeBackground': vuetifyColors.primary,

    // Overview ruler (error/warning markers)
    'editorOverviewRuler.border': vuetifyColors['surface-bright'],
    'editorOverviewRuler.errorForeground': vuetifyColors.error,
    'editorOverviewRuler.warningForeground': vuetifyColors.warning,
    'editorOverviewRuler.infoForeground': vuetifyColors.info,

    // Other UI (context menu, menu selections)
    'menu.background': vuetifyColors.surface,
    'menu.selectionBackground': vuetifyColors['surface-light'],
    'menu.selectionForeground': vuetifyColors['on-surface'],
  };

  // Only include defined colors
  Object.entries(mapping).forEach(([key, value]) => {
    if (value !== undefined) colors[key] = value;
  });

  return colors;
}

// Watch for language changes
watch(
  () => props.language,
  (language) => {
    if (editor.value && language) {
      const model = editor.value.getModel();
      if (model) {
        monaco.editor.setModelLanguage(model, language);
      }
    }
  },
);

watch([selectedTheme, vuetifyTheme.computedThemes, () => props.useGlobalTheme], syncPalette);

watch(
  () => [props.options, messages.value.label, interaction.value] as const,
  ([options, label]) => {
    if (!editor.value) return;

    const {
      value,
      model,
      language,
      automaticLayout,
      fixedOverflowWidgets,
      theme,
      useShadowDOM,
      extraEditorClassName,
      ...updatedOptions
    } = options ?? {};
    editor.value.updateOptions({
      ...updatedOptions,
      ariaLabel: options?.ariaLabel || label,
      ...interaction.value,
    });
  },
  { deep: true },
);

// setup validation listeners
function setupValidationListener(editor: monaco.editor.IStandaloneCodeEditor) {
  const disposable = monaco.editor.onDidChangeMarkers((uris) => {
    const model = editor.getModel();
    if (!model) return;

    if (!uris.find((uri) => uri.toString() === model.uri.toString())) return;

    const markers = monaco.editor.getModelMarkers({ resource: model.uri });
    const errors = markers.map((m) => ({
      severity: m.severity,
      message: m.message,
      startLineNumber: m.startLineNumber,
      startColumn: m.startColumn,
      endLineNumber: m.endLineNumber,
      endColumn: m.endColumn,
    }));

    emit('validation', errors);
  });

  onBeforeUnmount(() => {
    disposable.dispose();
  });
}
</script>

<script lang="ts">
import { useResolvedVuetifyTheme } from '../../util/useResolvedVuetifyTheme';
import { useProxiedModel } from 'vuetify/lib/composables/proxiedModel.mjs';
import type { Colors } from 'vuetify/lib/composables/theme.mjs';
import { parseColor, RGBtoHex } from 'vuetify/lib/util/colorUtils.mjs';
import { filterInputAttrs } from 'vuetify/lib/util/helpers.mjs';
import './VMonacoEditor.sass';
</script>

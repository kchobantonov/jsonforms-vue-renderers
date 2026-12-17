<template>
  <div
    ref="root"
    class="jsonforms-monaco-editor"
    :class="{
      'jsonforms-monaco-editor--disabled': disabled,
      'jsonforms-monaco-editor--invalid': invalid,
      'jsonforms-monaco-editor--maximized': maximized,
    }"
    :style="{ '--jsonforms-monaco-height': editorHeight }"
    @keydown.capture="handleKeydown"
  >
    <p v-if="loadFailed" role="alert">{{ messages.loadError }}</p>
    <div
      v-else
      ref="container"
      class="jsonforms-monaco-editor__surface"
      dir="ltr"
      :aria-disabled="disabled || undefined"
    />
    <p v-if="operationFailed" role="alert" class="jsonforms-monaco-editor__message">
      {{ messages.runtimeError }}
    </p>
    <div v-if="!loadFailed" class="jsonforms-monaco-editor__maximize">
      <slot
        name="maximize"
        :label="maximizeLabel"
        :disabled="disabled && !maximized"
        :maximized="maximized"
        :toggle="toggleMaximized"
      >
        <button
          type="button"
          class="jsonforms-monaco-editor__fallback-button"
          :disabled="disabled && !maximized"
          :aria-label="maximizeLabel"
          :title="maximizeLabel"
          @mousedown.prevent
          @click="toggleMaximized"
        >
          <svg v-if="maximized" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M8 3v3a2 2 0 0 1-2 2H3M16 3v3a2 2 0 0 0 2 2h3M8 21v-3a2 2 0 0 0-2-2H3M16 21v-3a2 2 0 0 1 2-2h3"
            />
          </svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
          </svg>
        </button>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { JsonSchema } from '@jsonforms/core';
import type * as Monaco from 'monaco-editor';
import { captureMonacoInitialFocus } from '../monaco/initialFocus';
import {
  observeMonacoRowMetrics,
  resolveMonacoInteraction,
  resolveMonacoRowCount,
  setMonacoValuePreservingView,
  runMonacoInitActions,
} from '../renderers/monaco';
import { useMonacoJsonSchema } from '../util/monacoJsonSchema';
import {
  useMonacoFormDiagnostics,
  type MonacoDiagnosticsTarget,
} from '../util/monacoFormDiagnostics';
import 'monaco-editor/min/vs/editor/editor.main.css';
import { createMonacoPalette, monacoBaseColors } from '../util/monacoPalette';
import { useMonacoMessages } from '../util/monacoMessages';
import { ensureMonacoWorkers } from '../monaco/workers';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';

type EditorOptions = Omit<
  Monaco.editor.IStandaloneEditorConstructionOptions,
  'language' | 'model' | 'theme' | 'value'
>;

const props = withDefaults(
  defineProps<{
    id?: string;
    label?: string;
    modelValue: string;
    jsonSchema?: JsonSchema;
    diagnosticsTarget?: MonacoDiagnosticsTarget;
    language?: string;
    disabled?: boolean;
    readonly?: boolean;
    invalid?: boolean;
    autofocus?: boolean;
    placeholder?: string;
    rows?: number;
    minRows?: number;
    maxRows?: number;
    autoGrow?: boolean;
    options?: EditorOptions;
    initActions?: string[];
  }>(),
  {
    language: 'plaintext',
    disabled: false,
    readonly: false,
    invalid: false,
    autofocus: false,
    placeholder: '',
    rows: 8,
    minRows: 3,
    maxRows: 20,
    autoGrow: false,
    options: () => ({}),
    initActions: () => [],
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  focus: [];
  blur: [];
}>();

const root = ref<HTMLElement>();
const container = ref<HTMLElement>();
const maximized = ref(false);
const loadFailed = ref(false);
const operationFailed = ref(false);
const messages = useMonacoMessages(() => props.label);
const maximizeLabel = computed(() =>
  maximized.value ? messages.value.restore : messages.value.maximize,
);
const contentRows = ref(props.rows);
const rowMetrics = ref({ lineHeight: 20, verticalPadding: 0 });
let runtime: typeof Monaco | undefined;
let editor: Monaco.editor.IStandaloneCodeEditor | undefined;
const diagnosticEditor = shallowRef<Monaco.editor.IStandaloneCodeEditor>();
useMonacoFormDiagnostics(
  () => props.diagnosticsTarget,
  () => runtime,
  () => diagnosticEditor.value,
);
let changeSubscription: Monaco.IDisposable | undefined;
let focusSubscription: Monaco.IDisposable | undefined;
let blurSubscription: Monaco.IDisposable | undefined;
let configurationSubscription: Monaco.IDisposable | undefined;
let resizeObserver: ResizeObserver | undefined;
let themeObserver: MutationObserver | undefined;
let palette: ReturnType<typeof createMonacoPalette> | undefined;
let mediaQuery: MediaQueryList | undefined;
let syncingModel = false;
let disposed = false;
const modelUri = ref<string>();
useMonacoJsonSchema(
  () => runtime?.languages.json?.jsonDefaults,
  modelUri,
  () => (props.language === 'json' ? props.jsonSchema : undefined),
);

const editorHeight = computed(() => {
  const { lineHeight, verticalPadding } = rowMetrics.value;
  return `${resolveMonacoRowCount(props, contentRows.value) * lineHeight + verticalPadding}px`;
});

const updateContentRows = () => {
  contentRows.value = editor?.getModel()?.getLineCount() ?? props.rows;
};

const themeParent = (element: Element): Element | null => {
  const parent = element.assignedSlot ?? element.parentElement;
  if (parent) return parent;
  const tree = element.getRootNode();
  return tree instanceof ShadowRoot ? tree.host : null;
};

const findDarkAncestor = (element: Element): boolean => {
  for (let current: Element | null = element; current; current = themeParent(current)) {
    if (
      current.classList.contains('dark') ||
      current.classList.contains('app-dark') ||
      current.getAttribute('data-theme') === 'dark'
    ) {
      return true;
    }
  }
  return false;
};

const prefersDarkColorScheme = (colorScheme: string, preferredDark: boolean) => {
  const schemes = colorScheme.trim().split(/\s+/);
  if (schemes.includes('light')) return schemes.includes('dark') && preferredDark;
  if (schemes.includes('dark')) return true;
};

const isDark = () => {
  const preferredDark = Boolean(mediaQuery?.matches);
  const element = root.value;
  if (!element) return preferredDark;
  return (
    prefersDarkColorScheme(getComputedStyle(element).colorScheme, preferredDark) ??
    (findDarkAncestor(element) || preferredDark)
  );
};

const syncTheme = () => {
  const dark = isDark();
  palette?.update(monacoBaseColors(dark), dark);
};

const observeThemeSources = () => {
  themeObserver = new MutationObserver(syncTheme);
  for (let current: Element | null = root.value ?? null; current; current = themeParent(current)) {
    themeObserver.observe(current, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'data-jsonforms-color-scheme', 'style'],
    });
  }
};

const toggleMaximized = () => {
  if (props.disabled && !maximized.value) return;
  maximized.value = !maximized.value;
  void nextTick(() => {
    editor?.layout();
    if (!props.disabled) editor?.focus();
  });
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && maximized.value) {
    event.preventDefault();
    event.stopPropagation();
    toggleMaximized();
  }
};

function currentEditorOptions() {
  return {
    placeholder: props.placeholder || undefined,
    ...props.options,
    automaticLayout: true,
    ...resolveMonacoInteraction(props.disabled, props.readonly, props.options),
    ariaLabel: props.options.ariaLabel || messages.value.label,
  };
}

async function mountEditor(mayFocus: (() => boolean) | undefined) {
  const [monaco, { TokenizationRegistry }] = await Promise.all([
    // @ts-ignore -- The peer's ESM entry has no matching declaration entry.
    import('monaco-editor/esm/vs/editor/editor.main.js') as Promise<typeof Monaco>,
    // @ts-ignore -- Monaco does not publish declarations for its ESM token registry.
    import('monaco-editor/esm/vs/editor/common/languages.js'),
  ]);
  if (disposed || !container.value) return;
  runtime = monaco;
  ensureMonacoWorkers();
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  mediaQuery.addEventListener('change', syncTheme);
  observeThemeSources();

  editor = monaco.editor.create(container.value!, {
    minimap: { enabled: false },
    fontSize: 13,
    formatOnPaste: true,
    scrollBeyondLastLine: false,
    // Monaco 0.52 may reject a pending occurrence lookup when the editor is removed.
    occurrencesHighlight: 'off',
    ...currentEditorOptions(),
    value: props.modelValue,
    model: undefined,
    language: props.language,
    theme: undefined,
    autoDetectHighContrast: undefined,
  });
  const surface = editor.getDomNode();
  if (surface) palette = createMonacoPalette(surface, TokenizationRegistry);
  modelUri.value = editor.getModel()?.uri.toString();
  diagnosticEditor.value = editor;
  changeSubscription = editor.onDidChangeModelContent(() => {
    updateContentRows();
    if (!syncingModel) emit('update:modelValue', editor!.getValue());
  });
  focusSubscription = editor.onDidFocusEditorWidget(() => emit('focus'));
  blurSubscription = editor.onDidBlurEditorWidget(() => emit('blur'));
  configurationSubscription = observeMonacoRowMetrics(
    editor,
    monaco.editor.EditorOption,
    (metrics) => {
      rowMetrics.value = metrics;
    },
  );
  resizeObserver = new ResizeObserver(() => editor?.layout());
  resizeObserver.observe(root.value!);
  updateContentRows();
  syncTheme();
  await nextTick();
  if (disposed) return;
  if (!props.disabled && mayFocus?.()) editor.focus();
  if (props.initActions.length)
    await runMonacoInitActions(editor, props.initActions, () => disposed);
}

onMounted(() => {
  const mayFocus =
    props.autofocus === true && !props.disabled && container.value
      ? captureMonacoInitialFocus(container.value)
      : undefined;
  void mountEditor(mayFocus).catch((error) => {
    if (!disposed) {
      if (!editor) loadFailed.value = true;
      else operationFailed.value = true;
      console.warn('Monaco editor initialization failed', error);
    }
  });
});

watch(
  () => props.modelValue,
  (value) => {
    if (!editor || editor.getValue() === value) return;
    syncingModel = true;
    try {
      setMonacoValuePreservingView(editor, value);
    } finally {
      syncingModel = false;
    }
  },
);
watch(
  () => props.language,
  (language) => {
    const model = editor?.getModel();
    if (model) runtime?.editor.setModelLanguage(model, language);
  },
);
watch(
  () =>
    [
      props.disabled,
      props.readonly,
      props.placeholder,
      props.options,
      messages.value.label,
    ] as const,
  () => editor?.updateOptions(currentEditorOptions()),
  { deep: true },
);
watch(editorHeight, () => void nextTick(() => editor?.layout()));

onBeforeUnmount(() => {
  disposed = true;
  diagnosticEditor.value = undefined;
  mediaQuery?.removeEventListener('change', syncTheme);
  themeObserver?.disconnect();
  palette?.dispose();
  resizeObserver?.disconnect();
  changeSubscription?.dispose();
  focusSubscription?.dispose();
  blurSubscription?.dispose();
  configurationSubscription?.dispose();
  editor?.dispose();
});

defineExpose({
  get editor() {
    return editor;
  },
  layout: () => editor?.layout(),
});
</script>

<style>
.jsonforms-monaco-editor {
  --jsonforms-monaco-border: #d1d5db;
  --jsonforms-monaco-focus: #2563eb;
  --jsonforms-monaco-radius: 0.375rem;
  background: var(--jsonforms-monaco-background, Canvas);
  border: 1px solid var(--jsonforms-monaco-border);
  border-radius: var(--jsonforms-monaco-radius);
  color: var(--jsonforms-monaco-foreground, CanvasText);
  height: var(--jsonforms-monaco-height);
  min-width: 0;
  overflow: hidden;
  position: relative;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
  width: 100%;
}

.jsonforms-monaco-editor:focus-within {
  border-color: var(--jsonforms-monaco-focus);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--jsonforms-monaco-focus) 20%, transparent);
}

.jsonforms-monaco-editor--invalid {
  --jsonforms-monaco-border: var(--jsonforms-monaco-error, #dc2626);
}

.jsonforms-monaco-editor--disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.jsonforms-monaco-editor__surface {
  height: 100%;
  min-height: 0;
  width: 100%;
}

.jsonforms-monaco-editor__message {
  background: var(--jsonforms-monaco-background, Canvas);
  border-top: 1px solid var(--jsonforms-monaco-border);
  bottom: 0;
  inset-inline: 0;
  margin: 0;
  padding: 0.5rem;
  position: absolute;
}

.jsonforms-monaco-editor__maximize {
  inset-block-start: 0.375rem;
  inset-inline-end: 0.75rem;
  opacity: 0;
  position: absolute;
  transition: opacity 0.15s ease;
  z-index: 5;
}

.jsonforms-monaco-editor__fallback-button {
  align-items: center;
  background: var(--jsonforms-monaco-button-background, color-mix(in srgb, Canvas 88%, CanvasText));
  border: 1px solid var(--jsonforms-monaco-border);
  border-radius: calc(var(--jsonforms-monaco-radius) - 2px);
  color: inherit;
  cursor: pointer;
  display: flex;
  height: 1.75rem;
  justify-content: center;
  padding: 0;
  transition: background-color 0.15s ease;
  width: 1.75rem;
}

.jsonforms-monaco-editor:hover .jsonforms-monaco-editor__maximize,
.jsonforms-monaco-editor:focus-within .jsonforms-monaco-editor__maximize,
.jsonforms-monaco-editor--maximized .jsonforms-monaco-editor__maximize {
  opacity: 1;
}

.jsonforms-monaco-editor__fallback-button:hover {
  background: var(
    --jsonforms-monaco-button-hover-background,
    color-mix(in srgb, Canvas 78%, CanvasText)
  );
}

.jsonforms-monaco-editor__fallback-button svg {
  fill: none;
  height: 1rem;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
  width: 1rem;
}

.jsonforms-monaco-editor--maximized {
  border-radius: 0;
  height: 100vh;
  inset: 0;
  position: fixed;
  width: 100vw;
  z-index: 10000;
}
</style>

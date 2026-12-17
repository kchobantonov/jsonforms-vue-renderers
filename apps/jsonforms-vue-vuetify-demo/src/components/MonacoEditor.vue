<script setup lang="ts">
import monaco, { type MonacoApi } from '../core/monaco';
import { useDemoMonacoPalette } from '@chobantonov/jsonforms-vue-demo-common';

import { computed, nextTick, onBeforeUnmount, onMounted, ref, toRaw, watch } from 'vue';
import { useTheme } from 'vuetify';

const container = ref<null | HTMLElement>(null);
let editor: monaco.editor.IStandaloneCodeEditor | null = null;
let changeListener: monaco.IDisposable | null = null;
let ownedModel: monaco.editor.ITextModel | undefined;
const theme = useTheme();
const attachPalette = useDemoMonacoPalette(() => theme.current.value.dark);

type DimensionValue =
  | `${number}px`
  | `${number}%`
  | `${number}vw`
  | `${number}vh`
  | `${number}vmin`
  | `${number}vmax`
  | 'auto'
  | 'fit-content'
  | 'inherit'
  | 'initial'
  | 'unset';

const props = withDefaults(
  defineProps<{
    modelValue?: monaco.editor.ITextModel | string;
    language?: string;
    height?: DimensionValue;
    width?: DimensionValue;
    options?: Record<string, any>;
    editorBeforeMount?: (api: MonacoApi) => void;
  }>(),
  {
    height: '100%',
    width: '100%',
  },
);
const emits = defineEmits(['update:modelValue']);
const style = computed(() => ({
  height: props.height,
  width: props.width,
}));
watch(style, () => {
  if (editor) {
    nextTick(() => editor?.layout());
  }
});

const resizeObserver = new ResizeObserver(() => {
  nextTick(() => {
    editor?.layout();
  });
});

onMounted(() => {
  props.editorBeforeMount?.(monaco);
  const options = { ...props.options };
  // Monaco's construction theme applies to every editor sharing the runtime.
  delete options.theme;
  const instance = monaco.editor.create(container.value!, {
    // Monaco's delayed occurrence highlighting can reject when an editor is disposed.
    occurrencesHighlight: 'off',
    ...options,
    model: selectModel(toRaw(props.modelValue) ?? ''),
  });
  editor = instance;
  attachPalette(instance.getDomNode());
  changeListener = instance.onDidChangeModelContent(() => {
    if (typeof props.modelValue === 'string') {
      emits('update:modelValue', instance.getValue());
    } else {
      emits('update:modelValue', instance.getModel());
    }
  });

  watch(
    () => toRaw(props.modelValue),
    (value) => syncModel(instance, value),
  );
  watch(() => props.language, updateOwnedLanguage);

  nextTick(() => editor?.layout());

  resizeObserver.observe(container.value!);
});

function selectModel(value: typeof props.modelValue) {
  if (typeof value === 'string') {
    ownedModel = monaco.editor.createModel(value, props.language);
    return ownedModel;
  }
  ownedModel = undefined;
  return value ?? null;
}

function syncModel(instance: monaco.editor.IStandaloneCodeEditor, value: typeof props.modelValue) {
  if (typeof value === 'string' && ownedModel) {
    if (ownedModel.getValue() !== value) ownedModel.setValue(value);
    return;
  }
  replaceModel(instance, value);
}

function replaceModel(
  instance: monaco.editor.IStandaloneCodeEditor,
  value: typeof props.modelValue,
) {
  if ((value ?? null) === instance.getModel()) return;
  const previous = ownedModel;
  instance.setModel(selectModel(value));
  previous?.dispose();
}

function updateOwnedLanguage(language: string | undefined) {
  if (ownedModel && language) monaco.editor.setModelLanguage(ownedModel, language);
}

onBeforeUnmount(() => {
  changeListener?.dispose();
  editor?.dispose();
  editor = null;
  ownedModel?.dispose();
  ownedModel = undefined;
  resizeObserver.disconnect();
});
</script>

<template>
  <div ref="container" :style="style" dir="ltr"></div>
</template>

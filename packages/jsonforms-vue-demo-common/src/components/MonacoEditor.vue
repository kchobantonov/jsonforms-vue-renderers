<template><div ref="container" class="monaco-host" /></template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import monaco from '../app/monaco';

const props = withDefaults(
  defineProps<{ modelValue: string; language?: string; dark?: boolean }>(),
  { language: 'json', dark: false },
);
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const container = ref<HTMLElement>();
let editor: monaco.editor.IStandaloneCodeEditor | undefined;
let subscription: monaco.IDisposable | undefined;
let observer: ResizeObserver | undefined;

onMounted(() => {
  editor = monaco.editor.create(container.value!, {
    value: props.modelValue,
    language: props.language,
    theme: props.dark ? 'vs-dark' : 'vs',
    automaticLayout: true,
    minimap: { enabled: false },
    formatOnPaste: true,
    // Delayed occurrence highlighting can reject when the workspace unmounts an editor.
    occurrencesHighlight: 'off',
    fontSize: 13,
    scrollBeyondLastLine: false,
  });
  subscription = editor.onDidChangeModelContent(() =>
    emit('update:modelValue', editor!.getValue()),
  );
  observer = new ResizeObserver(() => nextTick(() => editor?.layout()));
  observer.observe(container.value!);
});

watch(
  () => props.modelValue,
  (value) => {
    if (editor && editor.getValue() !== value) editor.setValue(value);
  },
);
watch(
  () => props.dark,
  (dark) => monaco.editor.setTheme(dark ? 'vs-dark' : 'vs'),
);
onBeforeUnmount(() => {
  subscription?.dispose();
  editor?.dispose();
  editor = undefined;
  observer?.disconnect();
});
</script>

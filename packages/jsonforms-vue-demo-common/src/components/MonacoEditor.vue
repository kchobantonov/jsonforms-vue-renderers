<template><div ref="container" class="monaco-host" dir="ltr" /></template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import monaco from '../app/monaco';
import { useDemoMonacoPalette } from '../app/useDemoMonacoPalette';

const props = withDefaults(defineProps<{ model: monaco.editor.ITextModel; dark?: boolean }>(), {
  dark: false,
});
const container = ref<HTMLElement>();
const attachPalette = useDemoMonacoPalette(() => props.dark);
let editor: monaco.editor.IStandaloneCodeEditor | undefined;
let observer: ResizeObserver | undefined;

onMounted(() => {
  editor = monaco.editor.create(container.value!, {
    model: props.model,
    automaticLayout: true,
    minimap: { enabled: false },
    formatOnPaste: true,
    // Delayed occurrence highlighting can reject when the workspace unmounts an editor.
    occurrencesHighlight: 'off',
    fontSize: 13,
    scrollBeyondLastLine: false,
  });
  attachPalette(editor.getDomNode());
  observer = new ResizeObserver(() => nextTick(() => editor?.layout()));
  observer.observe(container.value!);
});

watch(
  () => props.model,
  (model) => editor?.setModel(model),
);
onBeforeUnmount(() => {
  editor?.dispose();
  editor = undefined;
  observer?.disconnect();
});
</script>

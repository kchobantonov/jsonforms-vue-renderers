<template>
  <v-card>
    <v-toolbar color="transparent" density="compact">
      <v-toolbar-title tag="h2">{{ title }}</v-toolbar-title>
      <v-spacer />
      <v-btn
        v-tooltip="`Reload example ${title.toLowerCase()}`"
        icon="$reload"
        variant="text"
        :aria-label="`Reload ${title}`"
        @click="$emit('reload')"
      />
      <v-btn
        v-tooltip="`Apply changes to ${title.toLowerCase()}`"
        icon="$save"
        variant="text"
        :aria-label="`Apply ${title}`"
        @click="$emit('apply')"
      />
    </v-toolbar>
    <v-divider />
    <MonacoEditor
      v-model="model"
      language="json"
      height="60vh"
      class="example-editor"
      :editor-before-mount="configure"
    />
  </v-card>
</template>

<script setup lang="ts">
import type monaco from '../core/monaco';
import type { MonacoApi } from '../core/monaco';
import MonacoEditor from './MonacoEditor.vue';

defineProps<{ title: string; configure: (api: MonacoApi) => void }>();
defineEmits<{ reload: []; apply: [] }>();
const model = defineModel<monaco.editor.ITextModel>();
</script>

<style scoped>
.example-editor {
  min-height: 20rem;
  max-height: 50rem;
}
</style>

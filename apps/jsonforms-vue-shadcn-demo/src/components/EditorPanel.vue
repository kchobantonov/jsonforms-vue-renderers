<template>
  <div class="editor-panel panel">
    <div class="editor-heading">
      <h2>{{ title }}</h2>
      <div class="action-row">
        <Button variant="outline" type="button" @click="emit('reload')">Reload</Button>
        <Button type="button" @click="emit('apply')">Apply</Button>
      </div>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <MonacoEditor v-model="model" :dark="dark" />
  </div>
</template>

<script setup lang="ts">
import { MonacoEditor } from '@chobantonov/jsonforms-vue-demo-common';
import { Button } from '@jsonforms-vue-shadcn-ui/button';

defineProps<{ title: string; dark?: boolean; error?: string }>();
const emit = defineEmits<{ reload: []; apply: [] }>();
const model = defineModel<string>({ required: true });
</script>

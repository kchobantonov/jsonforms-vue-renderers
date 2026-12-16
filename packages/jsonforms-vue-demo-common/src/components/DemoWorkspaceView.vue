<template>
  <component :is="components.workspace" v-model="activeTab" v-bind="workspace">
    <template #demo>
      <div>
        <div class="jsonform-toolbar">
          <h2>JSON Forms</h2>
          <slot name="actions" />
        </div>
        <component :is="components.surface" :key="formKey" class="form-card">
          <component :is="components.form" />
        </component>
      </div>
    </template>
    <template #editor="{ tab }: EditorSlot">
      <component
        :is="components.editor"
        :model-value="editor.read(tab.key)"
        :title="tab.label"
        :dark="dark"
        :error="editor.errors?.[tab.key]"
        @update:model-value="editor.update(tab.key, $event)"
        @reload="editor.reload(tab.key)"
        @apply="editor.apply(tab.key)"
      />
    </template>
  </component>
</template>

<script setup lang="ts">
import type { Component } from 'vue';
import type { DemoWorkspaceProps, DemoWorkspaceSlots } from '../app/demoOptions';
import type { DemoEditorKind } from '../app/editorValue';

type EditorSlot = Parameters<DemoWorkspaceSlots['editor']>[0];

defineProps<{
  workspace: DemoWorkspaceProps;
  components: {
    workspace: Component;
    surface: Component | 'div';
    form: Component;
    editor: Component;
  };
  formKey: symbol;
  dark: boolean;
  editor: {
    read: (key: DemoEditorKind) => string;
    update: (key: DemoEditorKind, value: string) => void;
    reload: (key: DemoEditorKind) => void;
    apply: (key: DemoEditorKind) => void;
    errors?: Partial<Record<DemoEditorKind, string>>;
  };
}>();

const activeTab = defineModel<string>({ required: true });
</script>

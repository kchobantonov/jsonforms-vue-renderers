<template>
  <component :is="components.workspace" v-model="activeTab" v-bind="workspace">
    <template #demo>
      <div>
        <div v-show="!workspace.formOnly" class="jsonform-toolbar">
          <h2>JSON Forms</h2>
          <slot name="actions" />
        </div>
        <component :is="components.surface" :key="formKey" class="form-card">
          <DemoFontForms :enabled="fontExample">
            <template #remove="{ remove }">
              <slot name="remove-font-form" :remove="remove" />
            </template>
            <template #form="{ peer, customStyle }">
              <component :is="components.form" :peer="peer" :custom-style="customStyle" />
            </template>
          </DemoFontForms>
        </component>
      </div>
    </template>
    <template #editor="{ tab }: EditorSlot">
      <component
        :is="components.editor"
        :model="models[tab.key]"
        :title="tab.label"
        :dark="dark"
        :error="editor.errors?.[tab.key]"
        @reload="editor.reload(tab.key)"
        @apply="editor.apply(tab.key)"
      />
    </template>
  </component>
</template>

<script setup lang="ts">
import type { JsonFormsProps } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Component } from 'vue';
import type { DemoWorkspaceProps, DemoWorkspaceSlots } from '../app/demoOptions';
import type { DemoEditorKind } from '../app/editorValue';
import { useWorkspaceMonacoModels } from '../app/useWorkspaceMonacoModels';
import DemoFontForms from './DemoFontForms.vue';

type EditorSlot = Parameters<DemoWorkspaceSlots['editor']>[0];

const props = defineProps<{
  workspace: DemoWorkspaceProps;
  components: {
    workspace: Component;
    surface: Component | 'div';
    form: Component;
    editor: Component;
  };
  formKey: symbol;
  fontExample: boolean;
  dark: boolean;
  editor: {
    schema?: JsonFormsProps['schema'];
    read: (key: DemoEditorKind) => string;
    update: (key: DemoEditorKind, value: string) => void;
    reload: (key: DemoEditorKind) => void;
    apply: (key: DemoEditorKind) => void;
    errors?: Partial<Record<DemoEditorKind, string>>;
  };
}>();

const models = useWorkspaceMonacoModels(
  () => props.formKey,
  () => props.editor,
);
const activeTab = defineModel<string>({ required: true });
</script>

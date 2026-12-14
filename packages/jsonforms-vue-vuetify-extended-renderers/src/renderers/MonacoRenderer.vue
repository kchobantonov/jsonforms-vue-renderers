<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <dialog
      ref="surface"
      open
      class="monaco-wrapper"
      :role="isMaximized ? 'dialog' : 'group'"
      :aria-label="messages.label"
      @cancel.prevent="restore"
      @keydown.capture="handleKeydown"
    >
      <v-monaco-editor
        ref="editorRef"
        v-disabled-icon-focus
        :id="control.id + '-input'"
        :class="styles.control.input"
        :disabled="!control.enabled"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :label="computedLabel"
        :hint="control.description"
        :persistent-hint="persistentHint()"
        :required="control.required"
        :error-messages="draftMessage || control.errors"
        v-bind="monacoProps"
        :model-value="editorValue"
        :language="language"
        :readonly="control.readonly"
        :json-schema="draftSchema"
        :diagnostics-target="diagnosticsTarget"
        @update:model-value="onChange"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <template #append-inner>
          <v-btn
            type="button"
            icon
            size="small"
            variant="text"
            :disabled="!editorRef?.editor"
            :aria-label="isMaximized ? messages.restore : messages.maximize"
            @mousedown.prevent
            @click="toggleMaximize"
          >
            <v-icon>{{
              isMaximized ? icons.current.value.window_restore : icons.current.value.window_maximize
            }}</v-icon>
          </v-btn>
        </template>
      </v-monaco-editor>
    </dialog>
  </control-wrapper>
</template>

<script lang="ts">
import { useIcons } from '../icons';
import {
  fromMonacoEditorValue,
  resolveMonacoDiagnosticsTarget,
  resolveMonacoLanguage,
  resolveMonacoOptions,
  toMonacoEditorValue,
  useMonacoMessages,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useMixedJsonDraft } from '@chobantonov/jsonforms-vue-renderer-common';
import type { editor } from 'monaco-editor';
import type { ControlElement } from '@jsonforms/core';
import {
  type RendererProps,
  rendererProps,
  useJsonForms,
  useJsonFormsControl,
} from '@jsonforms/vue';
import {
  ControlWrapper,
  determineClearValue,
  DisabledIconFocus,
  useVuetifyControl,
} from '@jsonforms/vue-vuetify';
import { computed, defineAsyncComponent, defineComponent, h, nextTick, ref, watch } from 'vue';
import { VBtn, VIcon } from 'vuetify/components';

const VMonacoEditor = defineAsyncComponent({
  loader: () => import('../components/VMonacoEditor').then((m) => m.VMonacoEditor),
  errorComponent: defineComponent({
    setup() {
      const messages = useMonacoMessages(() => undefined);
      return () => h('p', { role: 'alert' }, messages.value.loadError);
    },
  }),
});

const controlRenderer = defineComponent({
  name: 'monaco-control-renderer',
  components: {
    ControlWrapper,
    VMonacoEditor,
    VBtn,
    VIcon,
  },
  directives: { DisabledIconFocus },
  props: { ...rendererProps<ControlElement>() },
  setup(props: RendererProps<ControlElement>) {
    const jsonforms = useJsonForms();
    const isMaximized = ref(false);
    const surface = ref<HTMLDialogElement>();
    const editorRef = ref<{ editor?: editor.IStandaloneCodeEditor }>();

    const clearValue = determineClearValue('');

    const control = useJsonFormsControl(props);
    const {
      active: wholeValue,
      text: draftText,
      schema: draftSchema,
      message: draftMessage,
      update,
    } = useMixedJsonDraft(control.control, control.handleChange);
    const options = computed(() => control.control.value.uischema.options);
    const language = computed(() =>
      wholeValue.value ? 'json' : resolveMonacoLanguage(options.value, jsonforms.core?.data),
    );
    const convertJson = computed(() => options.value?.convertJson === true);
    const diagnosticsTarget = computed(() =>
      resolveMonacoDiagnosticsTarget(control.control.value, convertJson.value, wholeValue.value),
    );
    const editorValue = computed(() =>
      wholeValue.value
        ? draftText.value
        : toMonacoEditorValue(control.control.value.data, language.value, convertJson.value),
    );
    const vuetifyControl = useVuetifyControl(control, (v) => v, 300);
    const monacoProps = computed(() => {
      const portable = resolveMonacoOptions(options.value);
      return {
        ...(portable.autoGrow ? { minRows: 3, maxRows: 20 } : {}),
        ...vuetifyControl.vuetifyProps('v-monaco-editor'),
        ...portable,
      };
    });

    const onChange = (value: string) => {
      if (wholeValue.value) return update(value);
      const next = fromMonacoEditorValue(value, language.value, convertJson.value);
      if (next.valid) {
        vuetifyControl.onChange(next.value === undefined ? clearValue : next.value);
      }
    };

    const messages = useMonacoMessages(() => vuetifyControl.computedLabel.value);
    const focusEditor = () => void nextTick(() => editorRef.value?.editor?.focus());

    const restore = () => {
      const dialog = surface.value;
      if (!dialog || !isMaximized.value) return;
      dialog.close();
      dialog.setAttribute('open', '');
      isMaximized.value = false;
      focusEditor();
    };
    const toggleMaximize = () => {
      if (isMaximized.value) return restore();
      const dialog = surface.value;
      if (!dialog || !editorRef.value?.editor) return;
      dialog.removeAttribute('open');
      dialog.showModal();
      isMaximized.value = true;
      focusEditor();
    };
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !isMaximized.value) return;
      event.preventDefault();
      event.stopPropagation();
      restore();
    };
    watch(surface, (dialog) => {
      if (!dialog) isMaximized.value = false;
    });

    const icons = useIcons();

    return {
      ...vuetifyControl,
      onChange,
      icons,
      isMaximized,
      editorRef,
      surface,
      messages,
      restore,
      handleKeydown,
      toggleMaximize,
      language,
      monacoProps,
      editorValue,
      draftSchema,
      diagnosticsTarget,
      draftMessage,
    };
  },
});

export default controlRenderer;
</script>

<style scoped>
.monaco-wrapper {
  background: transparent;
  border: 0;
  color: inherit;
  margin: 0;
  max-width: none;
  overflow: visible;
  padding: 0;
  position: relative;
  width: 100%;
}

.monaco-wrapper:modal {
  background: rgb(var(--v-theme-surface));
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100dvh;
  inset: 0;
  max-height: none;
  padding: 16px;
  position: fixed;
}

.monaco-wrapper:modal :deep(.v-monaco-editor) {
  flex: 1;
  grid-template-rows: minmax(0, 1fr) auto;
  min-height: 0;
}

.monaco-wrapper:modal :deep(.v-field__input) {
  height: 100%;
  resize: none;
}
</style>

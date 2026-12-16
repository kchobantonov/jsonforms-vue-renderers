<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="control.errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <div class="jsonforms-vuetify-file-actions">
      <VFileInput
        v-if="!inspectReadonly"
        ref="input"
        :id="`${control.id}-input`"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :error-messages="control.errors"
        v-bind="{
          class: controlBinding?.styles.control.input,
          ...inputPresentation,
          'aria-required': controlBinding?.controlWrapper.value.required,
          ...nativePickerProps,
        }"
        :disabled="!editable"
        :clearable="false"
        :multiple="multiple"
        :accept="accept"
        :model-value="multiple ? [] : selectedFile"
        @update:model-value="selectFile"
        @cancel="clear"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <template #append-inner>
          <FileDisplayName v-if="showDisplayName && displayName" :name="displayName" />
          <VBtn
            v-if="showClear"
            type="button"
            variant="text"
            size="small"
            icon="mdi-close-circle"
            :aria-label="clearLabel"
            @click.stop="clearAndFocus"
          />
        </template>
      </VFileInput>
      <FileCellFeedback v-if="compact && feedback" v-bind="feedback">
        <template #default="{ label, message, expanded, toggle, dismiss }">
          <VBtn
            type="button"
            variant="text"
            size="x-small"
            density="compact"
            icon="mdi-alert-outline"
            :aria-label="label"
            :title="message"
            :aria-expanded="expanded"
            @click.stop="toggle"
            @blur="dismiss"
          />
        </template>
      </FileCellFeedback>
    </div>
    <div v-if="reading" role="status">
      <VProgressLinear
        :indeterminate="progress === undefined"
        :model-value="progress ?? 0"
        aria-label="Attaching file"
      />
    </div>
    <VAlert v-if="feedback && !compact" :type="feedback.severity" :text="feedback.message" />
    <FileAttachmentList
      v-bind="attachmentList"
      :removable="clearable && canRemoveAt"
      @remove="removeAndFocus"
    >
      <template #remove="{ label, remove }">
        <VBtn
          type="button"
          variant="text"
          size="x-small"
          density="compact"
          icon="mdi-close"
          :aria-label="label"
          :title="label"
          @click.stop="remove"
        />
      </template>
    </FileAttachmentList>
  </component>
</template>

<script setup lang="ts">
import { useVuetifyControl, useVuetifyFieldPresentation } from '../util/controlFeedback';
import {
  FileAttachmentList,
  FileCellFeedback,
  FileDisplayName,
  useFileSelection,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useControlAppliedOptions,
  useControlOrCell,
  useControlOrCellWrapper,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue } from '@jsonforms/vue-vuetify';
import { computed, useTemplateRef } from 'vue';
import CellContent from '../cells/CellContent.vue';
import { useVuetifyExtendedCell } from '../cells/common';
import { VAlert, VBtn, VFileInput, VProgressLinear } from 'vuetify/components';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const input = useTemplateRef<InstanceType<typeof VFileInput>>('input');
const { binding, controlBinding, control } = useControlOrCell(
  props,
  useVuetifyControl,
  useVuetifyExtendedCell,
);
const appliedOptions = useControlAppliedOptions({ control });
const { compact, wrapper, wrapperProps } = useControlOrCellWrapper(
  props,
  { control: ControlWrapper, cell: CellContent, compactTable: true },
  controlBinding,
  appliedOptions,
);
const { clearable, handleFocus, handleBlur, vuetifyProps } = binding;
const nativePickerProps = computed(() => vuetifyProps('v-file-input'));
const fileControl = computed(() => ({
  ...control.value,
  enabled: control.value.enabled && nativePickerProps.value.disabled !== true,
}));
const inputPresentation = useVuetifyFieldPresentation(compact, controlBinding);
const {
  selectFiles,
  clear,
  clearAndFocus,
  removeAndFocus,
  showClear: clearAvailable,
  canRemoveAt,
  attachmentList,
  multiple,
  selectedFile,
  displayName,
  clearLabel,
  reading,
  feedback,
  progress,
  editable,
  inspectReadonly,
  accept,
} = useFileSelection(
  fileControl,
  appliedOptions,
  (value) => binding.handleChange(control.value.path, value),
  determineClearValue(''),
  () => nativeInput()?.focus(),
  () => props.schema,
);
const showDisplayName = computed(() => !multiple.value && displayName.value && !selectedFile.value);
const showClear = computed(() => clearAvailable.value && clearable.value);
function nativeInput() {
  return (input.value?.$el as HTMLElement | undefined)?.querySelector<HTMLInputElement>(
    'input[type="file"]',
  );
}
function selectFile(files: File | File[] | null) {
  selectFiles(files, nativeInput());
}
</script>

<style scoped>
.jsonforms-vuetify-file-actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}
.jsonforms-vuetify-file-actions :deep(.v-file-input) {
  flex: 1;
  min-inline-size: 0;
}
</style>

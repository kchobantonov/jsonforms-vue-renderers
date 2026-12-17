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
        :placeholder="appliedOptions.placeholder"
        :error-messages="control.errors"
        v-bind="{
          class: controlBinding?.styles.control.input,
          ...inputPresentation,
          'aria-required': controlBinding?.controlWrapper.value.required,
          ...cellNameProps,
          ...nativePickerProps,
        }"
        :disabled="!editable"
        :aria-invalid="chooserInvalid"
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
      <FileCellFeedback v-if="compact && feedback" v-bind="feedback" native-overlay>
        <template #default="{ label, message, expanded, triggerEvents }">
          <VTooltip
            :model-value="expanded"
            :text="message"
            :open-on-focus="false"
            :open-on-hover="false"
            :open-on-click="false"
          >
            <template #activator="{ props: activator }">
              <VBtn
                v-bind="mergeProps(activator, triggerEvents)"
                type="button"
                variant="text"
                size="x-small"
                density="compact"
                :color="feedback?.severity"
                :icon="severityIcon"
                :aria-label="label"
                :aria-expanded="expanded"
              />
            </template>
          </VTooltip>
        </template>
      </FileCellFeedback>
    </div>
    <div v-if="reading" role="status">
      <VProgressLinear
        :indeterminate="progress === undefined"
        :model-value="progress ?? 0"
        :aria-label="readingLabel"
      />
      <VBtn type="button" variant="text" size="small" @click="abortAndFocus">
        {{ abortLabel }}
      </VBtn>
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
import { useVuetifyControlOrCell, useVuetifyFieldPresentation } from '../util/controlFeedback';
import {
  FileAttachmentList,
  FileCellFeedback,
  FileDisplayName,
  useRendererFileSelection,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { determineClearValue } from '@jsonforms/vue-vuetify';
import { computed, mergeProps, useTemplateRef } from 'vue';
import { VAlert, VBtn, VFileInput, VProgressLinear, VTooltip } from 'vuetify/components';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const input = useTemplateRef<InstanceType<typeof VFileInput>>('input');
const { binding, controlBinding, control, appliedOptions, compact, wrapper, wrapperProps } =
  useVuetifyControlOrCell(props);
const { clearable, handleFocus, handleBlur, vuetifyProps } = binding;
const nativePickerProps = computed(() => vuetifyProps('v-file-input'));
const inputPresentation = useVuetifyFieldPresentation(compact, controlBinding);
const {
  selectFiles,
  clear,
  clearAndFocus,
  abortAndFocus,
  removeAndFocus,
  showClear: clearAvailable,
  canRemoveAt,
  attachmentList,
  multiple,
  selectedFile,
  displayName,
  fieldLabel,
  chooserInvalid,
  clearLabel,
  reading,
  readingLabel,
  abortLabel,
  feedback,
  progress,
  editable,
  inspectReadonly,
  accept,
} = useRendererFileSelection(control, appliedOptions, binding.handleChange, {
  clearValue: determineClearValue(''),
  focus: () => nativeInput()?.focus(),
  schema: () => props.schema,
  inCell: () => compact.value,
  disabled: () => nativePickerProps.value.disabled === true,
});
const showDisplayName = computed(() => !multiple.value && displayName.value && !selectedFile.value);
const showClear = computed(() => clearAvailable.value && clearable.value);
const cellNameProps = computed(() =>
  fieldLabel.value ? { 'aria-label': fieldLabel.value, 'aria-labelledby': null } : {},
);
function nativeInput() {
  return (input.value?.$el as HTMLElement | undefined)?.querySelector<HTMLInputElement>(
    'input[type="file"]',
  );
}
function selectFile(files: File | File[] | null) {
  selectFiles(files, nativeInput());
}
const severityIcon = computed(() =>
  feedback.value?.severity === 'error' ? 'mdi-alert-circle-outline' : 'mdi-alert-outline',
);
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

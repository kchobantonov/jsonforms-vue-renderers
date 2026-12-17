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
        :placeholder="pickerPresentation.placeholder"
        :dirty="pickerPresentation.dirty"
        :active="pickerPresentation.active"
        :multiple="multiple"
        :accept="accept"
        :model-value="multiple ? [] : selectedFile"
        @update:model-value="selectFile"
        @cancel="clear"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <template v-if="showStoredNames" #prepend-inner>
          <div class="jsonforms-vuetify-file-names">
            <FileAttachmentList
              v-bind="attachmentList"
              :names="storedNames"
              :removable="removeAttachment"
              @click.stop
              @remove="removeAndFocus"
            >
              <template #remove="{ label, remove }">
                <TextClearButton compact :label="label" :title="label" @clear="remove" />
              </template>
            </FileAttachmentList>
          </div>
        </template>
        <template v-if="showClear" #clear="{ props: actions }">
          <TextClearButton
            :compact="compact"
            :label="clearLabel"
            :title="clearLabel"
            :icon="nativePickerProps.clearIcon"
            @focus="actions.onFocus"
            @blur="actions.onBlur"
            @clear="clearAndFocus"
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
    <FileAttachmentList v-if="inspectReadonly" v-bind="attachmentList" :removable="false" />
  </component>
</template>

<script setup lang="ts">
import { useVuetifyControlOrCell, useVuetifyFieldPresentation } from '../util/controlFeedback';
import {
  FileAttachmentList,
  FileCellFeedback,
  useRendererFileSelection,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { determineClearValue } from '@jsonforms/vue-vuetify';
import { computed, mergeProps, useTemplateRef } from 'vue';
import { VAlert, VBtn, VFileInput, VProgressLinear, VTooltip } from 'vuetify/components';
import TextClearButton from '../components/TextClearButton.vue';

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
const storedNames = computed(() =>
  multiple.value ? attachmentList.value.names : displayName.value ? [displayName.value] : [],
);
const showStoredNames = computed(() => storedNames.value.length > 0 && !selectedFile.value);
const pickerPresentation = computed(() => ({
  placeholder: showStoredNames.value ? undefined : appliedOptions.value.placeholder,
  dirty: showStoredNames.value || nativePickerProps.value.dirty,
  active: showStoredNames.value || nativePickerProps.value.active,
}));
const removeAttachment = computed(() => multiple.value && clearable.value && canRemoveAt);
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
/* The selection slot requires a File model. Stored names come from the form data instead. */
.jsonforms-vuetify-file-actions
  :deep(.v-field__prepend-inner:has(> .jsonforms-vuetify-file-names)) {
  grid-area: field;
  min-inline-size: 0;
  align-items: center;
  padding: var(--v-field-input-padding-top) var(--v-field-padding-end)
    var(--v-field-input-padding-bottom) var(--v-field-padding-start);
}
.jsonforms-vuetify-file-names {
  min-inline-size: 0;
  max-inline-size: 100%;
  display: flex;
  z-index: 1;
}
.jsonforms-vuetify-file-names :deep(.jsonforms-file-attachments) {
  flex-wrap: nowrap;
}
@media (hover: hover) and (pointer: fine) {
  .jsonforms-vuetify-file-actions
    :deep(.v-field:not(:hover, :focus-within) [data-jsonforms-text-clear]) {
    opacity: 0;
    pointer-events: none;
  }
}
.jsonforms-vuetify-file-actions :deep(.v-field:focus-within .v-field__clearable) {
  opacity: 1;
}
</style>

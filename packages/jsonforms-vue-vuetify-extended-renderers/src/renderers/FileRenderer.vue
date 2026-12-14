<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="control.errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <VFileInput
      ref="input"
      :id="`${control.id}-input`"
      :disabled="!editable"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :error-messages="control.errors"
      v-bind="{ ...inputPresentation, ...vuetifyProps('v-file-input') }"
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
        <span v-if="showDisplayName" class="file-display-name" :title="displayName">{{
          displayName
        }}</span>
        <VBtn
          v-if="showClear"
          type="button"
          variant="text"
          size="small"
          icon="mdi-close-circle"
          :aria-label="clearLabel"
          @click.stop="clearAndFocus"
        />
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
      </template>
    </VFileInput>
    <div v-if="reading" role="status">
      <VProgressLinear
        :indeterminate="progress === undefined"
        :model-value="progress ?? 0"
        aria-label="Attaching file"
      />
    </div>
    <VAlert v-if="feedback && !compact" :type="feedback.severity" :text="feedback.message" />
    <FileAttachmentList
      v-if="multiple"
      :names="names"
      :removable="canRemove && clearable"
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
import {
  FileAttachmentList,
  FileCellFeedback,
  useFileSelection,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useControlAppliedOptions } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import { ControlWrapper, determineClearValue, useVuetifyControl } from '@jsonforms/vue-vuetify';
import { computed, useTemplateRef } from 'vue';
import CellContent from '../cells/CellContent.vue';
import { useVuetifyExtendedCell } from '../cells/common';
import { VAlert, VBtn, VFileInput, VProgressLinear } from 'vuetify/components';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const input = useTemplateRef<InstanceType<typeof VFileInput>>('input');
const renderer = props as RendererProps<ControlElement>;
const controlBinding = props.asCell ? undefined : useVuetifyControl(useJsonFormsControl(renderer));
const cellBinding = props.asCell ? useVuetifyExtendedCell(useJsonFormsCell(renderer)) : undefined;
const control = (cellBinding?.cell ?? controlBinding?.control)!;
const binding = (cellBinding ?? controlBinding)!;
const appliedOptions = useControlAppliedOptions({ control });
const compact = computed(
  () => props.asCell || (props.uischema.label === false && props.uischema.options?.table === true),
);
const wrapper = computed(() => (compact.value ? CellContent : ControlWrapper));
const wrapperProps = computed(() =>
  controlBinding && !compact.value
    ? {
        ...controlBinding.controlWrapper.value,
        styles: controlBinding.styles,
        appliedOptions: appliedOptions.value,
        isFocused: controlBinding.isFocused.value,
      }
    : {},
);
const { clearable, handleFocus, handleBlur, vuetifyProps } = binding;
const inputPresentation = computed(() => ({
  class: controlBinding?.styles.control.input,
  label: compact.value ? undefined : controlBinding?.computedLabel.value,
  hint: compact.value ? undefined : controlBinding?.controlWrapper.value.description,
  persistentHint: !compact.value && controlBinding?.persistentHint(),
  'aria-required': controlBinding?.controlWrapper.value.required,
  density: compact.value ? ('compact' as const) : undefined,
  hideDetails: compact.value || undefined,
}));
const {
  pick,
  clear,
  remove,
  canClear,
  canRemove,
  names,
  multiple,
  selectedFile,
  displayName,
  clearLabel,
  reading,
  feedback,
  progress,
  editable,
  accept,
} = useFileSelection(
  control,
  appliedOptions,
  (value) => binding.handleChange(control.value.path, value),
  determineClearValue(''),
);
const showDisplayName = computed(() => !multiple.value && displayName.value && !selectedFile.value);
const showClear = computed(
  () => canClear.value && clearable.value && (names.value.length || reading.value),
);
function selectFile(files: File | File[] | null) {
  const nativeInput = (
    input.value?.$el as HTMLElement | undefined
  )?.querySelector<HTMLInputElement>('input[type="file"]');
  if (nativeInput) nativeInput.value = '';
  pick(files ?? []);
}
function focusPicker() {
  (input.value?.$el as HTMLElement | undefined)?.querySelector('input')?.focus();
}
function clearAndFocus() {
  focusPicker();
  clear();
}
function removeAndFocus(index: number) {
  focusPicker();
  remove(index);
}
</script>

<style scoped>
.file-display-name {
  display: inline-block;
  max-inline-size: min(18rem, 100%);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="control.errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <div class="jsonforms-shadcn-file-actions">
      <Input
        :id="`${control.id}-input`"
        ref="input"
        type="file"
        :class="controlBinding?.styles.control.input"
        :accept="accept"
        :multiple="multiple"
        :disabled="!editable"
        :autofocus="appliedOptions.focus"
        :aria-required="controlBinding?.controlWrapper.value.required"
        v-bind="shadcnProps('input')"
        @change="selectFile"
        @cancel="clear"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <span v-if="!multiple && displayName" class="file-display-name" :title="displayName">{{
        displayName
      }}</span>
      <Button
        v-if="canClear && clearable && (names.length || reading)"
        type="button"
        variant="outline"
        :aria-label="clearLabel"
        @click="clearAndFocus"
        >Clear</Button
      >
      <FileCellFeedback v-if="asCell && feedback" v-bind="feedback">
        <template #default="{ label, message, expanded, toggle, dismiss }">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            :aria-label="label"
            :title="message"
            :aria-expanded="expanded"
            @click.stop="toggle"
            @blur="dismiss"
            >!</Button
          >
        </template>
      </FileCellFeedback>
    </div>
    <div v-if="reading" class="jsonforms-shadcn-file-progress" role="status">
      <progress :value="progress" max="100" aria-label="Attaching file" />
      <span>{{ progress === undefined ? 'Attaching file...' : `${Math.ceil(progress)}%` }}</span>
    </div>
    <p
      v-if="feedback && !asCell"
      role="status"
      :class="`jsonforms-shadcn-file-${feedback.severity}`"
    >
      {{ feedback.message }}
    </p>
    <FileAttachmentList
      v-if="multiple"
      :names="names"
      :removable="canRemove && clearable"
      @remove="removeAndFocus"
    >
      <template #remove="{ label, remove }">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          :aria-label="label"
          :title="label"
          @click.stop="remove"
          >×</Button
        >
      </template>
    </FileAttachmentList>
  </component>
</template>

<script setup lang="ts">
import {
  FileAttachmentList,
  FileCellFeedback,
  useControlAppliedOptions,
  useFileSelection,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import {
  ControlWrapper,
  ShadcnCellContent,
  useShadcnCell,
  determineClearValue,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { computed, useTemplateRef } from 'vue';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const input = useTemplateRef<InstanceType<typeof Input>>('input');
const renderer = props as RendererProps<ControlElement>;
const controlBinding = props.asCell ? undefined : useShadcnControl(useJsonFormsControl(renderer));
const cellBinding = props.asCell ? useShadcnCell(useJsonFormsCell(renderer)) : undefined;
const control = (cellBinding?.cell ?? controlBinding?.control)!;
const binding = (cellBinding ?? controlBinding)!;
const appliedOptions = useControlAppliedOptions({ control });
const wrapper = props.asCell ? ShadcnCellContent : ControlWrapper;
const wrapperProps = computed(() =>
  controlBinding
    ? {
        ...controlBinding.controlWrapper.value,
        styles: controlBinding.styles,
        appliedOptions: appliedOptions.value,
        isFocused: controlBinding.isFocused.value,
      }
    : {},
);
const { clearable, handleFocus, handleBlur, shadcnProps } = binding;
const {
  pick,
  clear,
  remove,
  canClear,
  canRemove,
  names,
  multiple,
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
function selectFile(event: Event) {
  const target = event.target as HTMLInputElement;
  pick(Array.from(target.files ?? []));
  target.value = '';
}
function focusPicker() {
  (input.value?.$el as HTMLElement | undefined)?.focus();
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
.jsonforms-shadcn-file-actions,
.jsonforms-shadcn-file-progress {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.jsonforms-shadcn-file-actions {
  flex-wrap: wrap;
}
.jsonforms-shadcn-file-progress {
  margin-top: 0.5rem;
}
.jsonforms-shadcn-file-progress progress {
  flex: 1;
}
.jsonforms-shadcn-file-warning {
  color: var(--warning-foreground, currentColor);
}
.jsonforms-shadcn-file-error {
  color: var(--destructive, currentColor);
}
</style>

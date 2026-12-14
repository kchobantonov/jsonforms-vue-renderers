<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="control.errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <Space wrap>
      <input
        :id="`${control.id}-input`"
        ref="input"
        type="file"
        hidden
        :accept="accept"
        :multiple="multiple"
        :disabled="!editable"
        @change="selectFile"
        @cancel="clear"
      />
      <Button
        ref="choose"
        :size="asCell ? 'small' : undefined"
        :disabled="!editable"
        @click="input?.click()"
        >{{ selectLabel }}</Button
      >
      <span v-if="!multiple && displayName" class="file-display-name" :title="displayName">{{
        displayName
      }}</span>
      <Button
        v-if="canClear && clearable && (names.length || reading)"
        :aria-label="clearLabel"
        @click="clearAndFocus"
        >Clear</Button
      >
      <span v-if="reading" role="status">Attaching file...</span>
      <FileCellFeedback v-if="asCell && feedback" v-bind="feedback">
        <template #default="{ label, message, expanded, toggle, dismiss }">
          <Button
            native-type="button"
            type="text"
            size="small"
            :aria-label="label"
            :title="message"
            :aria-expanded="expanded"
            @click.stop="toggle"
            @blur="dismiss"
            >!</Button
          >
        </template>
      </FileCellFeedback>
    </Space>
    <Alert
      v-if="feedback && !asCell"
      :type="feedback.severity"
      :message="feedback.message"
      show-icon
    />
    <FileAttachmentList
      v-if="multiple"
      :names="names"
      :removable="canRemove && clearable"
      @remove="removeAndFocus"
    >
      <template #remove="{ label, remove }">
        <Button
          native-type="button"
          type="text"
          size="small"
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
  AntdvCellContent,
  useAntdvCell,
  determineClearValue,
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import { Alert, Button, Space } from 'ant-design-vue';
import { computed, useTemplateRef } from 'vue';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const input = useTemplateRef<HTMLInputElement>('input');
const choose = useTemplateRef<InstanceType<typeof Button>>('choose');
const renderer = props as RendererProps<ControlElement>;
const controlBinding = props.asCell ? undefined : useAntdvControl(useJsonFormsControl(renderer));
const cellBinding = props.asCell ? useAntdvCell(useJsonFormsCell(renderer)) : undefined;
const control = (cellBinding?.cell ?? controlBinding?.control)!;
const binding = (cellBinding ?? controlBinding)!;
const appliedOptions = useControlAppliedOptions({ control });
const wrapper = props.asCell ? AntdvCellContent : ControlWrapper;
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
const { clearable } = binding;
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
  selectLabel,
  reading,
  feedback,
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
  (choose.value?.$el as HTMLElement | undefined)?.focus();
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

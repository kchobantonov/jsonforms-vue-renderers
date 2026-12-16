<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="control.errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <Space wrap>
      <template v-if="!inspectReadonly">
        <input
          :id="`${control.id}-input`"
          ref="input"
          type="file"
          hidden
          :accept="accept"
          :multiple="multiple"
          :disabled="!editable"
          @change="selectFromInput"
          @cancel="clear"
        />
        <Button
          ref="choose"
          :size="asCell ? 'small' : undefined"
          :disabled="!editable"
          @click="input?.click()"
          >{{ selectLabel }}</Button
        >
      </template>
      <FileDisplayName v-if="!inspectReadonly && !multiple && displayName" :name="displayName" />
      <Button v-if="showClear && clearable" :aria-label="clearLabel" @click="clearAndFocus"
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
      v-bind="attachmentList"
      :removable="clearable && canRemoveAt"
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
  FileDisplayName,
  useControlAppliedOptions,
  useControlOrCell,
  useControlOrCellWrapper,
  useFileSelection,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import {
  ControlWrapper,
  AntdvCellContent,
  useAntdvCell,
  determineClearValue,
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import { Alert, Button, Space } from 'ant-design-vue';
import { useTemplateRef } from 'vue';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const input = useTemplateRef<HTMLInputElement>('input');
const choose = useTemplateRef<InstanceType<typeof Button>>('choose');
const { binding, controlBinding, control } = useControlOrCell(props, useAntdvControl, useAntdvCell);
const appliedOptions = useControlAppliedOptions({ control });
const { wrapper, wrapperProps } = useControlOrCellWrapper(
  props,
  { control: ControlWrapper, cell: AntdvCellContent },
  controlBinding,
  appliedOptions,
);
const { clearable } = binding;
const {
  selectFromInput,
  clear,
  clearAndFocus,
  removeAndFocus,
  showClear,
  canRemoveAt,
  attachmentList,
  multiple,
  displayName,
  clearLabel,
  selectLabel,
  reading,
  feedback,
  editable,
  inspectReadonly,
  accept,
} = useFileSelection(
  control,
  appliedOptions,
  (value) => binding.handleChange(control.value.path, value),
  determineClearValue(''),
  () => (choose.value?.$el as HTMLElement | undefined)?.focus(),
  () => props.schema,
);
</script>

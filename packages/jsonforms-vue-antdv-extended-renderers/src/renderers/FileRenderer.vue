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
          :id="`${control.id}-input`"
          ref="choose"
          :aria-label="selectAccessibleLabel"
          :aria-description="chooserDescription"
          :aria-invalid="chooserInvalid"
          :size="asCell ? 'small' : undefined"
          :disabled="!editable"
          @focus="handleFocus"
          @blur="handleBlur"
          @click="input?.click()"
          >{{ selectLabel }}</Button
        >
      </template>
      <FileDisplayName v-if="!inspectReadonly && !multiple && displayName" :name="displayName" />
      <Button v-if="showClear && clearable" :aria-label="clearLabel" @click="clearAndFocus"
        >Clear</Button
      >
      <span v-if="reading" role="status">{{ readingLabel }}</span>
      <Button v-if="reading" native-type="button" size="small" @click="abortAndFocus">
        {{ abortLabel }}
      </Button>
      <FileCellFeedback v-if="asCell && feedback" v-bind="feedback" native-overlay>
        <template #default="{ label, message, expanded, triggerEvents }">
          <Tooltip
            :open="expanded"
            :trigger="[]"
            :title="message"
            :overlay-style="{ pointerEvents: 'none' }"
          >
            <Button
              v-bind="triggerEvents"
              native-type="button"
              type="text"
              size="small"
              :aria-label="label"
              :aria-expanded="expanded"
            >
              <template #icon>
                <component
                  :is="severityIcon.component"
                  :style="{ color: severityIcon.color }"
                  aria-hidden="true"
                />
              </template>
            </Button>
          </Tooltip>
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
  useRendererFileSelection,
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
import { CloseCircleOutlined, WarningOutlined } from '@ant-design/icons-vue';
import { Alert, Button, Space, Tooltip, theme } from 'ant-design-vue';
import { computed, useTemplateRef } from 'vue';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const input = useTemplateRef<HTMLInputElement>('input');
const choose = useTemplateRef<InstanceType<typeof Button>>('choose');
const { token } = theme.useToken();
const { binding, controlBinding, control } = useControlOrCell(props, useAntdvControl, useAntdvCell);
const appliedOptions = useControlAppliedOptions({ control });
const { wrapper, wrapperProps } = useControlOrCellWrapper(
  props,
  { control: ControlWrapper, cell: AntdvCellContent },
  controlBinding,
  appliedOptions,
);
const { clearable, handleFocus, handleBlur } = binding;
const {
  selectFromInput,
  clear,
  clearAndFocus,
  abortAndFocus,
  removeAndFocus,
  showClear,
  canRemoveAt,
  attachmentList,
  multiple,
  displayName,
  clearLabel,
  selectLabel,
  selectAccessibleLabel,
  chooserDescription,
  chooserInvalid,
  reading,
  readingLabel,
  abortLabel,
  feedback,
  editable,
  inspectReadonly,
  accept,
} = useRendererFileSelection(control, appliedOptions, binding.handleChange, {
  clearValue: determineClearValue(''),
  focus: () => (choose.value?.$el as HTMLElement | undefined)?.focus(),
  schema: () => props.schema,
  inCell: () => props.asCell,
  presentation: () => controlBinding?.controlWrapper.value,
});
const severityIcon = computed(() =>
  feedback.value?.severity === 'error'
    ? { component: CloseCircleOutlined, color: token.value.colorError }
    : { component: WarningOutlined, color: token.value.colorWarning },
);
</script>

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
        v-if="!inspectReadonly"
        v-bind="nativePickerProps"
        :id="`${control.id}-input`"
        ref="input"
        type="file"
        :class="controlBinding?.styles.control.input"
        :accept="accept"
        :multiple="multiple"
        :disabled="!editable"
        :autofocus="appliedOptions.focus"
        :aria-required="controlBinding?.controlWrapper.value.required"
        @change="selectFromInput"
        @cancel="clear"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <FileDisplayName v-if="!inspectReadonly && !multiple && displayName" :name="displayName" />
      <Button
        v-if="showClear && clearable"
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
    <Alert
      v-if="feedback && !asCell"
      role="status"
      :variant="feedback.severity === 'error' ? 'destructive' : 'default'"
      :class="{ 'jsonforms-shadcn-file-warning': feedback.severity === 'warning' }"
    >
      <AlertDescription>{{ feedback.message }}</AlertDescription>
    </Alert>
    <FileAttachmentList
      v-bind="attachmentList"
      :removable="clearable && canRemoveAt"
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
  ShadcnCellContent,
  useShadcnCell,
  determineClearValue,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Alert, AlertDescription } from '@jsonforms-vue-shadcn-ui/alert';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { computed, useTemplateRef } from 'vue';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const input = useTemplateRef<InstanceType<typeof Input>>('input');
const { binding, controlBinding, control } = useControlOrCell(
  props,
  useShadcnControl,
  useShadcnCell,
);
const appliedOptions = useControlAppliedOptions({ control });
const { wrapper, wrapperProps } = useControlOrCellWrapper(
  props,
  { control: ControlWrapper, cell: ShadcnCellContent },
  controlBinding,
  appliedOptions,
);
const { clearable, handleFocus, handleBlur, shadcnProps } = binding;
const nativePickerProps = computed(() => shadcnProps('input'));
const fileControl = computed(() => ({
  ...control.value,
  enabled: control.value.enabled && nativePickerProps.value.disabled !== true,
}));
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
  () => (input.value?.$el as HTMLElement | undefined)?.focus(),
  () => props.schema,
);
</script>

<style scoped>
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
</style>

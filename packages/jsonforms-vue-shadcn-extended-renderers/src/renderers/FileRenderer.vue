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
        :aria-label="fieldLabel"
        v-bind="nativePickerProps"
        :id="`${control.id}-input`"
        ref="input"
        type="file"
        :class="controlBinding?.styles.control.input"
        :accept="accept"
        :multiple="multiple"
        :disabled="!editable"
        :aria-required="controlBinding?.controlWrapper.value.required"
        :aria-invalid="chooserInvalid"
        :aria-description="chooserFeedback"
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
      <FileCellFeedback v-if="asCell && feedback" v-bind="feedback" native-overlay>
        <template #default="{ label, message, expanded, triggerEvents }">
          <TooltipProvider>
            <TooltipRoot :open="expanded">
              <TooltipTrigger as-child>
                <Button
                  v-bind="triggerEvents"
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  :aria-label="label"
                  :aria-expanded="expanded"
                >
                  <component
                    :is="severityIcon.component"
                    :class="severityIcon.class"
                    :size="16"
                    aria-hidden="true"
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent :style="{ pointerEvents: 'none' }">{{ message }}</TooltipContent>
            </TooltipRoot>
          </TooltipProvider>
        </template>
      </FileCellFeedback>
    </div>
    <div v-if="reading" class="jsonforms-shadcn-file-progress" role="status">
      <progress :value="progress" max="100" :aria-label="readingLabel" />
      <span>{{ progress === undefined ? readingLabel : `${Math.ceil(progress)}%` }}</span>
      <Button type="button" variant="outline" size="sm" @click="abortAndFocus">
        {{ abortLabel }}
      </Button>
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
  useRendererFileSelection,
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
import { CircleAlertIcon, TriangleAlertIcon } from '@lucide/vue';
import { TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
import { TooltipProvider, TooltipRoot } from 'reka-ui';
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
  fieldLabel,
  chooserInvalid,
  chooserFeedback,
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
  focus: () => (input.value?.$el as HTMLElement | undefined)?.focus(),
  schema: () => props.schema,
  inCell: () => props.asCell,
  presentation: () => controlBinding?.controlWrapper.value,
  disabled: () => nativePickerProps.value.disabled === true,
});
const severityIcon = computed(() =>
  feedback.value?.severity === 'error'
    ? { component: CircleAlertIcon, class: 'jsonforms-shadcn-file-error' }
    : { component: TriangleAlertIcon, class: 'jsonforms-shadcn-file-warning' },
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
  color: var(--warning-foreground, light-dark(#915100, #ffd185));
}
.jsonforms-shadcn-file-error {
  color: var(--jsonforms-shadcn-danger);
}
</style>

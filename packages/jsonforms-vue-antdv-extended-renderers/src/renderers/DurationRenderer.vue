<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <InputAdornmentFrame family="antdv" :options="appliedOptions" :invalid="!!errors">
      <ClearableTextField :show="canClear" :clear-label="clearLabel" restore-focus @clear="clear">
        <Input
          ref="expression"
          :class="controlBinding?.styles.control.input"
          :status="errors ? 'error' : undefined"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
          v-bind="inputProps"
          :allow-clear="false"
          :value="text"
          @update:value="change"
          @focus="handleFocus"
          @blur="handleBlur"
        >
          <template #prefix>
            <Popover
              :open="open"
              trigger="click"
              placement="bottomLeft"
              :overlay-inner-style="popoverStyle"
              @update:open="toggle"
            >
              <template #content>
                <DurationPicker :editor="editor" :widgets="pickerWidgets">
                  <template #select="mode">
                    <Select
                      :id="mode.id"
                      :key="mode.options.length"
                      :aria-labelledby="mode.labelId"
                      :value="mode.value ?? undefined"
                      :options="mode.options"
                      :placeholder="mode.placeholder"
                      :get-popup-container="selectPopupContainer"
                      @update:value="mode.change"
                    />
                  </template>
                </DurationPicker>
              </template>
              <Button
                ref="pickerTrigger"
                type="text"
                size="small"
                :disabled="!editable"
                :aria-label="pickerLabel"
              >
                <span aria-hidden="true">◷</span>
              </Button>
            </Popover>
          </template>
        </Input>
      </ClearableTextField>
    </InputAdornmentFrame>
    <datalist :id="suggestionsId">
      <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion" />
    </datalist>
  </component>
</template>

<script setup lang="ts">
import {
  DurationPicker,
  InputAdornmentFrame,
  useControlAppliedOptions,
  useControlOrCell,
  useControlOrCellWrapper,
  useDurationField,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { computed, shallowRef, useTemplateRef, watch } from 'vue';
import { Button, Input, Popover, Select } from 'ant-design-vue';
import {
  AntdvCellContent,
  ClearableTextField,
  ControlWrapper,
  determineClearValue,
  useAntdvCell,
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const { binding, controlBinding, control } = useControlOrCell(props, useAntdvControl, useAntdvCell);
const appliedOptions = useControlAppliedOptions({ control });
const { wrapper, wrapperProps } = useControlOrCellWrapper(
  props,
  { control: ControlWrapper, cell: AntdvCellContent, compactTable: true },
  controlBinding,
  appliedOptions,
);
const { handleFocus, handleBlur, antdvProps } = binding;
const { editor, inputProps, errors, suggestionsId } = useDurationField(
  control,
  appliedOptions,
  binding.handleChange,
  determineClearValue(''),
  () => antdvProps('Input'),
);
const {
  canClear,
  change,
  clear,
  clearLabel,
  editable,
  open,
  pickerLabel,
  suggestions,
  text,
  toggle,
} = editor;
const pickerTrigger = useTemplateRef<{ $el: HTMLElement }>('pickerTrigger');
const maxHeight = shallowRef<number>();
const popoverStyle = computed(() => ({
  maxHeight: maxHeight.value === undefined ? undefined : `${maxHeight.value}px`,
  overflowY: 'auto' as const,
  overscrollBehavior: 'contain' as const,
  padding: 0,
}));

watch(open, (isOpen, _, onCleanup) => {
  const trigger = pickerTrigger.value?.$el;
  const view = trigger?.ownerDocument.defaultView;
  if (!isOpen || !trigger || !view) return;
  const viewport = view.visualViewport;
  const update = () => {
    const bounds = trigger.getBoundingClientRect();
    const viewportTop = viewport?.offsetTop ?? 0;
    const viewportBottom = viewportTop + (viewport?.height ?? view.innerHeight);
    const above = bounds.top - viewportTop;
    const below = viewportBottom - bounds.bottom;
    // Allow for the popover arrow, its offset, and clearance from the viewport edge.
    maxHeight.value = Math.max(0, Math.floor(Math.max(above, below) - 24));
  };
  update();
  view.addEventListener('resize', update);
  view.addEventListener('scroll', update, true);
  viewport?.addEventListener('resize', update);
  viewport?.addEventListener('scroll', update);
  onCleanup(() => {
    view.removeEventListener('resize', update);
    view.removeEventListener('scroll', update, true);
    viewport?.removeEventListener('resize', update);
    viewport?.removeEventListener('scroll', update);
  });
});

function selectPopupContainer(trigger: HTMLElement) {
  return trigger.closest<HTMLElement>('.ant-popover') ?? trigger.parentElement ?? trigger;
}

const pickerWidgets = {
  input: Input,
  inputModel: 'value' as const,
  inputProps: { size: 'small' },
  button: Button,
  cancelProps: { type: 'default', size: 'small' },
  confirmProps: { type: 'primary', size: 'small' },
  removeProps: { type: 'text', size: 'small' },
};
</script>

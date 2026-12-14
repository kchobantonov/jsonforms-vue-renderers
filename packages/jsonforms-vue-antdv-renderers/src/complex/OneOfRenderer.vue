<template>
  <template v-if="control.visible">
    <DispatchRenderer
      v-if="enclosingLayout"
      v-bind="dispatchProps"
      :schema="enclosingSchema"
      :uischema="enclosingLayout"
    />
    <ControlWrapper
      v-if="showTabs || showDropdown"
      v-bind="{ ...$attrs, ...controlWrapper }"
      :styles="styles"
      :applied-options="appliedOptions"
      data-oneof-field
    >
      <Tabs
        v-if="showTabs"
        ref="tabs"
        :active-key="value ?? ''"
        :aria-label="control.label"
        v-bind="antdvProps('Tabs')"
        @update:active-key="selectValue"
      >
        <TabPane
          v-for="(label, index) in labels"
          :key="String(index)"
          :tab="label"
          :disabled="selectionDisabled"
        >
          <CombinatorBranch v-if="selected === index && branch" v-bind="branch" />
        </TabPane>
      </Tabs>
      <ClearableTextField
        v-else
        :show="showClear && !selectionDisabled"
        trailing-icon
        @clear="requestChange(null)"
      >
        <Select
          ref="selector"
          :id="control.id + '-input'"
          :aria-label="control.label || placeholder"
          :aria-required="control.required || undefined"
          :aria-invalid="!!control.errors"
          :autofocus="appliedOptions.focus"
          :disabled="selectionDisabled"
          :placeholder="placeholder"
          :status="control.errors ? 'error' : undefined"
          :value="value"
          :options="options"
          style="width: 100%"
          v-bind="antdvProps('Select')"
          :allow-clear="false"
          @update:value="selectValue"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </ClearableTextField>
    </ControlWrapper>
    <CombinatorBranch
      v-if="!showTabs && branch"
      :key="selected!"
      v-bind="{ ...(!showTabs && !showDropdown ? $attrs : {}), ...branch }"
    />
    <Modal
      :open="!!pending"
      :title="confirmation.title"
      :get-container="false"
      :mask-closable="false"
      :focus-trigger-after-close="false"
      :cancel-text="confirmation.cancel"
      :ok-text="confirmation.accept"
      :after-close="restoreFocus"
      @cancel="close"
      @ok="confirm"
    >
      {{ confirmation.message }}
    </Modal>
  </template>
</template>

<script setup lang="ts">
import { CombinatorBranch } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useOneOfSelection } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, type RendererProps } from '@jsonforms/vue';
import { nextTick, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { Modal, Select, TabPane, Tabs } from 'ant-design-vue';
import ClearableTextField from '../controls/ClearableTextField.vue';
import ControlWrapper from '../controls/ControlWrapper.vue';
import { useAntdvControl } from '../util';

defineOptions({ inheritAttrs: false });
const props = defineProps(rendererProps<ControlElement>());
const selector = useTemplateRef<ComponentPublicInstance>('selector');
const tabs = useTemplateRef<ComponentPublicInstance>('tabs');
function restoreFocus() {
  void nextTick(() => {
    const input = selector.value?.$el as HTMLElement | undefined;
    const tabList = tabs.value?.$el as HTMLElement | undefined;
    const target = input?.matches('[role="combobox"]')
      ? input
      : (input?.querySelector<HTMLElement>('[role="combobox"]') ??
        tabList?.querySelector<HTMLElement>(
          '[role="tab"][aria-selected="true"], [role="tab"][tabindex="0"]',
        ));
    target?.focus();
  });
}
const {
  binding,
  control,
  placeholder,
  dispatchProps,
  enclosingSchema,
  enclosingLayout,
  selectionDisabled,
  selected,
  showClear,
  labels,
  branch,
  pending,
  requestChange,
  close,
  confirm,
  showTabs,
  showDropdown,
  options,
  value,
  confirmation,
  selectValue,
} = useOneOfSelection(props as RendererProps<ControlElement>, restoreFocus);
const { controlWrapper, styles, appliedOptions, antdvProps, handleFocus, handleBlur } =
  useAntdvControl(binding);
</script>

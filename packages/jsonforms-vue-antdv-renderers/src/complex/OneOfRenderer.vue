<template>
  <OneOfContent :content="oneOf.content" v-bind="$attrs">
    <ControlWrapper
      v-if="oneOf.showSelector"
      v-bind="{ ...$attrs, ...controlWrapper }"
      :styles="styles"
      :applied-options="appliedOptions"
      :errors="oneOf.errors"
      :error-id="oneOf.errorId"
      data-oneof-field
    >
      <Tabs
        v-if="oneOf.showTabs"
        ref="tabs"
        :active-key="oneOf.value ?? ''"
        role="group"
        v-bind="{ ...oneOf.tabA11y, ...antdvProps('Tabs') }"
        @update:active-key="oneOf.selectValue"
      >
        <TabPane
          v-for="tab in oneOf.tabs"
          :key="tab.value"
          :tab="tab.label"
          :disabled="oneOf.selectionDisabled"
        >
          <CombinatorBranch v-if="tab.branch" v-bind="tab.branch" />
        </TabPane>
      </Tabs>
      <ClearableTextField
        v-else
        ref="selectorFrame"
        :show="oneOf.clearableSelector"
        trailing-icon
        @clear="oneOf.requestChange(null)"
      >
        <Select
          ref="selector"
          :id="oneOf.control.id + '-input'"
          :autofocus="appliedOptions.focus"
          :disabled="oneOf.selectionDisabled"
          :placeholder="oneOf.placeholder"
          :status="oneOf.errors ? 'error' : undefined"
          :value="oneOf.value"
          :options="oneOf.options"
          style="width: 100%"
          v-bind="{ ...oneOf.selectorA11y, ...antdvProps('Select') }"
          :allow-clear="false"
          @update:value="oneOf.selectValue"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </ClearableTextField>
    </ControlWrapper>
    <template #confirmation>
      <Modal
        :open="!!oneOf.pending"
        :title="oneOf.confirmation.title"
        :get-container="false"
        :mask-closable="false"
        :focus-trigger-after-close="false"
        :cancel-text="oneOf.confirmation.cancel"
        :ok-text="oneOf.confirmation.accept"
        :after-close="restoreFocus"
        @cancel="oneOf.close"
        @ok="oneOf.confirm"
      >
        {{ oneOf.confirmation.message }}
      </Modal>
    </template>
  </OneOfContent>
</template>

<script setup lang="ts">
import { CombinatorBranch, OneOfContent } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useOneOfSelection,
  useOneOfSelectorFocus,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { proxyRefs, useTemplateRef } from 'vue';
import { Modal, Select, TabPane, Tabs } from 'ant-design-vue';
import ClearableTextField from '../controls/ClearableTextField.vue';
import ControlWrapper from '../controls/ControlWrapper.vue';
import { useAntdvControl } from '../util';
import { useSelectFeedback } from '../util/selectFeedback';

defineOptions({ inheritAttrs: false });
const props = defineProps(rendererProps<ControlElement>());
const restoreFocus = useOneOfSelectorFocus();
const oneOf = proxyRefs(useOneOfSelection(props as RendererProps<ControlElement>, restoreFocus));
const { controlWrapper, styles, appliedOptions, antdvProps, handleFocus, handleBlur } =
  useAntdvControl(oneOf.binding);
useSelectFeedback(
  useTemplateRef('selectorFrame'),
  () => !!oneOf.errors,
  () => oneOf.tabA11y['aria-describedby'],
);
</script>

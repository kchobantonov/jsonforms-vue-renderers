<template>
  <OneOfContent :content="oneOf.content" v-bind="$attrs">
    <ControlWrapper
      v-if="oneOf.showTabs || oneOf.showDropdown"
      v-bind="{ ...$attrs, ...controlWrapper }"
      :styles="styles"
      :applied-options="appliedOptions"
      data-oneof-field
    >
      <Tabs
        v-if="oneOf.showTabs"
        ref="tabs"
        :active-key="oneOf.value ?? ''"
        :aria-label="oneOf.control.label"
        v-bind="antdvProps('Tabs')"
        @update:active-key="oneOf.selectValue"
      >
        <TabPane
          v-for="(label, index) in oneOf.labels"
          :key="String(index)"
          :tab="label"
          :disabled="oneOf.selectionDisabled"
        >
          <CombinatorBranch v-if="oneOf.selected === index && oneOf.branch" v-bind="oneOf.branch" />
        </TabPane>
      </Tabs>
      <ClearableTextField
        v-else
        :show="oneOf.showClear && !oneOf.selectionDisabled"
        trailing-icon
        @clear="oneOf.requestChange(null)"
      >
        <Select
          ref="selector"
          :id="oneOf.control.id + '-input'"
          :aria-label="oneOf.control.label || oneOf.placeholder"
          :aria-required="oneOf.control.required || undefined"
          :aria-invalid="!!oneOf.control.errors"
          :autofocus="appliedOptions.focus"
          :disabled="oneOf.selectionDisabled"
          :placeholder="oneOf.placeholder"
          :status="oneOf.control.errors ? 'error' : undefined"
          :value="oneOf.value"
          :options="oneOf.options"
          style="width: 100%"
          v-bind="antdvProps('Select')"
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
import { proxyRefs } from 'vue';
import { Modal, Select, TabPane, Tabs } from 'ant-design-vue';
import ClearableTextField from '../controls/ClearableTextField.vue';
import ControlWrapper from '../controls/ControlWrapper.vue';
import { useAntdvControl } from '../util';

defineOptions({ inheritAttrs: false });
const props = defineProps(rendererProps<ControlElement>());
const restoreFocus = useOneOfSelectorFocus();
const oneOf = proxyRefs(useOneOfSelection(props as RendererProps<ControlElement>, restoreFocus));
const { controlWrapper, styles, appliedOptions, antdvProps, handleFocus, handleBlur } =
  useAntdvControl(oneOf.binding);
</script>

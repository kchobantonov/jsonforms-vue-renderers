<template>
  <template v-if="control.visible">
    <DispatchRenderer
      v-if="enclosingLayout"
      v-bind="dispatchProps"
      :schema="enclosingSchema"
      :uischema="enclosingLayout"
    />
    <VTabs
      v-bind="$attrs"
      v-if="showTabs"
      ref="tabs"
      :model-value="value ?? ''"
      :aria-label="control.label"
      :disabled="selectionDisabled"
      @update:model-value="selectValue"
    >
      <VTab v-for="(title, index) in labels" :key="index" :value="String(index)">{{ title }}</VTab>
      <template #window>
        <VTabsWindow :model-value="value ?? ''">
          <VTabsWindowItem v-for="(_, index) in labels" :key="index" :value="String(index)">
            <CombinatorBranch v-if="selected === index && branch" v-bind="branch" />
          </VTabsWindowItem>
        </VTabsWindow>
      </template>
    </VTabs>
    <ClearableField
      v-if="showDropdown"
      ref="selector"
      data-oneof-field
      :editor="VSelect"
      :id="control.id + '-input'"
      :aria-label="control.label || placeholder"
      :aria-required="control.required || undefined"
      :aria-invalid="!!control.errors"
      :label="appliedOptions.hideLabel ? undefined : control.label"
      :autofocus="appliedOptions.focus"
      :hint="control.description"
      :persistent-hint="appliedOptions.showUnfocusedDescription === true"
      :error-messages="control.errors"
      :disabled="selectionDisabled"
      :placeholder="placeholder"
      :items="options"
      item-title="label"
      item-value="value"
      :model-value="value ?? null"
      v-bind="{ ...$attrs, ...vuetifyProps('v-select') }"
      :clearable="showClear"
      :clear-action="() => requestChange(null)"
      @update:model-value="selectValue"
    />
    <CombinatorBranch
      v-if="!showTabs && branch"
      :key="selected!"
      v-bind="{ ...(!showTabs && !showDropdown ? $attrs : {}), ...branch }"
    />
    <VDialog
      :model-value="!!pending"
      :aria-label="confirmation.title"
      max-width="36rem"
      @update:model-value="!$event && close()"
      @after-leave="restoreFocus"
    >
      <VCard :title="confirmation.title">
        <VCardText>{{ confirmation.message }}</VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn @click="close">{{ confirmation.cancel }}</VBtn>
          <VBtn color="primary" variant="flat" @click="confirm">{{ confirmation.accept }}</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>
  </template>
</template>

<script setup lang="ts">
import { CombinatorBranch } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useOneOfSelection } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, type RendererProps } from '@jsonforms/vue';
import { nextTick, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { useVuetifyControl } from '@jsonforms/vue-vuetify';
import {
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VDialog,
  VSelect,
  VSpacer,
  VTabs,
  VTab,
  VTabsWindow,
  VTabsWindowItem,
} from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';

defineOptions({ inheritAttrs: false });
const props = defineProps(rendererProps<ControlElement>());
const selector = useTemplateRef<ComponentPublicInstance>('selector');
const tabs = useTemplateRef<ComponentPublicInstance>('tabs');
function restoreFocus() {
  void nextTick(() => {
    const input = selector.value?.$el as HTMLElement | undefined;
    const tabList = tabs.value?.$el as HTMLElement | undefined;
    const target =
      input?.querySelector<HTMLElement>('input[role="combobox"]') ??
      tabList?.querySelector<HTMLElement>(
        '[role="tab"][aria-selected="true"], [role="tab"][tabindex="0"]',
      );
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
const { appliedOptions, vuetifyProps } = useVuetifyControl(binding);
</script>

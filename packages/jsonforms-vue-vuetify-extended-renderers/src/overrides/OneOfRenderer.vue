<template>
  <OneOfContent :content="oneOf.content" v-bind="$attrs">
    <VTabs
      v-if="oneOf.showTabs"
      v-bind="{ ...oneOf.tabA11y, ...$attrs }"
      :model-value="oneOf.value ?? ''"
      :disabled="oneOf.selectionDisabled"
      :mandatory="false"
      @update:model-value="oneOf.selectValue"
    >
      <VTab
        v-for="tab in oneOf.tabs"
        :key="tab.value"
        ref="tabTriggers"
        :tabindex="tab.focusable ? 0 : -1"
        :value="tab.value"
        >{{ tab.label }}</VTab
      >
      <template #window>
        <VMessages
          :id="oneOf.errorId"
          :active="!!oneOf.errors"
          class="text-error"
          :messages="oneOf.errors"
        />
        <VTabsWindow :model-value="oneOf.value ?? ''">
          <VTabsWindowItem v-for="tab in oneOf.tabs" :key="tab.value" :value="tab.value">
            <CombinatorBranch v-if="tab.branch" v-bind="tab.branch" />
          </VTabsWindowItem>
        </VTabsWindow>
      </template>
    </VTabs>
    <ClearableField
      v-if="oneOf.showDropdown"
      ref="selector"
      data-oneof-field
      :editor="VSelect"
      :id="oneOf.control.id + '-input'"
      :label="appliedOptions.hideLabel ? undefined : oneOf.control.label"
      :autofocus="appliedOptions.focus"
      :hint="oneOf.control.description"
      :persistent-hint="appliedOptions.showUnfocusedDescription === true"
      :error-messages="oneOf.errors"
      :disabled="oneOf.selectionDisabled"
      :placeholder="oneOf.placeholder"
      :items="oneOf.options"
      item-title="label"
      item-value="value"
      :model-value="oneOf.value ?? null"
      v-bind="{ ...oneOf.selectorA11y, ...$attrs, ...vuetifyProps('v-select') }"
      :clearable="oneOf.showClear"
      :clear-action="() => oneOf.requestChange(null)"
      @update:model-value="oneOf.selectValue"
    />
    <template #confirmation>
      <VDialog
        :model-value="!!oneOf.pending"
        :aria-label="oneOf.confirmation.title"
        max-width="36rem"
        @update:model-value="oneOf.updateConfirmation"
        @after-leave="restoreFocus"
      >
        <VCard :title="oneOf.confirmation.title">
          <VCardText>{{ oneOf.confirmation.message }}</VCardText>
          <VCardActions>
            <VSpacer />
            <VBtn @click="oneOf.close">{{ oneOf.confirmation.cancel }}</VBtn>
            <VBtn color="primary" variant="flat" @click="oneOf.confirm">{{
              oneOf.confirmation.accept
            }}</VBtn>
          </VCardActions>
        </VCard>
      </VDialog>
    </template>
  </OneOfContent>
</template>

<script setup lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import { CombinatorBranch, OneOfContent } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useOneOfSelection,
  useOneOfSelectorFocus,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { proxyRefs } from 'vue';

import {
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VDialog,
  VMessages,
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
const restoreFocus = useOneOfSelectorFocus();
const oneOf = proxyRefs(useOneOfSelection(props as RendererProps<ControlElement>, restoreFocus));
const { appliedOptions, vuetifyProps } = useVuetifyControl(oneOf.binding);
</script>

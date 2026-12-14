<template>
  <OneOfContent :content="oneOf.content" v-bind="$attrs">
    <VTabs
      v-bind="$attrs"
      v-if="oneOf.showTabs"
      :model-value="oneOf.value ?? ''"
      :aria-label="oneOf.control.label"
      :disabled="oneOf.selectionDisabled"
      @update:model-value="oneOf.selectValue"
    >
      <VTab
        v-for="(title, index) in oneOf.labels"
        :key="index"
        ref="tabTriggers"
        :value="String(index)"
        >{{ title }}</VTab
      >
      <template #window>
        <VTabsWindow :model-value="oneOf.value ?? ''">
          <VTabsWindowItem v-for="(_, index) in oneOf.labels" :key="index" :value="String(index)">
            <CombinatorBranch
              v-if="oneOf.selected === index && oneOf.branch"
              v-bind="oneOf.branch"
            />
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
      :aria-label="oneOf.control.label || oneOf.placeholder"
      :aria-required="oneOf.control.required || undefined"
      :aria-invalid="!!oneOf.control.errors"
      :label="appliedOptions.hideLabel ? undefined : oneOf.control.label"
      :autofocus="appliedOptions.focus"
      :hint="oneOf.control.description"
      :persistent-hint="appliedOptions.showUnfocusedDescription === true"
      :error-messages="oneOf.control.errors"
      :disabled="oneOf.selectionDisabled"
      :placeholder="oneOf.placeholder"
      :items="oneOf.options"
      item-title="label"
      item-value="value"
      :model-value="oneOf.value ?? null"
      v-bind="{ ...$attrs, ...vuetifyProps('v-select') }"
      :clearable="oneOf.showClear"
      :clear-action="() => oneOf.requestChange(null)"
      @update:model-value="oneOf.selectValue"
    />
    <template #confirmation>
      <VDialog
        :model-value="!!oneOf.pending"
        :aria-label="oneOf.confirmation.title"
        max-width="36rem"
        @update:model-value="!$event && oneOf.close()"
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
import { CombinatorBranch, OneOfContent } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useOneOfSelection,
  useOneOfSelectorFocus,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { proxyRefs } from 'vue';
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
const restoreFocus = useOneOfSelectorFocus();
const oneOf = proxyRefs(useOneOfSelection(props as RendererProps<ControlElement>, restoreFocus));
const { appliedOptions, vuetifyProps } = useVuetifyControl(oneOf.binding);
</script>

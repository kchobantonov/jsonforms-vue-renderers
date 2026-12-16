<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
    :is-focused="isFocused"
  >
    <VLabel v-if="appliedOptions.hideLabel !== true" :for="control.id + '-input'">
      {{ computedLabel }}
    </VLabel>
    <VInput
      :class="styles.control.input"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :error-messages="control.errors"
    >
      <template #default="{ messagesId }">
        <ChipsField
          :dispatch-schema="props.schema"
          :buttons="arrayChoiceButtons"
          :entry-component="ChipEntry"
          :control="control"
          :options="appliedOptions"
          :described-by="messagesId.value"
          @change="onChange"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </template>
    </VInput>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import { ChipsField } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper } from '@jsonforms/vue-vuetify';
import { VInput, VLabel } from 'vuetify/components';

import ChipEntry from './ChipEntry.vue';
import { arrayChoiceButtons } from './arrayChoiceButtons';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  controlWrapper,
  handleFocus,
  handleBlur,
  onChange,
  styles,
  isFocused,
  computedLabel,
  persistentHint,
} = useVuetifyControl(useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>));
</script>

<style scoped>
:deep(.jsonforms-chips) {
  --jsonforms-chip-surface: rgb(var(--v-theme-surface));
  --jsonforms-chip-error: rgb(var(--v-theme-error));
  width: 100%;
}
</style>

<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
    :is-focused="isFocused"
  >
    <ClearableField
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? '0 0/15 * * * *'"
      :aria-invalid="!!errors"
      :label="computedLabel"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :required="control.required"
      v-bind="vuetifyProps('v-text-field')"
      :error-messages="errors"
      :adornments="appliedOptions"
      clearable
      :can-clear="canClear"
      :clear-label="clearLabel"
      :clear-action="clear"
      :model-value="text"
      @update:model-value="
        (value) => (typeof value === 'string' || value === null) && change(value)
      "
      @focus="handleFocus"
      @blur="blur"
    >
      <template #prepend-inner>
        <VMenu
          :model-value="open"
          :close-on-content-click="false"
          location="bottom start"
          @update:model-value="toggle"
        >
          <template #activator="{ props: menuProps }">
            <VBtn
              v-bind="menuProps"
              type="button"
              size="x-small"
              variant="text"
              icon="mdi-clock-outline"
              :disabled="!editable"
              :aria-label="pickerLabel"
            />
          </template>
          <VCard class="cron-surface"><CronPicker :editor="editor" /></VCard>
        </VMenu>
      </template>
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { CronPicker, useCronInput } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, useVuetifyControl } from '@jsonforms/vue-vuetify';
import { computed } from 'vue';
import { VBtn, VCard, VMenu } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useJsonFormsControl(props as RendererProps<ControlElement>);
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  vuetifyProps,
  computedLabel,
  persistentHint,
  handleFocus,
  handleBlur,
} = useVuetifyControl(binding);
const editor = useCronInput(control, appliedOptions, (value) =>
  binding.handleChange(control.value.path, value),
);
const { canClear, clearLabel, clear, text, open, toggle, editable, pickerLabel, change } = editor;
const errors = computed(() => control.value.errors || editor.error.value);

function blur() {
  editor.flush();
  handleBlur();
}
</script>

<style scoped>
.cron-surface {
  --jsonforms-cron-surface: rgb(var(--v-theme-surface));
  --jsonforms-cron-color: rgb(var(--v-theme-on-surface));
  --jsonforms-cron-error: rgb(var(--v-theme-error));
}
</style>

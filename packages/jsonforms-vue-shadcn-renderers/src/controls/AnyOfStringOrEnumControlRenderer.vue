<template>
  <ControlWrapper
    v-bind="field.controlWrapper"
    :styles="field.styles"
    :applied-options="field.appliedOptions"
  >
    <ClearableField
      :show="field.clearable && !!field.text.value"
      :disabled="isDisabled(field.control)"
      @clear="field.text.clearText"
    >
      <Input
        :id="inputId(field.control)"
        :aria-label="field.appliedOptions.hideLabel ? field.control.label : undefined"
        :class="field.styles.control.input"
        :list="field.control.id + '-anyof'"
        v-bind="mergeProps(field.text.events, field.shadcnProps('Input'))"
        :disabled="isDisabled(field.control)"
        :aria-required="field.control.required || undefined"
        :readonly="field.control.readonly"
        :autofocus="field.appliedOptions.focus"
        :placeholder="field.appliedOptions.placeholder"
        :aria-invalid="!!field.control.errors"
        :value="field.text.value"
        @input="field.text.commitText(($event.target as HTMLInputElement).value)"
        @focus="field.handleFocus"
        @blur="field.handleBlur"
      />
    </ClearableField>
    <datalist :id="field.control.id + '-anyof'">
      <option v-for="value in options" :key="value" :value="value" />
    </datalist>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { stringEnumSuggestions } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { computed, mergeProps } from 'vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import ControlWrapper from './ControlWrapper.vue';
import ClearableField from './ClearableField.vue';
import { inputId, isDisabled, usePlainTextField } from './common';

const props = defineProps(rendererProps<ControlElement>());
const field = usePlainTextField(props, 'Input');

const options = computed(
  () => stringEnumSuggestions(field.control.schema, field.control.rootSchema) ?? [],
);
</script>

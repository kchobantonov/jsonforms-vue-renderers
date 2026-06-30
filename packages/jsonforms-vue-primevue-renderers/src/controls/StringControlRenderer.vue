<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <AutoComplete
      v-if="items !== undefined"
      v-disabled-icon-focus
      :id="control.id + '-input'"
      :class="styles.control.input"
      :disabled="!control.enabled || control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :required="control.required"
      :invalid="!!control.errors"
      :model-value="control.data"
      :suggestions="filteredSuggestions"
      :force-selection="false"
      :complete-on-focus="true"
      :dropdown="true"
      append-to="self"
      :maxlength="
        appliedOptions.restrict ? control.schema.maxLength : undefined
      "
      fluid
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
      @complete="onComplete"
      v-bind="primevueProps('AutoComplete')"
    />
    <InputText
      v-else
      v-disabled-icon-focus
      :id="control.id + '-input'"
      :class="styles.control.input"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :required="control.required"
      :invalid="!!control.errors"
      :model-value="control.data"
      :maxlength="
        appliedOptions.restrict ? control.schema.maxLength : undefined
      "
      fluid
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
      v-bind="primevueProps('InputText')"
    />
  </control-wrapper>
</template>

<script lang="ts">
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import { defineComponent, computed, ref } from 'vue';
import AutoComplete, {
  type AutoCompleteCompleteEvent,
} from 'primevue/autocomplete';
import InputText from 'primevue/inputtext';
import { default as ControlWrapper } from './ControlWrapper.vue';
import { usePrimeVueControl, determineClearValue } from '../util';
import every from 'lodash/every';
import isArray from 'lodash/isArray';
import isString from 'lodash/isString';
import { DisabledIconFocus } from './directives';

const controlRenderer = defineComponent({
  name: 'string-control-renderer',
  components: {
    ControlWrapper,
    InputText,
    AutoComplete,
  },
  directives: {
    DisabledIconFocus,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const control = usePrimeVueControl(
      useJsonFormsControl(props),
      (value) => value || clearValue,
      300,
    );

    // compute suggestions from UISchema
    const items = computed(() => {
      const suggestions = control.control.value.uischema.options?.suggestion;
      if (
        suggestions === undefined ||
        !isArray(suggestions) ||
        !every(suggestions, isString)
      ) {
        // check for incorrect data
        return undefined;
      }
      return suggestions;
    });

    const filteredSuggestions = ref<string[] | undefined>(
      items.value ? [...items.value] : undefined,
    );

    const onComplete = (event: AutoCompleteCompleteEvent): void => {
      const searchText = event.query.toLowerCase();
      const source = items.value;

      filteredSuggestions.value = !source
        ? undefined
        : !searchText
          ? [...source]
          : source.filter((item) => item.toLowerCase().includes(searchText));
    };

    return { ...control, items, filteredSuggestions, onComplete };
  },
});

export default controlRenderer;
</script>

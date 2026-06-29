<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <AutoComplete
      v-disabled-icon-focus
      :id="control.id + '-input'"
      :class="styles.control.input"
      :disabled="!control.enabled || control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :invalid="!!control.errors"
      :model-value="control.data"
      :maxlength="
        appliedOptions.restrict ? control.schema.maxLength : undefined
      "
      :suggestions="filteredItems"
      optionLabel="label"
      optionValue="value"
      :forceSelection="false"
      :completeOnFocus="true"
      dropdown
      fluid
      v-bind="primevueProps('AutoComplete')"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
      @complete="onComplete"
    />
  </control-wrapper>
</template>

<script lang="ts">
import { type ControlElement, type JsonSchema } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, defineComponent, ref } from 'vue';
import AutoComplete, {
  type AutoCompleteCompleteEvent,
} from 'primevue/autocomplete';
import { determineClearValue, usePrimeVueControl } from '../util';
import { default as ControlWrapper } from './ControlWrapper.vue';
import { DisabledIconFocus } from './directives';

const findEnumSchema = (schemas: JsonSchema[]) =>
  schemas.find(
    (s) =>
      s.enum !== undefined && (s.type === 'string' || s.type === undefined),
  );

const controlRenderer = defineComponent({
  name: 'anyof-string-or-enum-control-renderer',
  components: {
    ControlWrapper,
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
    );

    const items = computed((): string[] => {
      // made sure via the testers
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      return findEnumSchema(control.control.value.schema.anyOf!)!.enum!;
    });

    const filteredItems = ref(items.value);

    const onComplete = (event: AutoCompleteCompleteEvent): void => {
      const searchText = event.query.toLowerCase();
      filteredItems.value = !searchText
        ? items.value
        : items.value.filter((item) => item.toLowerCase().includes(searchText));
    };

    return {
      ...control,
      filteredItems,
      onComplete,
    };
  },
});

export default controlRenderer;
</script>

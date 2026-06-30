<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <Select
      v-if="appliedOptions.autocomplete === false"
      v-disabled-icon-focus
      :id="control.id + '-input'"
      :class="styles.control.input"
      :options="control.options"
      optionLabel="label"
      optionValue="value"
      :disabled="!control.enabled || control.readonly"
      :placeholder="appliedOptions.placeholder"
      :model-value="control.data"
      fluid
      checkmark
      append-to="self"
      :showClear="clearable"
      v-bind="primevueProps('Select')"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
    <AutoComplete
      v-else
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
      :complete-on-focus="true"
      dropdown
      append-to="self"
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
import { type ControlElement, type EnumOption } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsOneOfEnumControl,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, defineComponent, ref } from 'vue';
import Select from 'primevue/select';
import AutoComplete, {
  type AutoCompleteCompleteEvent,
} from 'primevue/autocomplete';
import ControlWrapper from '../controls/ControlWrapper.vue';
import { DisabledIconFocus } from '../controls/directives';
import { determineClearValue, usePrimeVueControl } from '../util';

const controlRenderer = defineComponent({
  name: 'autocomplete-oneof-enum-control-renderer',
  components: {
    ControlWrapper,
    Select,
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
      useJsonFormsOneOfEnumControl(props),
      (item) => (item === null ? clearValue : item.value),
      300,
    );

    const items = computed((): EnumOption[] => {
      // made sure via the testers
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      return control.control.value.options;
    });

    const filteredItems = ref([...items.value]);

    const onComplete = (event: AutoCompleteCompleteEvent): void => {
      const searchText = event.query.toLowerCase();
      filteredItems.value = !searchText
        ? [...items.value]
        : items.value.filter((item) =>
            String(item.label).toLowerCase().includes(searchText),
          );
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

<template>
  <control-wrapper
    v-if="dataProvider"
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <v-select
      v-disabled-icon-focus
      :id="control.id + '-input'"
      :class="styles.control.input"
      :disabled="!control.enabled || control.readonly || dataProvider.loading"
      :autofocus="appliedOptions.focus"
      :placeholder="dataProvider.loading ? 'Loading...' : appliedOptions.placeholder"
      :label="computedLabel"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :required="control.required"
      :error-messages="providerError || control.errors"
      :clearable="control.enabled && !control.readonly && (appliedOptions.clearable ?? true)"
      :model-value="control.data"
      :error="dataProvider.error !== undefined"
      :loading="dataProvider.loading"
      :items="items"
      item-title="label"
      item-value="value"
      v-bind="vuetifyProps('v-select')"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </control-wrapper>
</template>

<script lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, type RendererProps, useJsonFormsControl } from '@jsonforms/vue';
import {
  ControlWrapper,
  determineClearValue,
  useVuetifyControl,
  DisabledIconFocus,
} from '@jsonforms/vue-vuetify';

import { defineComponent, inject } from 'vue';
import { VSelect } from 'vuetify/components';
import { DataProviderKey as LegacyDataProviderKey } from '../core';
import {
  DataProviderKey,
  useDataProviderOptions,
} from '@chobantonov/jsonforms-vue-extended-renderers';

const controlRenderer = defineComponent({
  name: 'data-provider-select-renderer',
  components: {
    ControlWrapper,
    VSelect,
  },
  directives: {
    DisabledIconFocus,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const dataProvider = inject(DataProviderKey, null) ?? inject(LegacyDataProviderKey, null);
    const clearValue = determineClearValue('');
    const control = useJsonFormsControl(props);
    const widget = useVuetifyControl(control, (value) => (value == null ? clearValue : value));

    return {
      ...widget,
      ...useDataProviderOptions(dataProvider, () => control.control.value.uischema.options),
      dataProvider,
    };
  },
});

export default controlRenderer;
</script>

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
      v-bind="nativeProps"
      :id="control.id + '-input'"
      :class="styles.control.input"
      :disabled="disabled"
      :readonly="control.readonly || nativeProps.readonly === true"
      :autofocus="appliedOptions.focus"
      :placeholder="placeholder"
      :label="computedLabel"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :required="control.required"
      :error-messages="providerError || control.errors"
      :clearable="clearable && !disabled && !control.readonly && nativeProps.readonly !== true"
      :model-value="control.data"
      :error="dataProvider.error !== undefined"
      :loading="dataProvider.loading"
      :items="items"
      item-title="label"
      item-value="value"
      @update:model-value="choose"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </control-wrapper>
</template>

<script lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, type RendererProps, useJsonFormsControl } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue, DisabledIconFocus } from '@jsonforms/vue-vuetify';

import { computed, defineComponent, inject } from 'vue';
import { VSelect } from 'vuetify/components';
import { DataProviderKey as LegacyDataProviderKey } from '../core';
import {
  DataProviderKey,
  useDataProviderSelect,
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
    const widget = useVuetifyControl(useJsonFormsControl(props), (value) =>
      value == null ? clearValue : value,
    );
    const nativeProps = computed(() => widget.vuetifyProps('v-select'));

    return {
      ...widget,
      ...useDataProviderSelect(dataProvider, widget, clearValue, nativeProps),
      nativeProps,
      dataProvider,
    };
  },
});

export default controlRenderer;
</script>

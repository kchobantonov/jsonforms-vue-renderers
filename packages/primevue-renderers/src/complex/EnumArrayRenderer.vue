<template>
  <div v-if="control.visible" :class="styles.control.input">
    <div
      class="p-d-flex p-flex-wrap"
      :class="{ 'p-flex-column': appliedOptions.vertical }"
    >
      <div
        v-for="(o, index) in control.options"
        :key="o.value"
        class="p-d-flex p-ai-center p-mb-2"
      >
        <Checkbox
          :inputId="control.id + `-input-${index}`"
          :binary="true"
          :indeterminate="control.data === undefined"
          :disabled="!control.enabled"
          :modelValue="dataHasEnum(o.value)"
          v-bind="primevueProps(`Checkbox[${o.value}]`)"
          @update:modelValue="() => toggle(o.value)"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        <label :for="control.id + `-input-${index}`" class="p-ml-2">
          {{ o.label }}
        </label>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { composePaths, type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  type RendererProps,
  useJsonFormsMultiEnumControl,
} from '@jsonforms/vue';
import { defineComponent } from 'vue';
import Checkbox from 'primevue/checkbox';
import { usePrimeVueControl } from '../util';

const controlRenderer = defineComponent({
  name: 'enum-array-renderer',
  components: {
    Checkbox,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    return usePrimeVueControl(useJsonFormsMultiEnumControl(props));
  },
  methods: {
    dataHasEnum(value: any) {
      return !!this.control.data?.includes(value);
    },
    composePaths,
    toggle(value: any) {
      if (!this.dataHasEnum(value)) {
        this.addItem(this.control.path, value);
      } else {
        this.removeItem?.(this.control.path, value);
      }
    },
  },
});

export default controlRenderer;
</script>

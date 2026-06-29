<template>
  <div v-if="control.visible" :class="styles.control.input">
    <div
      class="jsonforms-primevue-enum-array"
      :class="{ 'jsonforms-primevue-enum-array-vertical': appliedOptions.vertical }"
    >
      <div
        v-for="(o, index) in control.options"
        :key="o.value"
        class="jsonforms-primevue-enum-array-option"
      >
        <Checkbox
          :inputId="control.id + `-input-${index}`"
          :binary="true"
          :indeterminate="control.data === undefined"
          :disabled="!control.enabled || control.readonly"
          :modelValue="dataHasEnum(o.value)"
          v-bind="primevueProps(`Checkbox[${o.value}]`)"
          @update:modelValue="() => toggle(o.value)"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        <label
          :for="control.id + `-input-${index}`"
          class="jsonforms-primevue-enum-array-label"
        >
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

<style scoped>
.jsonforms-primevue-enum-array {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
}

.jsonforms-primevue-enum-array-vertical {
  flex-direction: column;
}

.jsonforms-primevue-enum-array-option {
  align-items: center;
  display: flex;
  margin-bottom: 0.5rem;
}

.jsonforms-primevue-enum-array-label {
  margin-inline-start: 0.5rem;
}
</style>

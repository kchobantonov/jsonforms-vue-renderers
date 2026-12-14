<template>
  <div data-mixed-type-select>
    <label class="jsonforms-antdv-control-label" :data-required="required" :for="id">
      {{ label }}
    </label>
    <ClearableTextField
      :show="clearable && value !== ''"
      restore-focus
      trailing-icon
      @clear="emit('change', '')"
    >
      <Select
        ref="select"
        :id="id"
        :disabled="disabled"
        :options="items"
        :status="invalid ? 'error' : undefined"
        :value="value === '' ? undefined : value"
        style="width: 100%"
        @update:value="emit('change', $event as string)"
        @focus="emit('focus')"
        @blur="emit('blur')"
      />
    </ClearableTextField>
  </div>
</template>

<script setup lang="ts">
import type {
  MixedTypeSelectEvents,
  MixedTypeSelectProps,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { Select, theme } from 'ant-design-vue';
import { useTemplateRef, watchPostEffect } from 'vue';
import ClearableTextField from '../../controls/ClearableTextField.vue';

const { token } = theme.useToken();

const props = defineProps<MixedTypeSelectProps>();
const select = useTemplateRef('select');
watchPostEffect(() => {
  // Ant Design Vue forwards ARIA attributes to the Select wrapper.
  const root = select.value?.$el as HTMLElement | undefined;
  root?.querySelector('[role="combobox"]')?.setAttribute('aria-invalid', String(!!props.invalid));
});
const emit = defineEmits<MixedTypeSelectEvents>();
</script>

<style scoped>
.jsonforms-antdv-control-label {
  color: v-bind('token.colorText');
  font-size: v-bind('token.fontSize + "px"');
  font-weight: 650;
}

.jsonforms-antdv-control-label[data-required='true']::after {
  content: ' *';
  color: v-bind('token.colorError');
}
</style>

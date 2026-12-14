<template>
  <div data-mixed-type-select :class="{ 'structured-select': structured }">
    <label class="jsonforms-shadcn-control-label" :data-required="required" :for="id">
      {{ label }}
    </label>
    <ClearableField
      :show="clearable && value !== ''"
      :disabled="disabled"
      select
      @clear="emit('change', '')"
    >
      <Select
        :model-value="value"
        :disabled="disabled"
        @update:model-value="emit('change', String($event))"
      >
        <SelectTrigger
          :id="id"
          :aria-invalid="invalid || undefined"
          @focus="emit('focus')"
          @blur="emit('blur')"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in items" :key="item.value" :value="item.value">
            {{ item.label }}
          </SelectItem>
        </SelectContent>
      </Select>
    </ClearableField>
  </div>
</template>

<script setup lang="ts">
import type {
  MixedTypeSelectEvents,
  MixedTypeSelectProps,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@jsonforms-vue-shadcn-ui/select';
import ClearableField from '../../controls/ClearableField.vue';

defineProps<MixedTypeSelectProps & { structured?: boolean }>();
const emit = defineEmits<MixedTypeSelectEvents>();
</script>

<style scoped>
.structured-select {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) auto;
}
.structured-select > label {
  order: 1;
}
</style>

<template>
  <div class="settings-section">
    <label :for="id">{{ label }}</label>
    <NativeSelect :id="id" :value="model" @change="select">
      <option v-for="option in options" :key="option.label" :value="option.value">
        {{ option.label }}
      </option>
    </NativeSelect>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
import { useId } from 'vue';
import { NativeSelect } from '@jsonforms-vue-shadcn-ui/native-select';

const props = defineProps<{ label: string; options: ReadonlyArray<{ label: string; value: T }> }>();
const model = defineModel<T>({ required: true });
const id = useId();

function select(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  const option = props.options.find((option) => option.value === value);
  if (option) model.value = option.value;
}
</script>

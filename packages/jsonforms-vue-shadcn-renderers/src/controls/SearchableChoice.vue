<template>
  <ComboboxRoot
    :model-value="modelValue ?? null"
    :disabled="disabled"
    ignore-filter
    open-on-click
    @update:model-value="$emit('update:modelValue', $event)"
    @update:open="resetQuery"
  >
    <ComboboxAnchor class="jsonforms-shadcn-combobox">
      <ComboboxInput
        :id="id"
        v-model="inputText"
        class="jsonforms-shadcn-select-trigger"
        :aria-label="label"
        :aria-required="required || undefined"
        :aria-invalid="invalid"
        :aria-describedby="describedBy"
        :auto-focus="autofocus"
        :placeholder="placeholder"
        :display-value="displayValue"
        @input="updateQuery"
        @compositionend="updateQuery"
      />
      <ComboboxTrigger class="jsonforms-shadcn-combobox-trigger" :aria-label="openLabel">
        <ChevronDownIcon aria-hidden="true" />
      </ComboboxTrigger>
    </ComboboxAnchor>
    <ComboboxContent
      position="popper"
      align="start"
      class="jsonforms-shadcn-select-content jsonforms-shadcn-combobox-content"
    >
      <ComboboxViewport>
        <ComboboxEmpty class="jsonforms-shadcn-select-item">{{ empty }}</ComboboxEmpty>
        <ComboboxItem
          v-for="option in filtered"
          :key="option.value"
          :value="option.value"
          class="jsonforms-shadcn-select-item"
        >
          {{ option.label }}
        </ComboboxItem>
      </ComboboxViewport>
    </ComboboxContent>
  </ComboboxRoot>
</template>

<script setup lang="ts">
import { useChoiceSearch } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import { ChevronDownIcon } from '@lucide/vue';
import {
  ComboboxAnchor,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxRoot,
  ComboboxTrigger,
  ComboboxViewport,
} from 'reka-ui';
import { computed, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    id?: string;
    modelValue?: string;
    options: { label: string; value: string }[];
    disabled?: boolean;
    label?: string;
    required?: boolean;
    invalid?: boolean;
    describedBy?: string;
    autofocus?: boolean;
    placeholder?: string;
  }>(),
  { placeholder: 'Select...' },
);
defineEmits<{ 'update:modelValue': [value: unknown] }>();

const query = ref('');
const inputText = ref('');
const { matches, empty } = useChoiceSearch();
const translate = useTranslator(true);
const openLabel = computed(() => translate?.value('enum.open', 'Show choices') ?? 'Show choices');
const filtered = computed(() => props.options.filter(({ label }) => matches(label, query.value)));
const selectedLabel = computed(() => displayValue(props.modelValue));

watch(
  selectedLabel,
  (label) => {
    if (!query.value) inputText.value = label;
  },
  { immediate: true },
);

function displayValue(value: unknown) {
  return props.options.find((option) => option.value === value)?.label ?? '';
}

function resetQuery(open: boolean) {
  if (!open) query.value = '';
}

function updateQuery(event: Event) {
  if (event instanceof InputEvent && event.isComposing) return;
  query.value = (event.target as HTMLInputElement).value;
}
</script>

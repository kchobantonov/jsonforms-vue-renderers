<template>
  <VOtpInput
    ref="otp"
    v-bind="forwarded"
    type="text"
    density="compact"
    merged
    :length="length"
    :model-value="value"
    :masked="masked"
    :readonly="readOnly"
    :error="invalid"
    :aria-invalid="invalid || undefined"
    @update:model-value="commit"
    @input.capture="acceptOverflow"
    @paste.capture="preservePaste"
  />
</template>

<script setup lang="ts">
import { computed, useTemplateRef, watchPostEffect } from 'vue';
import { VOtpInput } from 'vuetify/components';

const props = defineProps<{
  input: Record<string, unknown>;
  length: number;
  masked: boolean;
  restrict?: boolean;
}>();
const emit = defineEmits<{ change: [string] }>();
const otp = useTemplateRef<InstanceType<typeof VOtpInput>>('otp');
const attributes = computed(() => {
  const { id, type, value, readonly, 'aria-invalid': invalid, ...forwarded } = props.input;
  return { id, value, readonly, invalid, forwarded };
});
const forwarded = computed(() => attributes.value.forwarded);
const value = computed(() => String(attributes.value.value ?? ''));
const readOnly = computed(() => attributes.value.readonly === true);
const invalid = computed(() => attributes.value.invalid === true);

watchPostEffect(() => {
  const root = otp.value?.$el as HTMLElement | undefined;
  const input = root?.querySelector<HTMLInputElement>('.v-otp-input__input');
  if (!input) return;
  // Vuetify assigns the component id to its wrapper and masks the visual boxes.
  input.id = String(attributes.value.id);
  input.type = props.masked ? 'password' : 'text';
});

function commit(next: string) {
  if (!readOnly.value) emit('change', next);
}

function acceptOverflow(event: Event) {
  const input = event.target as HTMLInputElement;
  if (props.restrict || Array.from(input.value).length <= props.length) return;
  event.stopImmediatePropagation();
  commit(input.value);
}

function preservePaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text/plain');
  if (readOnly.value) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  if (!text) return;
  const input = event.target as HTMLInputElement;
  const start = input.selectionStart ?? 0;
  const end = input.selectionEnd ?? start;
  const next = input.value.slice(0, start) + text + input.value.slice(end);
  if (text === text.trim() && Array.from(next).length <= props.length) return;
  // Keep meaningful edge spaces and forward overlength pastes to form validation.
  event.preventDefault();
  event.stopImmediatePropagation();
  input.setRangeText(text, start, end, 'end');
  input.dispatchEvent(
    new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertFromPaste' }),
  );
}
</script>

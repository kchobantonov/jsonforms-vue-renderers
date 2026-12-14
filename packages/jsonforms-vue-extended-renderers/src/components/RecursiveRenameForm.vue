<template>
  <form
    ref="renameForm"
    class="jsonforms-recursive-rename"
    :class="{ native: !widgets }"
    @compositionstart="composing = true"
    @compositionend="composing = false"
    @keydown.esc="escape"
    @submit.prevent="submit"
  >
    <label :for="id">{{ translate('tree.renameNode', 'Rename node') }}</label>
    <input
      v-if="!widgets"
      :id="id"
      v-model="name"
      :aria-invalid="!!error"
      :aria-describedby="error ? id + '-error' : undefined"
    />
    <component
      :is="widgets.input"
      v-else
      :id="id"
      v-bind="renameInputProps"
      :aria-invalid="!!error"
      :aria-describedby="error ? id + '-error' : undefined"
    />
    <p v-if="error" :id="id + '-error'" role="alert">{{ error }}</p>
    <component :is="button" v-bind="submitProps" :disabled="composing">
      {{ translate('confirm.accept', 'Confirm') }}
    </component>
    <component :is="button" v-bind="cancelProps" @click="emit('cancel')">
      {{ translate('confirm.decline', 'Cancel') }}
    </component>
  </form>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, inject, useTemplateRef } from 'vue';
import { recursiveTreeWidgets } from '../util/recursiveTreeWidgets';

defineProps<{ id: string; error: string }>();
const name = defineModel<string>({ required: true });
const composing = defineModel<boolean>('composing', { required: true });
const emit = defineEmits<{ submit: []; cancel: [] }>();
const widgets = inject(recursiveTreeWidgets, undefined);
const button = widgets?.button ?? 'button';
const submitProps = widgets?.buttonProps.submit ?? { type: 'submit' };
const cancelProps = widgets?.buttonProps.action ?? { type: 'button' };
const translate = useTranslator();
const renameForm = useTemplateRef('renameForm');

const renameInputProps = computed(() => {
  const model = widgets?.inputModel ?? 'modelValue';
  return {
    ...widgets?.inputProps,
    [model]: name.value,
    [`onUpdate:${model}`]: (value: string) => (name.value = value),
  };
});

function submit() {
  if (!composing.value) emit('submit');
}

function escape(event: KeyboardEvent) {
  if (event.isComposing || composing.value) return;
  event.preventDefault();
  event.stopPropagation();
  emit('cancel');
}

function select() {
  renameForm.value?.querySelector('input')?.select();
}

defineExpose({ select });
</script>

<style scoped>
.jsonforms-recursive-rename.native button {
  font: inherit;
  cursor: pointer;
}
.jsonforms-recursive-rename {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding-block: 0.5rem;
}
.jsonforms-recursive-rename.native input {
  min-inline-size: 0;
  max-inline-size: 100%;
  border: 1px solid currentColor;
}
</style>

<template>
  <form
    ref="renameForm"
    class="jsonforms-recursive-rename"
    :class="{ native: !widgets }"
    v-bind="text.events"
    @keydown.esc="escape"
    @submit.prevent="submit"
  >
    <label :for="id">{{ translate('tree.renameNode', 'Rename node') }}</label>
    <input
      v-if="!widgets"
      :id="id"
      v-model="displayedName"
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
import { useTextInput } from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, inject, useTemplateRef } from 'vue';
import { recursiveTreeWidgets } from '../util/recursiveTreeWidgets';

const props = defineProps<{ id: string; error: string; restrict: boolean; maxLength?: number }>();
const name = defineModel<string>({ required: true });
const emit = defineEmits<{ submit: []; cancel: [] }>();
const widgets = inject(recursiveTreeWidgets, undefined);
const button = widgets?.button ?? 'button';
const submitProps = widgets?.buttonProps.submit ?? { type: 'submit' };
const cancelProps = widgets?.buttonProps.action ?? { type: 'button' };
const translate = useTranslator();
const renameForm = useTemplateRef('renameForm');
const text = useTextInput(
  computed(() => ({
    path: props.id,
    data: name.value,
    schema: { maxLength: props.maxLength },
    enabled: true,
    readonly: false,
  })),
  computed(() => ({ restrict: props.restrict })),
  () => {},
  (value) => {
    name.value = value;
  },
);
const displayedName = computed({
  get: () => text.value.value,
  set: (value) => {
    name.value = value;
  },
});
const composing = computed(() => text.draftText.value !== undefined);

const renameInputProps = computed(() => {
  const model = widgets?.inputModel ?? 'modelValue';
  return {
    ...widgets?.inputProps,
    [model]: displayedName.value,
    [`onUpdate:${model}`]: (value: string) => (displayedName.value = value),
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

defineExpose({ composing, select });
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

<template>
  <span v-if="requiredId" :id="requiredId" hidden>{{
    t('control.required', 'Required field')
  }}</span>
  <ul
    v-if="entries.length"
    :id="id"
    class="jsonforms-choice-feedback"
    aria-live="polite"
    v-bind="$attrs"
  >
    <li
      v-for="item in entries"
      :key="item.index"
      :class="{ 'jsonforms-choice-error': item.invalid }"
    >
      <strong>{{ item.label }}</strong>
      <span>{{ item.message }}</span>
      <ArrayChoiceAction
        v-if="
          item.imported && (typeof removable === 'function' ? removable(item.index) : removable)
        "
        kind="feedback"
        :buttons="buttons"
        :label="removeLabel(item.label)"
        @click="$emit('remove', item.index, item.value)"
      />
    </li>
  </ul>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import ArrayChoiceAction from './ArrayChoiceAction.vue';
import type { ArrayChoiceButtons } from './arrayChoiceButtons';

defineOptions({ inheritAttrs: false });
defineProps<{
  id: string;
  requiredId?: string;
  buttons?: ArrayChoiceButtons;
  entries: {
    index: number;
    value: unknown;
    label: string;
    message: string;
    invalid: boolean;
    imported: boolean;
  }[];
  removable?: boolean | ((index: number) => boolean);
}>();
defineEmits<{ remove: [index: number, value: unknown] }>();
const t = useTranslator();

function removeLabel(label: string) {
  return t
    .value('arrayChoices.remove', 'Remove {label}', { label })
    .replace('{label}', () => label);
}
</script>

<style scoped>
.jsonforms-choice-feedback {
  list-style: none;
  margin: 0.35rem 0 0;
  padding: 0;
  font-size: var(--ant-font-size-sm, 0.875em);
}

.jsonforms-choice-feedback li {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.25rem 0.5rem;
}

.jsonforms-choice-error {
  color: var(
    --jsonforms-array-choice-error,
    var(--jsonforms-shadcn-danger, rgb(var(--v-theme-error, 185, 28, 28)))
  );
}
</style>

<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <Popover v-model:open="open">
      <div class="jsonforms-duration-input-wrap">
        <ClearableField
          :show="clearable && !!control.data"
          :disabled="disabled"
          @clear="onChange(clearValue)"
        >
          <Input
            :id="`${control.id}-input`"
            :class="styles.control.input"
            :model-value="inputValue"
            :disabled="disabled"
            :readonly="control.readonly"
            :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
            :required="control.required"
            :aria-invalid="!!control.errors"
            v-bind="shadcnProps('input')"
            @update:model-value="onChange($event || clearValue)"
            @focus="handleFocus"
            @blur="handleBlur"
          />
        </ClearableField>
        <PopoverTrigger as-child>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            :disabled="disabled"
            aria-label="Choose duration"
          >
            <Clock3Icon aria-hidden="true" />
          </Button>
        </PopoverTrigger>
      </div>
      <PopoverContent class="jsonforms-duration-popover" align="start" :side-offset="4">
        <div class="jsonforms-duration-grid">
          <Field v-for="field in fields" :key="field.key" class="jsonforms-duration-field">
            <FieldLabel>
              {{ field.label }}
            </FieldLabel>
            <Input
              type="number"
              min="0"
              :max="field.max"
              :model-value="draft[field.key]"
              :disabled="isFieldDisabled(field.key)"
              @keydown="preventInvalidNumberInput"
              @update:model-value="updateField(field.key, $event)"
            />
          </Field>
        </div>
        <div v-if="showActions" class="jsonforms-duration-actions">
          <Button type="button" variant="outline" size="sm" @click="cancel">
            {{ cancelLabel }}
          </Button>
          <Button type="button" size="sm" @click="confirm">{{ okLabel }}</Button>
        </div>
      </PopoverContent>
    </Popover>
  </ControlWrapper>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import {
  ClearableField,
  ControlWrapper,
  determineClearValue,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Field, FieldLabel } from '@jsonforms-vue-shadcn-ui/field';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@jsonforms-vue-shadcn-ui/popover';
import { Clock3Icon } from '@lucide/vue';
import { computed, reactive, watch } from 'vue';
import {
  EMPTY_DURATION_PARTS,
  formatDurationIso,
  parseDuration,
  sanitizeDurationParts,
  type DurationParts,
} from './duration';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const t = useTranslator();
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  onChange,
  handleFocus,
  handleBlur,
  clearable,
  shadcnProps,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const open = defineModel<boolean>('open', { default: false });
const draft = reactive<DurationParts>({ ...EMPTY_DURATION_PARTS });
const fields: Array<{ key: keyof DurationParts; label: string; max?: number }> = [
  { key: 'weeks', label: 'Weeks' },
  { key: 'years', label: 'Years' },
  { key: 'months', label: 'Months', max: 11 },
  { key: 'days', label: 'Days' },
  { key: 'hours', label: 'Hours', max: 23 },
  { key: 'minutes', label: 'Minutes', max: 59 },
  { key: 'seconds', label: 'Seconds', max: 59 },
];
const inputValue = computed(() =>
  typeof control.value.data === 'string' ? control.value.data : '',
);
const disabled = computed(() => !control.value.enabled || control.value.readonly);
const showActions = computed(() => appliedOptions.value.showActions !== false);
const cancelLabel = computed(() =>
  t.value(String(appliedOptions.value.cancelLabel ?? 'Cancel'), 'Cancel'),
);
const okLabel = computed(() => t.value(String(appliedOptions.value.okLabel ?? 'OK'), 'OK'));

watch(open, (value) => {
  if (value) Object.assign(draft, parseDuration(control.value.data) ?? EMPTY_DURATION_PARTS);
});
const isFieldDisabled = (key: keyof DurationParts) =>
  disabled.value ||
  (key === 'weeks' ? fields.slice(1).some((field) => draft[field.key] > 0) : draft.weeks > 0);
const updateField = (key: keyof DurationParts, value: string | number) => {
  const number = Number.parseInt(String(value), 10);
  draft[key] = Number.isFinite(number) && number >= 0 ? number : 0;
  if (key === 'weeks' && draft.weeks > 0)
    Object.assign(draft, { ...EMPTY_DURATION_PARTS, weeks: draft.weeks });
  else if (key !== 'weeks' && draft[key] > 0) draft.weeks = 0;
  Object.assign(draft, sanitizeDurationParts(draft));
  if (!showActions.value) onChange(formatDurationIso(draft));
};
const preventInvalidNumberInput = (event: KeyboardEvent) => {
  if (['e', 'E', '+', '-', '.'].includes(event.key)) event.preventDefault();
};
const cancel = () => {
  Object.assign(draft, parseDuration(control.value.data) ?? EMPTY_DURATION_PARTS);
  open.value = false;
};
const confirm = () => {
  onChange(formatDurationIso(draft));
  open.value = false;
};
</script>

<style scoped>
.jsonforms-duration-input-wrap {
  position: relative;
}
.jsonforms-duration-input-wrap > :last-child {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0.25rem;
  margin-block: auto;
}
:global(.jsonforms-duration-popover) {
  z-index: 50;
  width: min(22rem, calc(100vw - 2rem));
  padding: 1rem;
  border: 1px solid var(--jsonforms-shadcn-border);
  border-radius: 8px;
  background: var(--jsonforms-shadcn-surface);
  color: var(--jsonforms-shadcn-text);
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.15);
}
.jsonforms-duration-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
}
.jsonforms-duration-field {
  display: grid;
  gap: 0.35rem;
}
.jsonforms-duration-field:first-child {
  grid-column: 1 / -1;
}
.jsonforms-duration-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--jsonforms-shadcn-border);
}
</style>

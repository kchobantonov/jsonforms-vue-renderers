<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <Popover v-model:open="open">
      <PopoverAnchor class="jsonforms-shadcn-multi-select">
        <div v-if="model.selectedItems.value.length" class="jsonforms-shadcn-multi-select-values">
          <span
            v-for="item in model.selectedItems.value"
            :key="item.id"
            class="jsonforms-shadcn-choice-pill"
          >
            {{ item.label }}
            <Button
              v-if="model.canRemoveItem(item.id)"
              type="button"
              variant="ghost"
              size="icon-xs"
              :aria-label="removeLabel(item.label)"
              @click="remove(item.id, $event)"
            >
              <XIcon aria-hidden="true" />
            </Button>
          </span>
        </div>
        <PopoverTrigger>
          <Button
            :id="inputId(control)"
            ref="trigger"
            type="button"
            variant="ghost"
            role="combobox"
            aria-haspopup="listbox"
            :aria-controls="open ? listboxId : undefined"
            :aria-label="control.label"
            :aria-invalid="invalid"
            :aria-describedby="describedBy"
            :disabled="model.disabled.value"
            :autofocus="appliedOptions.focus"
            class="jsonforms-shadcn-multi-select-trigger"
            @focus="handleFocus"
            @blur="handleBlur"
            @keydown.down.prevent="open = true"
          >
            <span v-if="!model.selectedItems.value.length">
              {{ appliedOptions.placeholder ?? 'Select choices…' }}
            </span>
            <ChevronDownIcon aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <Button
          v-if="clearable && model.canClear.value"
          type="button"
          variant="ghost"
          size="icon-xs"
          class="jsonforms-shadcn-multi-select-clear"
          :aria-label="clearLabel"
          @mousedown.prevent
          @click="clear"
        >
          <XIcon aria-hidden="true" />
        </Button>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        class="jsonforms-shadcn-select-content jsonforms-shadcn-multi-select-content"
      >
        <ListboxRoot
          :model-value="model.selected.value"
          multiple
          :disabled="model.disabled.value"
          @update:model-value="model.update"
        >
          <ListboxFilter
            v-if="appliedOptions.autocomplete === true"
            v-model="query"
            class="jsonforms-shadcn-input"
            :aria-label="searchLabel"
            :placeholder="searchLabel"
            @focus="handleFocus"
            @blur="handleBlur"
          />
          <ListboxContent :id="listboxId" :aria-label="control.label">
            <ListboxItem
              v-for="option in visibleOptions"
              :key="option.value"
              :value="option.value"
              :disabled="option.disabled"
              :aria-disabled="option.disabled || undefined"
              class="jsonforms-shadcn-select-item"
            >
              <ListboxItemIndicator><CheckIcon aria-hidden="true" /></ListboxItemIndicator>
              {{ option.label }}
            </ListboxItem>
          </ListboxContent>
          <div v-if="!visibleOptions.length" class="jsonforms-shadcn-select-item" role="status">
            {{ search.empty.value }}
          </div>
        </ListboxRoot>
      </PopoverContent>
    </Popover>
    <ArrayChoiceFeedback :id="feedbackId" :entries="entries" />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { ArrayChoiceFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useChoiceSearch,
  useArrayChoiceFeedback,
  useMultiSelectChoices,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsMultiEnumControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@jsonforms-vue-shadcn-ui/popover';
import { CheckIcon, ChevronDownIcon, XIcon } from '@lucide/vue';
import {
  ListboxContent,
  ListboxFilter,
  ListboxItem,
  ListboxItemIndicator,
  ListboxRoot,
  PopoverAnchor,
} from 'reka-ui';
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  clearable,
  controlWrapper,
  handleFocus,
  handleBlur,
  onChange,
  styles,
} = useShadcnControl(useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>));
const { id: feedbackId, entries, describedBy, invalid } = useArrayChoiceFeedback(control);
const model = useMultiSelectChoices(control, appliedOptions, onChange);
const search = useChoiceSearch();
const translate = useTranslator(true);
const searchLabel = computed(
  () => translate?.value('enum.search', 'Search choices') ?? 'Search choices',
);
const clearLabel = computed(
  () =>
    translate?.value('control.clearValue', translate.value('enum.clear', 'Clear value')) ??
    'Clear value',
);
const listboxId = computed(() => control.value.id + '-choices');
const open = ref(false);
const query = ref('');
const trigger = useTemplateRef('trigger');
const visibleOptions = computed(() =>
  model.options.value.filter(({ label }) => search.matches(label, query.value)),
);

watch(open, (shown) => {
  if (!shown) query.value = '';
});
watch(model.disabled, (disabled) => {
  if (disabled) open.value = false;
});

function removeLabel(label: string) {
  return (
    translate?.value('arrayChoices.remove', 'Remove {label}', { label }) ?? 'Remove {label}'
  ).replace('{label}', label);
}

async function remove(id: string, event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement;
  model.remove(id);
  await nextTick();
  if (!button.isConnected) (trigger.value?.$el as HTMLElement | undefined)?.focus();
}

async function clear() {
  model.clear();
  await nextTick();
  (trigger.value?.$el as HTMLElement | undefined)?.focus();
}
</script>

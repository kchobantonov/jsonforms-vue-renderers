<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <Input
      v-if="inspectReadonly"
      :id="inputId(control)"
      :model-value="model.selectedText.value"
      :placeholder="appliedOptions.placeholder"
      :aria-label="control.label"
      :aria-required="control.required || undefined"
      :aria-invalid="invalid"
      :aria-describedby="describedBy"
      :autofocus="appliedOptions.focus"
      readonly
      @focus="handleFocus"
      @blur="handleBlur"
    />
    <Popover v-else v-model:open="open">
      <PopoverAnchor class="jsonforms-shadcn-multi-select">
        <SelectedChoicePills
          :items="model.selectedItems.value"
          :can-remove="model.canRemoveItem"
          @remove="remove"
        />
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
            :aria-required="control.required || undefined"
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
          <ChoiceListboxOptions
            :id="listboxId"
            :label="control.label"
            :options="visibleOptions"
            :empty-message="search.empty.value"
          />
        </ListboxRoot>
      </PopoverContent>
    </Popover>
    <ArrayChoiceFeedback :id="feedbackId" :entries="entries" />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { ArrayChoiceFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  isReadonlyInputDisabled,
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
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@jsonforms-vue-shadcn-ui/popover';
import { ChevronDownIcon, XIcon } from '@lucide/vue';
import { ListboxFilter, ListboxRoot, PopoverAnchor } from 'reka-ui';
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import ChoiceListboxOptions from './ChoiceListboxOptions.vue';
import SelectedChoicePills from './SelectedChoicePills.vue';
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
const model = useMultiSelectChoices(control, appliedOptions, onChange, () => props.schema);
const inspectReadonly = computed(
  () => control.value.readonly && !isReadonlyInputDisabled(control.value),
);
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

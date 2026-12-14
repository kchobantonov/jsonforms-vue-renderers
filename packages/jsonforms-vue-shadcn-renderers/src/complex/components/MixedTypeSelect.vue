<template>
  <div ref="root" :class="{ 'structured-select': structured }">
    <label
      v-if="showLabel"
      class="jsonforms-shadcn-control-label"
      :data-required="required && !hideRequiredAsterisk"
      :for="id"
    >
      {{ label }}
    </label>
    <MixedTypeSelectRow>
      <ClearableField
        data-mixed-type-select
        :show="clearable && value !== ''"
        :disabled="disabled"
        select
        @clear="emit('change', '')"
      >
        <Select
          :model-value="value"
          :disabled="disabled"
          :required="required"
          @update:model-value="emit('change', String($event))"
        >
          <SelectTrigger
            :id="id"
            :aria-label="accessibleLabel ?? label"
            :aria-invalid="invalid || undefined"
            :aria-describedby="feedbackId"
            @focus="emit('focus')"
            @blur="emit('blur')"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent v-bind="contentProps">
            <SelectItem v-for="item in items" :key="item.value" :value="item.value">
              {{ item.label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </ClearableField>
      <template v-if="$slots.value" #value><slot name="value" /></template>
      <template v-if="nested" #action>
        <Tooltip>
          <TooltipTrigger>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              :aria-label="viewLabel"
              @click.stop="emit('navigate')"
            >
              <EyeIcon aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent :aria-label="viewLabel">{{ viewLabel }}</TooltipContent>
        </Tooltip>
      </template>
    </MixedTypeSelectRow>
    <div v-if="description || errors" :id="`${id}-feedback`" class="jsonforms-mixed-type-feedback">
      <FieldDescription v-if="description" class="jsonforms-shadcn-control-description">
        {{ description }}
      </FieldDescription>
      <FieldError v-if="errors" class="jsonforms-shadcn-control-error">{{ errors }}</FieldError>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { MixedTypeSelectRow } from '@chobantonov/jsonforms-vue-extended-renderers';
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
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { FieldDescription, FieldError } from '@jsonforms-vue-shadcn-ui/field';
import { Tooltip, TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
import { EyeIcon } from '@lucide/vue';
import { computed, useTemplateRef } from 'vue';
import ClearableField from '../../controls/ClearableField.vue';

const props = defineProps<
  MixedTypeSelectProps & {
    structured?: boolean;
    nested?: boolean;
    compact?: boolean;
    errors?: string;
    description?: string;
  }
>();
const showLabel = computed(() => !props.compact && !!props.label);
const root = useTemplateRef('root');
const contentProps = computed(() => {
  const modal = root.value?.closest('dialog');
  return modal ? { position: 'popper', collisionBoundary: [modal] } : {};
});
const feedbackId = computed(
  () =>
    props.describedBy ?? (props.description || props.errors ? `${props.id}-feedback` : undefined),
);
const emit = defineEmits<MixedTypeSelectEvents & { navigate: [] }>();
const t = useTranslator();
const viewLabel = computed(() => t.value('mixed.viewInTree', 'View in tree'));
</script>

<style scoped>
.structured-select {
  display: grid;
  flex: 1 1 18rem;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) auto;
}
.structured-select > label {
  order: 1;
}
.structured-select > .jsonforms-mixed-type-feedback {
  grid-column: 1 / -1;
  order: 2;
}
</style>

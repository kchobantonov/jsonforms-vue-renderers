<template>
  <div data-mixed-type-select :class="{ 'structured-select': structured }">
    <label
      v-if="!compact"
      class="jsonforms-shadcn-control-label"
      :data-required="required"
      :for="id"
    >
      {{ label }}
    </label>
    <MixedTypeSelectRow>
      <ClearableField
        :show="clearable && value !== ''"
        :disabled="disabled"
        select
        @clear="emit('change', '')"
      >
        <Select
          :model-value="value"
          :disabled="disabled"
          @update:model-value="emit('change', String($event))"
        >
          <SelectTrigger
            :id="id"
            :aria-label="label"
            :aria-invalid="invalid || undefined"
            @focus="emit('focus')"
            @blur="emit('blur')"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="item in items" :key="item.value" :value="item.value">
              {{ item.label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </ClearableField>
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
    <template v-if="nested">
      <div v-if="description" class="jsonforms-shadcn-control-description">{{ description }}</div>
      <div v-if="errors" class="jsonforms-shadcn-control-error">{{ errors }}</div>
    </template>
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
import { EyeIcon } from '@lucide/vue';
import { computed } from 'vue';
import ClearableField from '../../controls/ClearableField.vue';

defineProps<
  MixedTypeSelectProps & {
    structured?: boolean;
    nested?: boolean;
    compact?: boolean;
    errors?: string;
    description?: string;
  }
>();
const emit = defineEmits<MixedTypeSelectEvents & { navigate: [] }>();
const t = useTranslator();
const viewLabel = computed(() => t.value('mixed.viewInTree', 'View in tree'));
</script>

<style scoped>
.structured-select {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) auto;
}
.structured-select > label {
  order: 1;
}
</style>

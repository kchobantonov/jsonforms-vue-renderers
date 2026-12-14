<template>
  <div>
    <VLabel v-if="nested" :for="id">{{ label }}</VLabel>
    <MixedTypeSelectRow>
      <!-- @vue-generic {string} -->
      <ClearableField
        v-bind="$attrs"
        data-mixed-type-select
        :editor="VSelect"
        :id="id"
        :label="nested || compact ? undefined : label"
        :aria-label="$attrs['aria-label'] ?? label"
        :model-value="modelValue"
        @update:model-value="emit('update:modelValue', $event)"
      />
      <template v-if="nested" #action>
        <VTooltip :text="viewLabel" open-on-focus>
          <template #activator="{ props: activator }">
            <VBtn
              v-bind="activator"
              icon="mdi-eye"
              variant="text"
              size="small"
              :aria-label="viewLabel"
              @click.stop="emit('navigate')"
            />
          </template>
        </VTooltip>
      </template>
    </MixedTypeSelectRow>
    <VMessages
      v-if="nested"
      active
      :class="{ 'text-error': errors }"
      :messages="errors || description"
    />
  </div>
</template>

<script setup lang="ts">
import { MixedTypeSelectRow } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';
import { VBtn, VLabel, VMessages, VSelect, VTooltip } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';

defineOptions({ inheritAttrs: false });
defineProps<{
  id: string;
  label: string;
  modelValue: string | null;
  nested: boolean;
  compact?: boolean;
  errors?: string;
  description?: string;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string | null]; navigate: [] }>();
const t = useTranslator();
const viewLabel = computed(() => t.value('mixed.viewInTree', 'View in tree'));
</script>

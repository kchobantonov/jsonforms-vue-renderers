<template>
  <div ref="root">
    <VLabel v-if="!compact && label" :for="id">{{ label }}</VLabel>
    <MixedTypeSelectRow>
      <!-- @vue-generic {string} -->
      <ClearableField
        v-bind="$attrs"
        data-mixed-type-select
        :editor="VSelect"
        :id="id"
        hide-details
        :aria-label="$attrs['aria-label'] ?? label"
        :aria-describedby="description || errors ? `${id}-feedback` : undefined"
        :model-value="modelValue"
        :menu-props="menuProps($attrs.menuProps ?? $attrs['menu-props'])"
        @update:model-value="emit('update:modelValue', $event)"
      />
      <template v-if="$slots.value" #value><slot name="value" /></template>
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
    <div v-if="description || errors" :id="`${id}-feedback`">
      <VMessages v-if="description" active :messages="description" />
      <VMessages v-if="errors" active class="text-error" :messages="errors" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { MixedTypeSelectRow } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useTranslator } from '@jsonforms/vue';
import { computed, useTemplateRef } from 'vue';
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
const root = useTemplateRef('root');
type MenuProps = InstanceType<typeof VSelect>['$props']['menuProps'];

function menuProps(value: unknown): MenuProps {
  const options = value as MenuProps;
  const dialog = root.value?.closest('dialog');
  return dialog ? { ...options, attach: dialog } : options;
}
</script>

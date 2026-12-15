<template>
  <VCardTitle :class="styles.title" v-bind="vuetifyProps('v-card-title')">
    <VToolbar flat :class="styles.toolbar" v-bind="vuetifyProps('v-toolbar')">
      <VToolbarTitle :class="styles.label">{{ label }}</VToolbarTitle>
      <VSpacer />
      <ArrayPanelToggle :panel="panel" :label="label" />
      <RowDetailActions :buttons="buttons" :state="detail" />
      <VTooltip location="bottom" :text="translations.addTooltip">
        <template #activator="{ props }">
          <VBtn
            icon
            variant="text"
            elevation="0"
            small
            :aria-label="translations.addAriaLabel"
            v-bind="props"
            :class="styles.addButton"
            :disabled="!canAdd"
            @click="emit('add')"
          >
            <VIcon :icon="addIcon" />
          </VBtn>
        </template>
      </VTooltip>
      <slot />
    </VToolbar>
  </VCardTitle>
</template>

<script setup lang="ts">
import {
  RowDetailActions,
  type RowDetailButtons,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ArrayPanelState, RowDetailState } from '@chobantonov/jsonforms-vue-renderer-common';
import type { IconValue } from '@jsonforms/vue-vuetify';
import {
  VBtn,
  VCardTitle,
  VIcon,
  VSpacer,
  VToolbar,
  VToolbarTitle,
  VTooltip,
} from 'vuetify/components';
import ArrayPanelToggle from './ArrayPanelToggle.vue';

defineProps<{
  label?: string;
  translations: { addAriaLabel?: string; addTooltip?: string };
  styles: { title?: string; toolbar?: string; label?: string; addButton?: string };
  vuetifyProps: (name: string) => Record<string, unknown>;
  panel: ArrayPanelState;
  detail: RowDetailState;
  buttons: RowDetailButtons;
  canAdd: boolean;
  addIcon: IconValue;
}>();
const emit = defineEmits<{ add: [] }>();
</script>

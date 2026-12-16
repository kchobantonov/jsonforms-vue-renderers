<template>
  <v-btn
    v-if="button.visible"
    :color="button.color === 'alternative' ? 'secondary' : button.color"
    :variant="button.color === 'alternative' ? 'tonal' : undefined"
    v-bind="nativeProps"
    type="button"
    :disabled="!button.enabled || loading || nativeProps.disabled === true"
    :loading="loading"
    :aria-busy="loading || undefined"
    :block="button.fullWidth"
    :icon="!!iconActionLabel"
    :aria-label="nativeProps['aria-label'] ?? iconActionLabel"
    :title="nativeProps.title ?? iconActionLabel"
    @click="click"
  >
    <span v-if="iconGlyph" aria-hidden="true">{{ iconGlyph }}</span>
    <v-icon v-else-if="button.icon" :icon="button.icon" aria-hidden="true" />
    <span v-if="button.label">{{ button.label }}</span>
  </v-btn>
</template>

<script setup lang="ts">
import {
  nativeActionButtonOptions,
  useButtonAction,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { VBtn, VIcon } from 'vuetify/components';
import { useFormContext, useVuetifyButton, type ButtonElement } from '../util';

defineOptions({ name: 'button-renderer' });
const props = defineProps(rendererProps<ButtonElement>());
const { button, iconActionLabel, loading, click, vuetifyProps } = useVuetifyButton(
  useButtonAction(props as RendererProps<ButtonElement>, useFormContext()),
);
const nativeProps = computed(() => nativeActionButtonOptions(vuetifyProps('v-btn')));
const iconGlyph = computed(() => {
  const icon = button.value.icon?.trim();
  return icon && /^[\p{P}\p{S}\p{M}\u200d]+$/u.test(icon) ? icon : undefined;
});
</script>

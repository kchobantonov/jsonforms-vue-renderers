<template>
  <div>
    <label
      v-if="!compact && label"
      class="jsonforms-antdv-control-label"
      :data-required="required && !hideRequiredAsterisk"
      :for="id"
    >
      {{ label }}
    </label>
    <MixedTypeSelectRow>
      <ClearableTextField
        data-mixed-type-select
        :show="clearable && value !== ''"
        restore-focus
        trailing-icon
        @clear="emit('change', '')"
      >
        <Select
          ref="select"
          :id="id"
          :disabled="disabled"
          :options="items"
          :status="invalid ? 'error' : undefined"
          :value="value === '' ? undefined : value"
          :get-popup-container="popupContainer"
          style="width: 100%"
          @update:value="emit('change', $event as string)"
          @focus="emit('focus')"
          @blur="emit('blur')"
        />
      </ClearableTextField>
      <template v-if="$slots.value" #value><slot name="value" /></template>
      <template v-if="nested" #action>
        <ActionTooltip :label="viewLabel">
          <Button type="text" :aria-label="viewLabel" @click.stop="emit('navigate')">
            <template #icon><EyeOutlined aria-hidden="true" /></template>
          </Button>
        </ActionTooltip>
      </template>
    </MixedTypeSelectRow>
    <div v-if="description || errors" :id="`${id}-feedback`" class="jsonforms-mixed-type-feedback">
      <div v-if="description" class="jsonforms-mixed-type-description">{{ description }}</div>
      <div v-if="errors" class="jsonforms-mixed-type-error">{{ errors }}</div>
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
import { Button, Select, theme } from 'ant-design-vue';
import { computed, useTemplateRef, watchPostEffect } from 'vue';
import { EyeOutlined } from '@ant-design/icons-vue';
import ClearableTextField from '../../controls/ClearableTextField.vue';
import ActionTooltip from '../../components/ActionTooltip.vue';

const { token } = theme.useToken();

const props = defineProps<
  MixedTypeSelectProps & {
    nested?: boolean;
    compact?: boolean;
    errors?: string;
    description?: string;
  }
>();
const select = useTemplateRef('select');
const popupContainer = computed(() => {
  const root = select.value?.$el as HTMLElement | undefined;
  const dialog = root?.closest('dialog');
  return dialog ? () => dialog : undefined;
});
const emit = defineEmits<MixedTypeSelectEvents & { navigate: [] }>();
const t = useTranslator();
const viewLabel = computed(() => t.value('mixed.viewInTree', 'View in tree'));
watchPostEffect(() => {
  // Ant Design Vue forwards ARIA attributes to the Select wrapper.
  const root = select.value?.$el as HTMLElement | undefined;
  const input = root?.querySelector('input[role="combobox"]');
  input?.setAttribute('aria-invalid', String(!!props.invalid));
  input?.setAttribute('aria-required', String(!!props.required));
  input?.setAttribute('aria-label', props.accessibleLabel ?? props.label);
  const describedBy =
    props.describedBy ?? (props.errors || props.description ? `${props.id}-feedback` : undefined);
  if (describedBy) input?.setAttribute('aria-describedby', describedBy);
  else input?.removeAttribute('aria-describedby');
});
</script>

<style scoped>
.jsonforms-antdv-control-label {
  color: v-bind('token.colorText');
  font-size: v-bind('token.fontSize + "px"');
  font-weight: 650;
}

.jsonforms-antdv-control-label[data-required='true']::after {
  content: ' *';
  color: v-bind('token.colorError');
}
.jsonforms-mixed-type-description {
  color: v-bind('token.colorTextSecondary');
}

.jsonforms-mixed-type-error {
  color: v-bind('token.colorError');
}
</style>

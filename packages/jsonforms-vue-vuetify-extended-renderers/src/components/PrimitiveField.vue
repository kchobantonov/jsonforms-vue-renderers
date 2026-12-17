<template>
  <PrimitivePresence
    v-bind="primitivePresenceProps(props, booleanClearValue, nullClearValue)"
    clear-in-control
    hide-unset-label
    @change="$emit('change', $event)"
  >
    <template
      #default="{ checked, indeterminate, disabled, readonly, describe, change, canClear, clear }"
    >
      <component
        :is="toggle ? VSwitch : VCheckbox"
        v-bind="inputProps"
        class="vuetify-primitive-input"
        center-affix
        :aria-readonly="readonly || undefined"
        :aria-describedby="describe(description)"
        :role="toggle ? 'switch' : undefined"
        :model-value="checked"
        :indeterminate="toggle ? undefined : indeterminate"
        :disabled="disabled"
        :readonly="readonly"
        :required="false"
        :label="label"
        @update:model-value="change"
      >
        <template v-if="canClear" #append>
          <VBtn
            type="button"
            icon="$clear"
            variant="text"
            size="x-small"
            :aria-label="t('control.clearValue', 'Clear value')"
            data-jsonforms-primitive-clear
            @mousedown.prevent
            @click="clear"
          />
        </template>
      </component>
    </template>
  </PrimitivePresence>
</template>

<script setup lang="ts">
import {
  PrimitivePresence,
  primitivePresenceProps,
  type PrimitiveFieldProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn, VCheckbox, VSwitch } from 'vuetify/components';
import { determineClearValue } from '@jsonforms/vue-vuetify';
import { useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';

const props = defineProps<PrimitiveFieldProps>();
defineEmits<{ change: [boolean | null | undefined] }>();
const t = useTranslator();
const booleanClearValue = determineClearValue(false);
const nullClearValue = determineClearValue(null);
const description = computed(() => {
  const input = props.inputProps;
  const messages =
    typeof input?.id === 'string' && input.hideDetails !== true
      ? `${input.id}-messages`
      : undefined;
  return [input?.['aria-describedby'], messages]
    .filter((value) => typeof value === 'string')
    .join(' ');
});
</script>

<style scoped>
.vuetify-primitive-input {
  flex: 0 1 auto;
  min-inline-size: 0;
}
</style>

<template>
  <VSheet
    v-if="inspecting"
    :id="id"
    ref="inspection"
    tag="span"
    color="transparent"
    class="d-inline-flex align-center ga-2"
    role="group"
    :aria-label="label || chooseLabel"
    :aria-invalid="invalid"
    :aria-description="description"
    tabindex="0"
    @focus="$emit('focus')"
    @blur="$emit('blur')"
  >
    <VAvatar :color="swatch || 'transparent'" size="20" rounded="sm" border aria-hidden="true" />
    {{ readonlyValue || t('color.empty', 'No color') }}
  </VSheet>
  <VDialog v-model="open" :aria-label="chooseLabel" max-width="360" @after-leave="finish">
    <template #activator="{ props: activator }">
      <VBtn
        v-if="!inspecting"
        v-bind="activator"
        :id="id"
        ref="trigger"
        :aria-label="triggerLabel"
        :aria-description="description"
        :aria-invalid="invalid"
        @focus="$emit('focus')"
        @blur="!open && $emit('blur')"
        :disabled="disabled"
        :icon="displayValue === undefined"
        :size="inline ? 24 : 'small'"
        variant="text"
      >
        <VAvatar
          :color="swatch || 'transparent'"
          size="20"
          rounded="sm"
          border
          aria-hidden="true"
        />
        <span v-if="displayValue" class="ml-2 text-none">{{ displayValue }}</span>
      </VBtn>
    </template>
    <VCard>
      <VColorPicker
        :model-value="color ?? null"
        :disabled="disabled"
        mode="rgba"
        width="100%"
        elevation="0"
        hide-inputs
        :hide-sliders="!color"
        @update:model-value="chooseNative"
      />
      <VCardText>
        <VSelect
          :model-value="view"
          :items="formats"
          :label="t('color.channels', 'Color channels')"
          density="compact"
          @update:model-value="setView"
        />
        <VTextField
          :model-value="channelText"
          :label="t('color.channelValue', 'Channel value')"
          :error-messages="channelError"
          density="compact"
          spellcheck="false"
          v-bind="channelEvents"
          @update:model-value="stage(String($event ?? ''))"
          @blur="flush"
          @keydown.enter="confirm"
        />
      </VCardText>
      <VCardActions>
        <VBtn v-if="clearable" @click="clear">{{ t('color.clear', 'Clear color') }}</VBtn>
        <VSpacer />
        <VBtn @click="open = false">{{ t('composite.close', 'Close') }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<script setup lang="ts">
import {
  parseColor,
  useColorPicker,
  type ColorPickerProps,
  type ColorPickerEvents,
  type RgbaColor,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { ref, watch } from 'vue';
import {
  VAvatar,
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VColorPicker,
  VDialog,
  VSelect,
  VSheet,
  VSpacer,
  VTextField,
} from 'vuetify/components';

const props = defineProps<ColorPickerProps & { inline?: boolean }>();
const emit = defineEmits<ColorPickerEvents>();
const trigger = ref<InstanceType<typeof VBtn>>();
const inspection = ref<InstanceType<typeof VSheet>>();
const open = ref(false);
const formats = [
  { title: 'Hex', value: 'hex' },
  { title: 'Hex3', value: 'hex3' },
  { title: 'RGB', value: 'rgb' },
  { title: 'HSB', value: 'hsb' },
];
const {
  t,
  inspecting,
  chooseLabel,
  triggerLabel,
  invalid,
  description,
  channelError,
  view,
  swatch,
  text: channelText,
  setView,
  discardDraft,
  channelEvents,
  stage,
  flush,
  confirm,
  restoreFocus,
} = useColorPicker(
  props,
  (color) => emit('change', color),
  { trigger: () => trigger.value?.$el, inspection: () => inspection.value?.$el },
  () => (open.value = false),
);

function chooseNative(value: unknown) {
  discardDraft();
  const color = typeof value === 'string' ? parseColor(value) : (value as RgbaColor | null);
  if (color && !props.disabled) emit('change', color);
}

function clear() {
  emit('clear');
  discardDraft();
}

function finish() {
  emit('blur');
  restoreFocus();
}

watch(open, (active) => {
  if (active) {
    setView(props.format);
    emit('focus');
  } else discardDraft();
});
</script>

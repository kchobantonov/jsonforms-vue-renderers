<template>
  <Space
    v-if="picker.inspecting"
    :id="id"
    ref="inspection"
    role="group"
    :aria-label="label || picker.chooseLabel"
    :aria-invalid="picker.invalid"
    :aria-description="picker.description"
    tabindex="0"
    @focus="$emit('focus')"
    @blur="$emit('blur')"
  >
    <Avatar shape="square" :size="20" :style="swatchStyle" aria-hidden="true" />
    {{ readonlyValue || picker.t('color.empty', 'No color') }}
  </Space>
  <Button
    v-else
    :id="id"
    ref="trigger"
    :aria-label="picker.triggerLabel"
    :aria-description="picker.description"
    :aria-invalid="picker.invalid"
    @focus="$emit('focus')"
    @blur="!open && $emit('blur')"
    :aria-expanded="open"
    aria-haspopup="dialog"
    :disabled="disabled"
    size="small"
    type="text"
    @click="show"
  >
    <Space size="small">
      <Avatar shape="square" :size="20" :style="swatchStyle" aria-hidden="true" />
      <span v-if="displayValue">{{ displayValue }}</span>
    </Space>
  </Button>
  <Modal
    :open="open"
    :title="picker.chooseLabel"
    :width="360"
    :get-container="false"
    :closable="false"
    :focus-trigger-after-close="false"
    :after-close="finish"
    @cancel="close"
  >
    <Space direction="vertical" :style="{ width: '100%' }">
      <label :for="channelsId">{{ picker.t('color.channels', 'Color channels') }}</label>
      <Select
        :id="channelsId"
        :value="picker.view"
        :options="formats"
        :virtual="false"
        :get-popup-container="formatPopupContainer"
        @update:value="
          picker.setView(formats.find(({ value }) => value === $event)?.value ?? format)
        "
      />
      <Input
        type="color"
        :value="picker.nativeValue"
        :aria-label="picker.chooseLabel"
        @change="picker.chooseNativeHex(($event.target as HTMLInputElement).value)"
      />
      <Input
        :value="picker.text"
        :aria-label="picker.t('color.channelValue', 'Channel value')"
        :aria-invalid="!!picker.channelError"
        :status="picker.channelError ? 'error' : undefined"
        spellcheck="false"
        v-bind="picker.channelEvents"
        @update:value="picker.stage(String($event ?? ''))"
        @blur="picker.flush"
        @keydown.enter="picker.confirm"
      />
      <template v-if="color">
        <TypographyText>{{ picker.t('color.opacity', 'Opacity') }}</TypographyText>
        <Slider
          :value="picker.opacity"
          :aria-label-for-handle="picker.t('color.opacity', 'Opacity')"
          :tip-formatter="(value) => `${value}%`"
          @change="typeof $event === 'number' && picker.chooseOpacity($event)"
        />
      </template>
      <Alert v-if="picker.channelError" type="error" :message="picker.channelError" />
    </Space>
    <template #footer>
      <Button v-if="clearable" @click="clear">{{ picker.t('color.clear', 'Clear color') }}</Button>
      <Button @click="close">{{ picker.t('composite.close', 'Close') }}</Button>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import {
  useColorPicker,
  type ColorPickerEvents,
  type ColorPickerProps,
  type ColorSaveFormat,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  Alert,
  Avatar,
  Button,
  Input,
  Modal,
  Select,
  Slider,
  Space,
  TypographyText,
  theme,
} from 'ant-design-vue';
import { computed, reactive, ref, useId } from 'vue';

const props = defineProps<ColorPickerProps>();
const emit = defineEmits<ColorPickerEvents>();
const trigger = ref<InstanceType<typeof Button>>();
const inspection = ref<InstanceType<typeof Space>>();
const open = ref(false);
const channelsId = useId();
const { token } = theme.useToken();
const formats: { label: string; value: ColorSaveFormat }[] = [
  { label: 'Hex', value: 'hex' },
  { label: 'Hex3', value: 'hex3' },
  { label: 'RGB', value: 'rgb' },
  { label: 'HSB', value: 'hsb' },
];
const picker = reactive(
  useColorPicker(
    props,
    (color) => emit('change', color),
    { trigger: () => trigger.value?.$el, inspection: () => inspection.value?.$el },
    close,
  ),
);
const swatchStyle = computed(() => ({
  backgroundColor: picker.swatch ?? 'transparent',
  border: `1px solid ${token.value.colorBorder}`,
}));

function formatPopupContainer(trigger: HTMLElement) {
  return trigger.closest<HTMLElement>('.ant-modal-content') ?? trigger.parentElement ?? trigger;
}
function show() {
  picker.setView(props.format);
  open.value = true;
  emit('focus');
}

function close() {
  open.value = false;
}

function finish() {
  picker.discardDraft();
  emit('blur');
  picker.restoreFocus();
}

function clear() {
  emit('clear');
  picker.discardDraft();
}
</script>

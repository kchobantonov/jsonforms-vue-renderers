<template>
  <span
    v-if="picker.inspecting"
    :id="id"
    ref="inspection"
    class="color-inspection"
    role="group"
    :aria-label="label || picker.chooseLabel"
    :aria-invalid="picker.invalid"
    :aria-description="picker.description"
    tabindex="0"
    @focus="$emit('focus')"
    @blur="$emit('blur')"
  >
    <span class="color-swatch" :style="swatchStyle" aria-hidden="true" />
    {{ readonlyValue || picker.t('color.empty', 'No color') }}
  </span>
  <Popover :open="open" @update:open="setOpen">
    <PopoverTrigger v-if="!picker.inspecting">
      <Button
        :id="id"
        ref="trigger"
        type="button"
        variant="ghost"
        :size="displayValue ? 'sm' : 'icon'"
        :disabled="disabled"
        :aria-label="picker.triggerLabel"
        :aria-description="picker.description"
        :aria-invalid="picker.invalid"
        @focus="$emit('focus')"
        @blur="blurTrigger"
      >
        <span class="color-swatch" :style="swatchStyle" aria-hidden="true" />
        <span v-if="displayValue">{{ displayValue }}</span>
      </Button>
    </PopoverTrigger>
    <PopoverContent
      class="color-popover"
      align="start"
      :side-offset="4"
      :collision-padding="8"
      :aria-label="picker.chooseLabel"
      @close-auto-focus="finish"
    >
      <FieldGroup>
        <Field>
          <FieldLabel :for="formatId">{{
            picker.t('color.channels', 'Color channels')
          }}</FieldLabel>
          <NativeSelect
            :id="formatId"
            :value="picker.view"
            @change="picker.setView(($event.target as HTMLSelectElement).value as ColorSaveFormat)"
          >
            <option value="hex">Hex</option>
            <option value="hex3">Hex3</option>
            <option value="rgb">RGB</option>
            <option value="hsb">HSB</option>
          </NativeSelect>
        </Field>
        <Input
          type="color"
          :model-value="picker.nativeValue"
          :aria-label="picker.chooseLabel"
          @change="picker.chooseNativeHex(($event.target as HTMLInputElement).value)"
        />
        <Field :data-invalid="!!picker.channelError">
          <FieldLabel :for="channelId">{{
            picker.t('color.channelValue', 'Channel value')
          }}</FieldLabel>
          <Input
            :id="channelId"
            :model-value="picker.text"
            :disabled="disabled"
            :aria-invalid="!!picker.channelError"
            :aria-describedby="picker.channelError ? errorId : undefined"
            spellcheck="false"
            v-bind="picker.channelEvents"
            @update:model-value="picker.stage(String($event ?? ''))"
            @blur="picker.flush"
            @keydown.enter="picker.confirm"
          />
          <FieldError v-if="picker.channelError" :id="errorId">{{
            picker.channelError
          }}</FieldError>
        </Field>
        <Field v-if="color">
          <span>{{ opacityLabel }}</span>
          <Slider
            :model-value="[picker.opacity]"
            :thumb-label="opacityLabel"
            @update:model-value="
              ([value] = []) => value !== undefined && picker.chooseOpacity(value)
            "
          />
        </Field>
        <DialogFooter>
          <Button v-if="clearable" type="button" variant="ghost" @click="clear">
            {{ picker.t('color.clear', 'Clear color') }}
          </Button>
          <Button type="button" variant="outline" @click="close">
            {{ picker.t('composite.close', 'Close') }}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </PopoverContent>
  </Popover>
</template>

<script setup lang="ts">
import {
  useColorPicker,
  type ColorPickerEvents,
  type ColorPickerProps,
  type ColorSaveFormat,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { DialogFooter } from '@jsonforms-vue-shadcn-ui/dialog';
import { Field, FieldError, FieldGroup, FieldLabel } from '@jsonforms-vue-shadcn-ui/field';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { NativeSelect } from '@jsonforms-vue-shadcn-ui/native-select';
import { Popover, PopoverContent, PopoverTrigger } from '@jsonforms-vue-shadcn-ui/popover';
import { Slider } from '@jsonforms-vue-shadcn-ui/slider';
import { computed, reactive, ref, useId } from 'vue';

const props = defineProps<ColorPickerProps>();
const emit = defineEmits<ColorPickerEvents>();
const trigger = ref<InstanceType<typeof Button>>();
const inspection = ref<HTMLElement>();
const open = ref(false);
const formatId = useId();
const channelId = useId();
const errorId = useId();
const picker = reactive(
  useColorPicker(
    props,
    (color) => emit('change', color),
    { trigger: () => trigger.value?.$el, inspection: () => inspection.value },
    close,
  ),
);
const swatchStyle = computed(() => ({ '--color-swatch': picker.swatch }));
const opacityLabel = computed(() => picker.t('color.opacity', 'Opacity'));

function setOpen(next: boolean) {
  if (next && !props.disabled) {
    picker.setView(props.format);
    open.value = true;
    emit('focus');
  } else close();
}

function close() {
  open.value = false;
}

function blurTrigger() {
  if (!open.value) emit('blur');
}

function finish(event: Event) {
  if (picker.inspecting) {
    event.preventDefault();
    picker.restoreFocus();
  }
  picker.discardDraft();
  emit('blur');
}

function clear() {
  emit('clear');
  picker.discardDraft();
}
</script>

<style scoped>
.color-popover {
  box-sizing: border-box;
  width: min(20rem, calc(100vw - 1rem));
  max-height: min(calc(100dvh - 1rem), var(--reka-popover-content-available-height, 100dvh));
  overflow-y: auto;
  padding: 0.75rem;
}

.color-inspection {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.color-swatch {
  width: 1.25rem;
  height: 1.25rem;
  flex: none;
  border: 1px solid var(--jsonforms-shadcn-border);
  border-radius: 0.25rem;
  background:
    linear-gradient(var(--color-swatch, transparent), var(--color-swatch, transparent)),
    repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%) 50% / 0.5rem 0.5rem;
}
</style>

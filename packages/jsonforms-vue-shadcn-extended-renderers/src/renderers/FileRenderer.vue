<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: localError || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <div class="jsonforms-shadcn-file-actions">
      <Input
        :id="`${control.id}-input`"
        type="file"
        :class="styles.control.input"
        :accept="accept"
        :disabled="disabled"
        :autofocus="appliedOptions.focus"
        :required="control.required"
        v-bind="shadcnProps('input')"
        @change="selectFile"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <Button
        v-if="control.data"
        type="button"
        variant="outline"
        :disabled="disabled"
        @click="clear"
      >
        Clear
      </Button>
    </div>
    <div v-if="reading" class="jsonforms-shadcn-file-progress" role="status">
      <progress :value="progress" max="100" />
      <span>{{ progress ? `${Math.ceil(progress)}%` : 'Attaching file...' }}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label="Cancel file upload"
        @click="abort"
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  </ControlWrapper>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  ControlWrapper,
  determineClearValue,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { XIcon } from '@lucide/vue';
import { computed, ref } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const localError = ref('');
const fileInput = ref<HTMLInputElement>();
const activeReader = ref<FileReader>();
const reading = ref(false);
const progress = ref(0);
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  onChange,
  handleFocus,
  handleBlur,
  shadcnProps,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const disabled = computed(() => !control.value.enabled || control.value.readonly);
const accept = computed(
  () =>
    (control.value.schema as { contentMediaType?: string }).contentMediaType ??
    appliedOptions.value.accept,
);
const toLimit = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
};
const fileLimit = (kind: 'min' | 'max') => {
  const schema = control.value.schema as Record<string, unknown>;
  const normal = kind === 'min' ? 'formatMinimum' : 'formatMaximum';
  const exclusive = kind === 'min' ? 'formatExclusiveMinimum' : 'formatExclusiveMaximum';
  const direct = toLimit(schema[normal] ?? appliedOptions.value[normal]);
  return direct !== undefined
    ? { value: direct, exclusive: false }
    : { value: toLimit(schema[exclusive] ?? appliedOptions.value[exclusive]), exclusive: true };
};
const formatBytes = (bytes: number) => {
  if (!bytes) return '0 Bytes';
  const units = ['Bytes', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${Number((bytes / 1024 ** index).toFixed(2))} ${units[index]}`;
};
const validateSize = (file: File) => {
  const min = fileLimit('min');
  const max = fileLimit('max');
  if (max.value !== undefined && (max.exclusive ? file.size >= max.value : file.size > max.value))
    return `size should be less than ${formatBytes(max.value)}`;
  if (min.value !== undefined && (min.exclusive ? file.size <= min.value : file.size < min.value))
    return `size should be greater than ${formatBytes(min.value)}`;
  return '';
};
const resetReader = () => {
  reading.value = false;
  progress.value = 0;
  activeReader.value = undefined;
};
const abort = () => {
  activeReader.value?.abort();
  if (fileInput.value) fileInput.value.value = '';
  resetReader();
};
const clear = () => {
  abort();
  localError.value = '';
  onChange(clearValue);
};

const selectFile = async (event: Event) => {
  fileInput.value = event.target as HTMLInputElement;
  const file = fileInput.value.files?.[0];
  // Canceling the picker must preserve the existing value.
  if (!file) return;
  localError.value = validateSize(file);
  if (localError.value) {
    if (fileInput.value) fileInput.value.value = '';
    return;
  }
  reading.value = true;
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      activeReader.value = reader;
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onabort = () => reject(new DOMException('Aborted', 'AbortError'));
      reader.onerror = () => reject(reader.error);
      reader.onprogress = (event) => {
        if (event.lengthComputable) progress.value = (event.loaded / event.total) * 100;
      };
      reader.readAsDataURL(file);
    });
    const format = control.value.schema.format;
    if (format === 'binary')
      onChange(dataUrl.replace(';base64,', `;filename=${encodeURIComponent(file.name)};base64,`));
    else if (format === 'uri') onChange(dataUrl);
    else onChange(dataUrl.slice(dataUrl.indexOf(',') + 1));
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError'))
      localError.value = 'Failed to process file';
  } finally {
    resetReader();
  }
};
</script>

<style scoped>
.jsonforms-shadcn-file-actions,
.jsonforms-shadcn-file-progress {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.jsonforms-shadcn-file-actions {
  flex-wrap: wrap;
}
.jsonforms-shadcn-file-progress {
  margin-top: 0.5rem;
}
.jsonforms-shadcn-file-progress progress {
  flex: 1;
}
</style>

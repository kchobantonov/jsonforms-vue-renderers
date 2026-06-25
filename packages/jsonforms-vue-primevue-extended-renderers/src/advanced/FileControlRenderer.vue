<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: localError || controlWrapper.errors }"
    :styles="styles"
    :is-focused="isFocused"
    :applied-options="appliedOptions"
  >
    <div class="jsonforms-primevue-file-actions">
      <FileUpload
        mode="basic"
        custom-upload
        auto
        :accept="accept"
        :disabled="!control.enabled"
        choose-label="Choose file"
        @select="selectFile"
      />
      <Button
        v-if="control.data"
        type="button"
        label="Clear"
        severity="secondary"
        text
        @click="onChange(undefined)"
      />
    </div>
  </ControlWrapper>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import {
  ControlWrapper,
  usePrimeVueControl,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import Button from 'primevue/button';
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload';
import { computed, ref } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const localError = ref('');
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  onChange,
} = usePrimeVueControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
);
const accept = computed(
  () =>
    (control.value.schema as { contentMediaType?: string }).contentMediaType ??
    appliedOptions.value.accept,
);
const selectFile = async (event: FileUploadSelectEvent) => {
  const file = Array.isArray(event.files) ? event.files[0] : event.files;
  if (!file) return;
  localError.value = '';
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    const format = control.value.schema.format;
    if (format === 'binary') {
      onChange(
        dataUrl.replace(
          ';base64,',
          `;filename=${encodeURIComponent(file.name)};base64,`,
        ),
      );
    } else if (format === 'uri') {
      onChange(dataUrl);
    } else {
      onChange(dataUrl.slice(dataUrl.indexOf(',') + 1));
    }
  } catch {
    localError.value = 'Failed to process file';
  }
};
</script>

<style scoped>
.jsonforms-primevue-file-actions {
  align-items: center;
  display: flex;
  gap: 0.5rem;
}
</style>

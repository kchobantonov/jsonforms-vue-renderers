<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: localError || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <div class="jsonforms-shadcn-file-actions">
      <input
        :id="`${control.id}-input`"
        type="file"
        :accept="accept"
        :disabled="!control.enabled || control.readonly"
        @change="selectFile"
      />
      <button
        v-if="control.data"
        type="button"
        class="jsonforms-shadcn-button"
        :disabled="!control.enabled || control.readonly"
        @click="onChange(undefined)"
      >
        Clear
      </button>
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
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { computed, ref } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const localError = ref('');
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  onChange,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const accept = computed(
  () =>
    (control.value.schema as { contentMediaType?: string }).contentMediaType ??
    appliedOptions.value.accept,
);

const selectFile = async (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0];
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
.jsonforms-shadcn-file-actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>

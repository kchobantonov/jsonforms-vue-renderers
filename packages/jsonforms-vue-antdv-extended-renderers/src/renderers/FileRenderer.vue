<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: localError || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <Space>
      <Upload
        :accept="accept"
        :before-upload="beforeUpload"
        :disabled="!control.enabled || control.readonly"
        :file-list="[]"
      >
        <Button :disabled="!control.enabled || control.readonly">
          Choose file
        </Button>
      </Upload>
      <Button
        v-if="control.data"
        type="default"
        :disabled="!control.enabled || control.readonly"
        @click="onChange(undefined)"
      >
        Clear
      </Button>
    </Space>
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
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import { Button, Space, Upload, type UploadProps } from 'ant-design-vue';
import { computed, ref } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const localError = ref('');
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  onChange,
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const accept = computed(
  () =>
    (control.value.schema as { contentMediaType?: string }).contentMediaType ??
    appliedOptions.value.accept,
);

const selectFile = async (file: File) => {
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

const beforeUpload: UploadProps['beforeUpload'] = (file) => {
  void selectFile(file as File);
  return false;
};
</script>

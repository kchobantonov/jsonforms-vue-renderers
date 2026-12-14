<template>
  <DispatchCell
    v-if="control.visible"
    :schema="control.schema"
    :uischema="uischema"
    :path="control.path"
    :enabled="control.enabled"
    :readonly="control.readonly"
    :cells="control.cells"
    :renderers="control.renderers"
  />
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { DispatchCell, rendererProps, useJsonFormsControl } from '@jsonforms/vue';

const props = defineProps(rendererProps<ControlElement>());
const { control } = useJsonFormsControl(props);
</script>

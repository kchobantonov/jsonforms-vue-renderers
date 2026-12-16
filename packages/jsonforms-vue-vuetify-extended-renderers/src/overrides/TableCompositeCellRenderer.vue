<template>
  <DispatchCell
    v-if="control.visible"
    :schema="control.schema"
    :authored-schema="authoredReferenceSchema(props.schema, props.uischema)"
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
import { ExtendedDispatchCell as DispatchCell } from '@chobantonov/jsonforms-vue-extended-renderers';
import { authoredReferenceSchema } from '@chobantonov/jsonforms-vue-renderer-common';
import { rendererProps, useJsonFormsControl } from '@jsonforms/vue';

const props = defineProps(rendererProps<ControlElement>());
const { control } = useJsonFormsControl(props);
</script>

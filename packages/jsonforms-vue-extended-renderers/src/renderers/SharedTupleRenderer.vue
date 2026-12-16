<template>
  <fieldset
    v-if="control.visible"
    class="jsonforms-tuple"
    :class="{ 'jsonforms-tuple-bordered': showBorder }"
  >
    <legend v-if="control.label">{{ control.label }}</legend>
    <p v-if="control.description">{{ control.description }}</p>
    <p v-if="!definition" role="alert" class="jsonforms-tuple-error">
      {{
        t(
          'tuple.configuration',
          'Tuple presentation requires positional schemas or equal array bounds.',
        )
      }}
    </p>
    <template v-else>
      <TupleFields
        :schema="control.schema"
        :layout="positionLayout"
        :binding="positionProps"
        :registry="control.renderers"
        :vertical="vertical"
      />
      <TupleTail
        :control="control"
        :dispatch-schema="props.schema"
        :definition="definition"
        :position-props="positionProps"
        :delete-dialog="deleteDialog"
        :pager="pager"
      />
    </template>
    <p v-if="control.errors" role="alert" class="jsonforms-tuple-error">{{ control.errors }}</p>
  </fieldset>
</template>

<script setup lang="ts">
import { isLayout, type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, type PropType, type Component } from 'vue';
import TupleFields from '../components/TupleFields.vue';
import TupleTail from '../components/TupleTail.vue';
import { tupleDefinition } from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps({
  ...rendererProps<ControlElement>(),
  deleteDialog: [Object, Function] as PropType<Component>,
  pager: [Object, Function] as PropType<Component>,
});
const { control, handleChange } = useJsonFormsControl(props as RendererProps<ControlElement>);
const t = useTranslator();
const local = computed(() => control.value.uischema.options);
const extended = computed(() => control.value.config?.jsonformsExtended);
const vertical = computed(() => local.value?.vertical ?? extended.value?.tuple?.vertical ?? false);
const showBorder = computed(
  () => local.value?.showBorder ?? extended.value?.tuple?.showBorder ?? true,
);
const definition = computed(() =>
  tupleDefinition(control.value.schema, local.value?.variant === 'tuple'),
);
const positionLayout = computed(() => {
  const detail = local.value?.detail;
  return detail && typeof detail === 'object' && isLayout(detail) ? detail : undefined;
});
const data = computed<unknown[]>(() =>
  Array.isArray(control.value.data) ? control.value.data : [],
);
const positionProps = computed(() => ({
  prefix: definition.value?.prefix ?? [],
  rootSchema: control.value.rootSchema,
  parentPath: control.value.path,
  data: data.value,
  enabled: control.value.enabled,
  readonly: control.value.readonly,
  positionOptions: local.value,
  write: (next: unknown[]) => handleChange(control.value.path, next),
}));
</script>

<style scoped>
.jsonforms-tuple {
  min-inline-size: 0;
  padding: 0;
  border: 0;
}
.jsonforms-tuple-bordered {
  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  border-radius: var(--ant-border-radius, 0.375rem);
  padding: 0.75rem;
}
.jsonforms-tuple legend {
  font-weight: 600;
}
.jsonforms-tuple-error {
  color: var(--jsonforms-error-color, #b42318);
}
</style>

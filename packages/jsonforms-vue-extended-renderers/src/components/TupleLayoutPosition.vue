<template>
  <template v-if="control.visible && binding">
    <p v-if="index === undefined" role="status" class="jsonforms-tuple-layout-diagnostic">
      {{
        t('tuple.invalidScope', `The tuple layout names an invalid position: ${scope}.`, {
          scope,
        }).replace('{scope}', () => scope)
      }}
    </p>
    <TuplePosition
      v-else
      :key="index"
      v-bind="binding"
      :schema="binding.prefix[index]"
      :index="index"
      :authored="control.uischema"
      :enabled="binding.enabled && control.enabled"
      :readonly="binding.readonly || control.readonly"
    />
  </template>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, inject } from 'vue';
import { TupleLayoutBinding, tuplePositionIndex } from '../util/tupleLayout';
import TuplePosition from './TuplePosition.vue';

const props = defineProps(rendererProps<ControlElement>());
const { control } = useJsonFormsControl(props as RendererProps<ControlElement>);
const binding = inject(TupleLayoutBinding);
const t = useTranslator();
const scope = computed(() => control.value.uischema.scope ?? '');
const index = computed(() => tuplePositionIndex(scope.value, binding?.value.prefix.length ?? 0));
</script>

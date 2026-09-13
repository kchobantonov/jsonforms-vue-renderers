<template>
  <FieldSet
    v-if="input.layout.value.visible"
    :class="[
      input.styles.group.root,
      input.appliedOptions.value.bare === true ? input.styles.group.bare : undefined,
      input.appliedOptions.value.alignLeft ? input.styles.group.alignLeft : undefined,
    ]"
    v-bind="input.shadcnProps('Group')"
  >
    <FieldLegend
      v-if="input.layout.value.label || group.collapsible.value || group.hasData.value"
      :class="input.styles.group.label"
    >
      {{ input.layout.value.label }}
      <span v-if="group.hasData.value" role="img" aria-label="Contains data" data-group-indicator
        >●</span
      >
      <Button
        v-if="group.collapsible.value"
        type="button"
        variant="ghost"
        size="icon"
        :aria-label="input.layout.value.label || 'Group'"
        :aria-expanded="!group.collapsed.value"
        :aria-controls="group.contentId"
        @click="group.toggle()"
        ><span aria-hidden="true">{{ group.collapsed.value ? '▸' : '▾' }}</span></Button
      >
    </FieldLegend>
    <div :id="group.contentId" :hidden="group.collapsed.value">
      <div
        v-for="(element, index) in elements"
        :key="input.layout.value.path + '-' + index"
        :class="input.styles.group.item"
      >
        <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
      </div>
    </div>
  </FieldSet>
</template>

<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import { computed } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { useGroupState } from '@chobantonov/jsonforms-vue-extended-renderers';
import { FieldLegend, FieldSet } from '@jsonforms-vue-shadcn-ui/field';
import { useShadcnLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Layout>());
const input = useShadcnLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);
const group = useGroupState(input.layout, input.appliedOptions);
</script>

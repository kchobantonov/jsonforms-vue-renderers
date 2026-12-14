<template>
  <div
    v-if="input.layout.value.visible && hasGroupRegions(input.layout.value.uischema)"
    :class="[input.styles.group.root, 'bg-card text-card-foreground rounded-xl border shadow-sm']"
    v-bind="input.shadcnProps('Group')"
  >
    <GroupRegions :layout="input.layout.value" :group="group" :item-class="input.styles.group.item">
      <template #disclosure="{ label, controls, expanded, toggle }">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="jsonforms-group-disclosure"
          :aria-label="label"
          :aria-controls="controls"
          :aria-expanded="expanded"
          @click="toggle"
          ><ChevronDownIcon v-if="expanded" aria-hidden="true" /><ChevronRightIcon
            v-else
            aria-hidden="true"
        /></Button>
      </template>
    </GroupRegions>
  </div>
  <FieldSet
    v-else-if="input.layout.value.visible"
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
      <SectionDataIndicator v-if="group.hasData.value" />
      <ContainerValidationIndicator
        :element="input.layout.value.uischema"
        :path="input.layout.value.path"
      />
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
        v-for="{ element, index, part } in slots"
        :key="input.layout.value.path + '-' + index"
        :class="input.styles.group.item"
        :data-part="part"
        :style="itemStyle(element, index)"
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
import { ChevronDownIcon, ChevronRightIcon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  ContainerValidationIndicator,
  GroupRegions,
  SectionDataIndicator,
  useGroupState,
  useLayoutSlots,
  useGroupItemSizing,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { hasGroupRegions } from '@chobantonov/jsonforms-vue-renderer-common';
import { FieldLegend, FieldSet } from '@jsonforms-vue-shadcn-ui/field';
import { useShadcnLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Layout>());
const input = useShadcnLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const slots = useLayoutSlots(input.layout);
const itemStyle = useGroupItemSizing(input.layout, slots);
const group = useGroupState(input.layout, input.appliedOptions);
</script>

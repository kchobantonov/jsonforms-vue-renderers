<template>
  <div
    v-if="showRegions"
    :class="[input.styles.group.root, 'bg-card text-card-foreground rounded-xl border shadow-sm']"
    v-bind="input.shadcnProps('Group')"
  >
    <GroupRegions
      :validation-summary="SectionValidationSummary"
      :layout="input.layout.value"
      :group="group"
      :item-class="input.styles.group.item"
    >
      <template #disclosure="disclosure">
        <GroupDisclosure v-bind="{ ...disclosure, ...disclosureOptions }" />
      </template>
    </GroupRegions>
  </div>
  <FieldSet
    v-else-if="input.layout.value.visible"
    :class="groupClasses"
    v-bind="input.shadcnProps('Group')"
  >
    <FieldLegend v-if="showLegend" :class="input.styles.group.label">
      {{ input.layout.value.label }}
      <GroupIndicators :layout="input.layout.value" :has-data="group.hasData.value" />
      <GroupDisclosure
        v-if="group.collapsible.value"
        v-bind="disclosureOptions"
        :label="groupLabel"
        :controls="group.contentId"
        :expanded="!group.collapsed.value"
        :toggle="group.toggle"
      />
    </FieldLegend>
    <SectionValidationSummary v-if="showLegend" :layout="input.layout.value" />
    <div :id="group.contentId" :hidden="group.collapsed.value">
      <GroupItems v-bind="itemProps" :item-class="input.styles.group.item" />
    </div>
  </FieldSet>
</template>

<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { ChevronDownIcon, ChevronRightIcon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { computed } from 'vue';
import {
  GroupDisclosure,
  GroupIndicators,
  GroupItems,
  GroupRegions,
  useGroupState,
  useGroupItems,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { hasGroupRegions } from '@chobantonov/jsonforms-vue-renderer-common';
import { FieldLegend, FieldSet } from '@jsonforms-vue-shadcn-ui/field';
import { useShadcnLayout } from '../util';

const disclosureOptions = {
  button: Button,
  buttonProps: { type: 'button', variant: 'ghost', size: 'icon' },
  expandedIcon: ChevronDownIcon,
  collapsedIcon: ChevronRightIcon,
};

const props = defineProps(rendererProps<Layout>());
const input = useShadcnLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const itemProps = useGroupItems(input.layout);
const group = useGroupState(input.layout, input.appliedOptions);
const showRegions = computed(
  () => input.layout.value.visible && hasGroupRegions(input.layout.value.uischema),
);
const groupLabel = computed(() => input.layout.value.label || 'Group');
const showLegend = computed(
  () => !!input.layout.value.label || group.collapsible.value || group.hasData.value,
);
const groupClasses = computed(() => [
  input.styles.group.root,
  input.appliedOptions.value.bare === true ? input.styles.group.bare : undefined,
  input.appliedOptions.value.alignLeft ? input.styles.group.alignLeft : undefined,
]);
</script>

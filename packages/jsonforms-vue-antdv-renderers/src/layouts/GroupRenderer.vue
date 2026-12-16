<template>
  <Card v-if="showRegions" :class="input.styles.group.root" v-bind="input.antdvProps('Card')">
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
  </Card>
  <template v-else-if="showCollapse">
    <Collapse
      :active-key="expandedKeys"
      @change="group.toggle()"
      :class="input.styles.group.root"
      v-bind="{ ...$attrs, ...input.antdvProps('Collapse') }"
    >
      <CollapsePanel
        key="group"
        v-collapse-panel-accessibility="{ label: groupLabel, contentId: group.contentId }"
        :header="groupHeading"
        :force-render="true"
        @keydown.space="activateCollapseHeader"
      >
        <template #extra
          ><GroupIndicators :layout="input.layout.value" :has-data="group.hasData.value"
        /></template>
        <GroupItems v-bind="itemProps" :item-class="input.styles.group.item" />
      </CollapsePanel>
    </Collapse>
    <SectionValidationSummary :layout="input.layout.value" />
  </template>
  <fieldset v-else-if="showBare" :class="[groupClasses, input.styles.group.bare]">
    <legend v-if="showLegend" :class="input.styles.group.label">
      {{ input.layout.value.label
      }}<GroupIndicators :layout="input.layout.value" :has-data="group.hasData.value" />
    </legend>
    <SectionValidationSummary :layout="input.layout.value" />
    <GroupItems v-bind="itemProps" :item-class="input.styles.group.item" />
  </fieldset>
  <Card
    v-else-if="input.layout.value.visible"
    :title="input.layout.value.label"
    :class="groupClasses"
    v-bind="input.antdvProps('Card')"
  >
    <template #extra
      ><GroupIndicators
        :layout="input.layout.value"
        :has-data="group.hasData.value"
        :show-validation="!!input.layout.value.label"
    /></template>
    <SectionValidationSummary :layout="input.layout.value" />
    <GroupItems v-bind="itemProps" :item-class="input.styles.group.item" />
  </Card>
</template>

<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { DownOutlined, RightOutlined } from '@ant-design/icons-vue';
import { Button, Card, Collapse, CollapsePanel } from 'ant-design-vue';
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
import { useAntdvLayout } from '../util';
import {
  activateCollapseHeader,
  collapsePanelAccessibility as vCollapsePanelAccessibility,
} from './common';

const disclosureOptions = {
  button: Button,
  buttonProps: { type: 'text', size: 'small', htmlType: 'button' },
  expandedIcon: DownOutlined,
  collapsedIcon: RightOutlined,
};

const props = defineProps(rendererProps<Layout>());
const input = useAntdvLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const itemProps = useGroupItems(input.layout);
const group = useGroupState(input.layout, input.appliedOptions);
const expandedKeys = computed(() => (group.collapsed.value ? [] : ['group']));
const groupLabel = computed(() => input.layout.value.label || 'Group');
const groupHeading = computed(() =>
  group.ownsObject.value ? input.layout.value.label : groupLabel.value,
);
const showLegend = computed(() => !!input.layout.value.label || group.hasData.value);
const showRegions = computed(
  () => input.layout.value.visible && hasGroupRegions(input.layout.value.uischema),
);
const showCollapse = computed(() => input.layout.value.visible && group.collapsible.value);
const showBare = computed(
  () => input.layout.value.visible && input.appliedOptions.value.bare === true,
);
const groupClasses = computed(() => [
  input.styles.group.root,
  input.appliedOptions.value.alignLeft && input.styles.group.alignLeft,
]);
</script>

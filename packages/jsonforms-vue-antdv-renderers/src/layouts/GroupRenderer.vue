<template>
  <Card v-if="showRegions" :class="input.styles.group.root" v-bind="input.antdvProps('Card')">
    <GroupRegions :layout="input.layout.value" :group="group" :item-class="input.styles.group.item">
      <template #disclosure="{ label, controls, expanded, toggle }">
        <Button
          type="text"
          size="small"
          native-type="button"
          class="jsonforms-group-disclosure"
          :aria-label="label"
          :aria-controls="controls"
          :aria-expanded="expanded"
          @click="toggle"
          ><DownOutlined v-if="expanded" aria-hidden="true" /><RightOutlined
            v-else
            aria-hidden="true"
        /></Button>
      </template>
    </GroupRegions>
  </Card>
  <Collapse
    v-else-if="showCollapse"
    :active-key="group.collapsed.value ? [] : ['group']"
    @change="group.toggle()"
    :class="input.styles.group.root"
    v-bind="input.antdvProps('Collapse')"
  >
    <CollapsePanel
      key="group"
      :header="input.layout.value.label || 'Group'"
      :force-render="true"
      @keydown.space="activateCollapseHeader"
    >
      <template #extra
        ><SectionDataIndicator v-if="group.hasData.value" />
        <ContainerValidationIndicator
          :element="input.layout.value.uischema"
          :path="input.layout.value.path"
      /></template>
      <div
        v-for="{ element, index, part } in slots"
        :key="input.layout.value.path + '-' + index"
        :class="input.styles.group.item"
        :data-part="part"
        :style="itemStyle(element, index)"
      >
        <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
      </div>
    </CollapsePanel>
  </Collapse>
  <fieldset v-else-if="showBare" :class="[groupClasses, input.styles.group.bare]">
    <legend
      v-if="input.layout.value.label || group.hasData.value"
      :class="input.styles.group.label"
    >
      {{ input.layout.value.label }}<SectionDataIndicator v-if="group.hasData.value" />
      <ContainerValidationIndicator
        :element="input.layout.value.uischema"
        :path="input.layout.value.path"
      />
    </legend>
    <div
      v-for="{ element, index, part } in slots"
      :key="input.layout.value.path + '-' + index"
      :class="input.styles.group.item"
      :data-part="part"
      :style="itemStyle(element, index)"
    >
      <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
    </div>
  </fieldset>
  <Card
    v-else-if="input.layout.value.visible"
    :title="input.layout.value.label"
    :class="groupClasses"
    v-bind="input.antdvProps('Card')"
  >
    <template #extra
      ><SectionDataIndicator v-if="group.hasData.value" />
      <ContainerValidationIndicator
        v-if="input.layout.value.label"
        :element="input.layout.value.uischema"
        :path="input.layout.value.path"
    /></template>
    <div
      v-for="{ element, index, part } in slots"
      :key="input.layout.value.path + '-' + index"
      :class="input.styles.group.item"
      :data-part="part"
      :style="itemStyle(element, index)"
    >
      <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
    </div>
  </Card>
</template>

<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import { DownOutlined, RightOutlined } from '@ant-design/icons-vue';
import { Button, Card, Collapse, CollapsePanel } from 'ant-design-vue';
import { computed } from 'vue';
import {
  ContainerValidationIndicator,
  GroupRegions,
  SectionDataIndicator,
  useGroupState,
  useLayoutSlots,
  useGroupItemSizing,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { hasGroupRegions } from '@chobantonov/jsonforms-vue-renderer-common';
import { useAntdvLayout } from '../util';
import { activateCollapseHeader, dispatchProps } from './common';

const props = defineProps(rendererProps<Layout>());
const input = useAntdvLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const slots = useLayoutSlots(input.layout);
const itemStyle = useGroupItemSizing(input.layout, slots);
const group = useGroupState(input.layout, input.appliedOptions);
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

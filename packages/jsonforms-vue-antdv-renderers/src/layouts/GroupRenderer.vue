<template>
  <Collapse
    v-if="input.layout.value.visible && group.collapsible.value"
    :active-key="group.collapsed.value ? [] : ['group']"
    @change="group.toggle()"
    :class="input.styles.group.root"
    v-bind="input.antdvProps('Collapse')"
  >
    <CollapsePanel key="group" :header="input.layout.value.label || 'Group'" :force-render="true">
      <template #extra
        ><span v-if="group.hasData.value" role="img" aria-label="Contains data" data-group-indicator
          >●</span
        ></template
      >
      <div
        v-for="(element, index) in elements"
        :key="input.layout.value.path + '-' + index"
        :class="input.styles.group.item"
      >
        <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
      </div>
    </CollapsePanel>
  </Collapse>
  <fieldset
    v-else-if="input.layout.value.visible && input.appliedOptions.value.bare === true"
    :class="[
      input.styles.group.root,
      input.styles.group.bare,
      input.appliedOptions.value.alignLeft ? input.styles.group.alignLeft : undefined,
    ]"
  >
    <legend
      v-if="input.layout.value.label || group.hasData.value"
      :class="input.styles.group.label"
    >
      {{ input.layout.value.label
      }}<span v-if="group.hasData.value" role="img" aria-label="Contains data" data-group-indicator
        >●</span
      >
    </legend>
    <div
      v-for="(element, index) in elements"
      :key="input.layout.value.path + '-' + index"
      :class="input.styles.group.item"
    >
      <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
    </div>
  </fieldset>
  <Card
    v-else-if="input.layout.value.visible"
    :title="input.layout.value.label"
    :class="[
      input.styles.group.root,
      input.appliedOptions.value.alignLeft ? input.styles.group.alignLeft : undefined,
    ]"
    v-bind="input.antdvProps('Card')"
  >
    <template #extra
      ><span v-if="group.hasData.value" role="img" aria-label="Contains data" data-group-indicator
        >●</span
      ></template
    >
    <div
      v-for="(element, index) in elements"
      :key="input.layout.value.path + '-' + index"
      :class="input.styles.group.item"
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
import { Card, Collapse, CollapsePanel } from 'ant-design-vue';
import { computed } from 'vue';
import { useGroupState } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useAntdvLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Layout>());
const input = useAntdvLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);
const group = useGroupState(input.layout, input.appliedOptions);
</script>

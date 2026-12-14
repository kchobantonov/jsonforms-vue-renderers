<template>
  <div v-if="control.visible">
    <DispatchRenderer v-if="enclosing" v-bind="enclosing" />
    <CombinatorBranch v-if="branches.length === 1" v-bind="branches[0].props" />
    <Tabs v-else v-model:active-key="selected" v-bind="antdvProps('Tabs')">
      <TabPane v-for="(branch, index) in branches" :key="String(index)" :tab="branch.label">
        <CombinatorBranch v-if="selected === String(index)" v-bind="branch.props" />
      </TabPane>
    </Tabs>
  </div>
</template>

<script setup lang="ts">
import { CombinatorBranch, useAnyOfBranches } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps } from '@jsonforms/vue';
import { TabPane, Tabs } from 'ant-design-vue';
import { useAntdvControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const binding = useAnyOfBranches(props);
const { control, branches, selected, enclosing } = binding;
const { antdvProps } = useAntdvControl(binding);
</script>

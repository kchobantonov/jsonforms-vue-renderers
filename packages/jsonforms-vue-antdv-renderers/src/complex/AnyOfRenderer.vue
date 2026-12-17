<template>
  <div v-if="control.visible">
    <DispatchRenderer v-if="enclosing" v-bind="enclosing" />
    <CombinatorBranch v-if="branches.length === 1" v-bind="branches[0].props" direct />
    <Tabs
      v-else-if="branches.length > 1"
      v-model:active-key="selected"
      :aria-label="control.label"
      :aria-invalid="!!error"
      :aria-describedby="errorId"
      v-bind="antdvProps('Tabs')"
      destroy-inactive-tab-pane
    >
      <TabPane v-for="(branch, index) in branches" :key="String(index)" :tab="branch.label">
        <CombinatorBranch v-bind="branch.props" />
      </TabPane>
    </Tabs>
    <FormItem v-if="error" :id="errorId" validate-status="error" :help="error" />
  </div>
</template>

<script setup lang="ts">
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  CombinatorBranch,
  useAnyOfBranches,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { Form, TabPane, Tabs } from 'ant-design-vue';
import { useAntdvControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const binding = useAnyOfBranches(props);
const { control, branches, selected, enclosing, error, errorId } = binding;
const { antdvProps } = useAntdvControl(binding);
const FormItem = Form.Item;
</script>

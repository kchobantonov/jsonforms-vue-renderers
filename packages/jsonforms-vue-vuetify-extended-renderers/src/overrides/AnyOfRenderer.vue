<template>
  <div v-if="control.visible">
    <DispatchRenderer v-if="enclosing" v-bind="enclosing" />
    <CombinatorBranch v-if="branches.length === 1" v-bind="branches[0].props" direct />
    <VTabs
      v-else-if="branches.length > 1"
      v-model="selected"
      :mandatory="false"
      :aria-label="control.label"
      :aria-invalid="!!error"
      :aria-describedby="errorId"
    >
      <VTab v-for="(branch, index) in branches" :key="index" :value="String(index)">
        {{ branch.label }}
      </VTab>
      <template #window>
        <VTabsWindow v-if="active" :model-value="selected">
          <VTabsWindowItem :key="selected" :value="selected">
            <CombinatorBranch v-bind="active.props" />
          </VTabsWindowItem>
        </VTabsWindow>
      </template>
    </VTabs>
    <VMessages v-if="error" :id="errorId" active class="text-error" :messages="error" />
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
import { VMessages, VTabs, VTab, VTabsWindow, VTabsWindowItem } from 'vuetify/components';

const props = defineProps(rendererProps<ControlElement>());
const { control, branches, selected, enclosing, active, error, errorId } = useAnyOfBranches(props);
</script>

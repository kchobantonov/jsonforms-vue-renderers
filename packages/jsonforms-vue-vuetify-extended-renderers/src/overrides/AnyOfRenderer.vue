<template>
  <div v-if="control.visible">
    <DispatchRenderer v-if="enclosing" v-bind="enclosing" />
    <CombinatorBranch v-if="branches.length === 1" v-bind="branches[0].props" />
    <VTabs v-else-if="active" v-model="selected">
      <VTab v-for="(branch, index) in branches" :key="index" :value="String(index)">
        {{ branch.label }}
      </VTab>
      <template #window>
        <VTabsWindow v-model="selected">
          <VTabsWindowItem :key="selected" :value="selected">
            <CombinatorBranch v-bind="active.props" />
          </VTabsWindowItem>
        </VTabsWindow>
      </template>
    </VTabs>
  </div>
</template>

<script setup lang="ts">
import { CombinatorBranch, useAnyOfBranches } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps } from '@jsonforms/vue';
import { VTabs, VTab, VTabsWindow, VTabsWindowItem } from 'vuetify/components';

const props = defineProps(rendererProps<ControlElement>());
const { control, branches, selected, enclosing, active } = useAnyOfBranches(props);
</script>

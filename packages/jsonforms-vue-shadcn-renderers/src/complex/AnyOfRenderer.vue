<template>
  <div v-if="control.visible">
    <DispatchRenderer v-if="enclosing" v-bind="enclosing" />
    <CombinatorBranch v-if="branches.length === 1" v-bind="branches[0].props" />
    <Tabs
      v-else-if="active"
      class="jsonforms-shadcn-categorization"
      :model-value="selected"
      @update:model-value="selected = String($event)"
    >
      <TabsList class="jsonforms-shadcn-tabs-list">
        <TabsTrigger
          v-for="(branch, index) in branches"
          :key="index"
          :value="String(index)"
          class="jsonforms-shadcn-tab-trigger"
        >
          {{ branch.label }}
        </TabsTrigger>
      </TabsList>
      <TabsContent :key="selected" :value="selected">
        <CombinatorBranch v-bind="active.props" />
      </TabsContent>
    </Tabs>
  </div>
</template>

<script setup lang="ts">
import { CombinatorBranch, useAnyOfBranches } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps } from '@jsonforms/vue';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@jsonforms-vue-shadcn-ui/tabs';

const props = defineProps(rendererProps<ControlElement>());
const { control, branches, selected, enclosing, active } = useAnyOfBranches(props);
</script>

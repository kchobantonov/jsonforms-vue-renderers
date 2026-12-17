<template>
  <div v-if="control.visible">
    <DispatchRenderer v-if="enclosing" v-bind="enclosing" />
    <CombinatorBranch v-if="branches.length === 1" v-bind="branches[0].props" direct />
    <Tabs
      v-else-if="branches.length > 1"
      class="jsonforms-shadcn-categorization"
      :model-value="selected"
      @update:model-value="selected = String($event)"
    >
      <TabsList
        class="jsonforms-shadcn-tabs-list"
        :aria-label="control.label"
        :aria-invalid="!!error"
        :aria-describedby="errorId"
      >
        <TabsTrigger
          v-for="(branch, index) in branches"
          :key="index"
          :value="String(index)"
          class="jsonforms-shadcn-tab-trigger"
        >
          {{ branch.label }}
        </TabsTrigger>
      </TabsList>
      <TabsContent v-if="active" :key="selected" :value="selected">
        <CombinatorBranch v-bind="active.props" />
      </TabsContent>
    </Tabs>
    <FieldError v-if="error" :id="errorId">{{ error }}</FieldError>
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
import { FieldError } from '@jsonforms-vue-shadcn-ui/field';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@jsonforms-vue-shadcn-ui/tabs';

const props = defineProps(rendererProps<ControlElement>());
const { control, branches, selected, enclosing, active, error, errorId } = useAnyOfBranches(props);
</script>

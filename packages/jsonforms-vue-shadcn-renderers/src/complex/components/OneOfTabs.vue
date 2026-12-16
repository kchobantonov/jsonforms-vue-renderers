<template>
  <Tabs
    activation-mode="manual"
    class="jsonforms-shadcn-categorization"
    :model-value="value ?? ''"
    @update:model-value="emit('select', $event)"
  >
    <TabsList class="jsonforms-shadcn-tabs-list" v-bind="aria">
      <TabsTrigger
        v-for="tab in items"
        :key="tab.value"
        :value="tab.value"
        :disabled="disabled"
        class="jsonforms-shadcn-tab-trigger"
      >
        {{ tab.label }}
      </TabsTrigger>
    </TabsList>
    <TabsContent v-for="tab in items" :key="tab.value" :value="tab.value">
      <CombinatorBranch v-if="tab.branch" v-bind="tab.branch" />
    </TabsContent>
  </Tabs>
</template>

<script setup lang="ts">
import { CombinatorBranch } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { useOneOfSelection } from '@chobantonov/jsonforms-vue-renderer-common';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@jsonforms-vue-shadcn-ui/tabs';

defineProps<{
  items: ReturnType<typeof useOneOfSelection>['tabs']['value'];
  value?: string;
  aria: ReturnType<typeof useOneOfSelection>['tabA11y']['value'];
  disabled: boolean;
}>();
const emit = defineEmits<{ select: [value: string | number] }>();
</script>

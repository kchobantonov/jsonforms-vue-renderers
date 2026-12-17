<template>
  <Tooltip>
    <TooltipTrigger as-child>
      <TabsTrigger value="demo" :class="{ 'demo-tab-with-validation': validation.label }">
        {{ showData ? 'Demo and Data' : 'Demo' }}
        <span
          v-if="validation.label"
          class="demo-tab-validation"
          role="status"
          :aria-label="validation.label"
        >
          <template v-if="validation.errorCount">
            <CircleAlertIcon aria-hidden="true" />
            <span class="demo-tab-validation-badge" aria-hidden="true">
              {{ validation.errorCount }}
            </span>
          </template>
          <span v-if="validation.statusText" aria-hidden="true">
            {{ validation.pending ? '…' : validation.statusText }}
          </span>
        </span>
      </TabsTrigger>
    </TooltipTrigger>
    <TooltipContent v-if="validation.label">
      <DemoValidationDetails :validation="validation" />
    </TooltipContent>
  </Tooltip>
</template>

<script setup lang="ts">
import {
  DemoValidationDetails,
  type DemoValidationSummary,
} from '@chobantonov/jsonforms-vue-demo-common';
import { TabsTrigger } from '@jsonforms-vue-shadcn-ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
import { CircleAlertIcon } from '@lucide/vue';

defineProps<{ showData: boolean; validation: DemoValidationSummary }>();
</script>

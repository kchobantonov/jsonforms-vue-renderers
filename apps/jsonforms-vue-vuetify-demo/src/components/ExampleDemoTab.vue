<script setup lang="ts">
import {
  DemoValidationDetails,
  type DemoValidationSummary,
} from '@chobantonov/jsonforms-vue-demo-common';

defineProps<{ showData: boolean; validation: DemoValidationSummary }>();
</script>

<template>
  <v-tooltip :disabled="!validation.label" open-on-focus location="bottom">
    <template #activator="{ props: tooltipProps }">
      <v-tab v-bind="tooltipProps" value="demo">
        {{ showData ? 'Demo and Data' : 'Demo' }}
        <span v-if="validation.label" role="status" :aria-label="validation.label">
          <v-badge
            v-if="validation.errorCount"
            :content="validation.errorCount"
            color="error"
            aria-hidden="true"
          >
            <v-icon icon="$validationSummary" size="small" />
          </v-badge>
          <span v-if="validation.statusText" aria-hidden="true">
            {{ validation.pending ? '…' : validation.statusText }}
          </span>
        </span>
      </v-tab>
    </template>
    <DemoValidationDetails :validation="validation" />
  </v-tooltip>
</template>

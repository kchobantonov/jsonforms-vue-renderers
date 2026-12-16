<template>
  <JsonFormsVuetifyWrapper
    v-if="webComponent"
    :key="hostKey"
    v-bind="elementProps"
    @change="emit('change', $event)"
    @validity-change="emit('validityChange', $event)"
    @handle-action="emit('handleAction', $event)"
  >
    <v-row v-if="showHeader" slot="form-header" justify="end" class="pr-4 mt-1">
      <v-col cols="auto">
        <WebComponentLogo v-tooltip="'Web Component view'" height="24" width="24" />
      </v-col>
    </v-row>
  </JsonFormsVuetifyWrapper>
  <ResolvedJsonForms
    v-else
    :state="state"
    :vuetify-config="vuetifyConfig"
    @change="emit('change', $event)"
    @validity-change="emit('validityChange', $event)"
    @handle-action="emit('handleAction', $event)"
  />
</template>

<script setup lang="ts">
import type { JsonFormsValidityEvent } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ResolvedJsonForms,
  type ActionEvent,
  type JsonFormsProps,
  type VuetifyConfig,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import type { JsonFormsChangeEvent } from '@jsonforms/vue';
import WebComponentLogo from '../assets/WebComponentLogo.vue';
import JsonFormsVuetifyWrapper from './JsonFormsVuetifyWrapper.vue';

defineProps<{
  webComponent: boolean;
  hostKey: symbol;
  state: JsonFormsProps;
  vuetifyConfig: VuetifyConfig;
  elementProps: InstanceType<typeof JsonFormsVuetifyWrapper>['$props'];
  showHeader?: boolean;
}>();
const emit = defineEmits<{
  change: [JsonFormsChangeEvent];
  validityChange: [JsonFormsValidityEvent];
  handleAction: [ActionEvent];
}>();
</script>

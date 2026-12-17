<template>
  <JsonFormsVuetifyWrapper
    v-if="webComponent"
    :key="hostKey"
    v-bind="activeElementProps"
    @change="changeForm"
    @validity-change="changeValidity"
    @handle-action="emit('handleAction', $event)"
  >
    <v-row v-if="showHeader && !peer" slot="form-header" justify="end" class="pr-4 mt-1">
      <v-col cols="auto">
        <WebComponentLogo v-tooltip="'Web Component view'" height="24" width="24" />
      </v-col>
    </v-row>
  </JsonFormsVuetifyWrapper>
  <v-theme-provider v-else :theme="vuetifyConfig.theme" :with-background="formLocal">
    <ResolvedJsonForms
      :state="activeState"
      :vuetify-config="vuetifyConfig"
      @change="changeForm"
      @validity-change="changeValidity"
      @handle-action="emit('handleAction', $event)"
    />
  </v-theme-provider>
</template>

<script setup lang="ts">
import type { DemoFormPeer } from '@chobantonov/jsonforms-vue-demo-common';
import type { JsonFormsValidityEvent } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ResolvedJsonForms,
  type ActionEvent,
  type JsonFormsProps,
  type VuetifyConfig,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import type { JsonFormsChangeEvent } from '@jsonforms/vue';
import { computed } from 'vue';
import WebComponentLogo from '../assets/WebComponentLogo.vue';
import JsonFormsVuetifyWrapper from './JsonFormsVuetifyWrapper.vue';

const props = defineProps<{
  webComponent: boolean;
  hostKey: symbol;
  state: JsonFormsProps;
  vuetifyConfig: VuetifyConfig;
  elementProps: InstanceType<typeof JsonFormsVuetifyWrapper>['$props'];
  formLocal: boolean;
  peer?: DemoFormPeer;
  customStyle?: string;
  showHeader?: boolean;
}>();

const activeState = computed(() =>
  props.peer ? { ...props.state, data: props.peer.data } : props.state,
);
const activeElementProps = computed(() => ({
  ...props.elementProps,
  data: activeState.value.data,
  customStyle: props.customStyle ?? props.elementProps.customStyle,
}));

function changeForm(event: JsonFormsChangeEvent) {
  if (props.peer) props.peer.change(event);
  else emit('change', event);
}

function changeValidity(event: JsonFormsValidityEvent) {
  if (!props.peer) emit('validityChange', event);
}
const emit = defineEmits<{
  change: [JsonFormsChangeEvent];
  validityChange: [JsonFormsValidityEvent];
  handleAction: [ActionEvent];
}>();
</script>

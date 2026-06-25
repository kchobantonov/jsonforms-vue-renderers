<script setup lang="ts">
import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import { JsonForms } from '@jsonforms/vue';
import { reactive, watch } from 'vue';
import { useTheme } from 'vuetify';
import {
  VAlert,
  VCol,
  VContainer,
  VDefaultsProvider,
  VLocaleProvider,
  VProgressLinear,
  VRow,
  VThemeProvider,
} from 'vuetify/components';
import {
  createAjv,
  type FormContext,
  type JsonFormsProps,
  useResolvedJsonForms,
  type VuetifyConfig,
} from '../core';
import { getLightDarkTheme } from '../util';

const props = defineProps<{
  state: JsonFormsProps;
  vuetifyConfig: VuetifyConfig;
}>();

const emits = defineEmits(['change', 'handle-action']);

const themeInstance = useTheme();
const vuetifyConfigToUse = reactive({
  ...props.vuetifyConfig,
  dark: themeInstance.themes.value[props.vuetifyConfig?.theme]?.dark ?? false,
});

// Vuetify-specific: auto-generated VerticalLayouts get container layout options
// so the form lays out nicely without a hand-authored uischema.
const customizeGeneratedUiSchema = (
  uischema: UISchemaElement,
  _schema: JsonSchema | undefined,
) => {
  if (uischema.type === 'VerticalLayout') {
    (uischema as any).options = {
      vuetify: {
        'v-container': {
          fluid: true,
        },
        'v-row': {
          'no-gutters': true,
        },
      },
    };
  }
};

const { properties, resolvedSchema, resolvingSchemaMessage, errorTitle, onChange } =
  useResolvedJsonForms<FormContext>({
    state: () => props.state,
    emit: (event, payload) => emits(event as 'change' | 'handle-action', payload),
    createAjv: (i18n) => createAjv(i18n),
    customizeGeneratedUiSchema,
    extraContext: () => ({ vuetify: vuetifyConfigToUse }),
  });

watch(
  () => props.vuetifyConfig,
  (vuetifyConfig) => {
    Object.assign(vuetifyConfigToUse, vuetifyConfig);
    vuetifyConfigToUse.dark =
      themeInstance.themes.value[vuetifyConfigToUse.theme]?.dark ?? false;
  },
  { deep: true },
);

watch(
  () => vuetifyConfigToUse.dark,
  (dark, oldDark) => {
    if (dark !== oldDark) {
      vuetifyConfigToUse.theme = getLightDarkTheme(
        dark,
        vuetifyConfigToUse.theme,
        (theme) => themeInstance.themes.value[theme] !== undefined,
      );
    }
  },
);
</script>

<template>
  <v-locale-provider
    :rtl="vuetifyConfigToUse.rtl"
    :locale="properties.i18n?.locale"
  >
    <v-theme-provider :theme="vuetifyConfigToUse.theme">
      <v-defaults-provider :defaults="vuetifyConfigToUse.defaults">
        <json-forms
          v-if="resolvedSchema.resolved && resolvedSchema.error === undefined"
          v-bind="properties"
          @change="onChange"
        >
        </json-forms>
        <v-container v-else style="height: 400px">
          <v-row
            v-if="!resolvedSchema.resolved"
            class="fill-height"
            align-content="center"
            justify="center"
          >
            <v-col class="text-subtitle-1 text-center" cols="12">
              {{ resolvingSchemaMessage }}
            </v-col>
            <v-col cols="6">
              <v-progress-linear
                indeterminate
                rounded
                height="6"
              ></v-progress-linear>
            </v-col>
          </v-row>
          <v-row
            v-else-if="resolvedSchema.error !== undefined"
            class="fill-height"
            align-content="center"
            justify="center"
          >
            <v-col class="text-subtitle-1 text-center" cols="12">
              <v-alert
                :title="errorTitle"
                :text="resolvedSchema.error"
                type="error"
              >
              </v-alert>
            </v-col>
          </v-row>
        </v-container>
      </v-defaults-provider>
    </v-theme-provider>
  </v-locale-provider>
</template>

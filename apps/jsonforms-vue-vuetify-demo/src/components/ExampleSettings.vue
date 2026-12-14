<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue';
import type { VBtn } from 'vuetify/components';
import { appstoreLayouts, useAppStore, type AppstoreLayouts } from '../store';
import type { DemoRendererConfig } from '@chobantonov/jsonforms-vue-demo-common';

defineProps<{ config: DemoRendererConfig }>();
const appStore = useAppStore();
const overrides = appStore.jsonforms.configOverrides;
const emit = defineEmits<{ restoreFocus: [] }>();
const closeButton = useTemplateRef<VBtn>('closeButton');

watch(
  () => appStore.settings,
  (open) => {
    if (open) closeButton.value?.$el.focus();
    else emit('restoreFocus');
  },
  { flush: 'post' },
);

const rendererOptions = [
  {
    key: 'hideRequiredAsterisk',
    label: 'Hide required asterisk',
    hint: 'Remove asterisks from required field labels.',
  },
  {
    key: 'showUnfocusedDescription',
    label: 'Show unfocused description',
    hint: 'Keep field descriptions visible when the field loses focus.',
  },
  {
    key: 'restrict',
    label: 'Restrict',
    hint: 'Enforce schema limits such as maximum text length and array size.',
  },
  {
    key: 'collapseNewItems',
    label: 'Collapse new array items',
    hint: 'Show newly added array items collapsed.',
  },
  {
    key: 'hideArraySummaryValidation',
    label: 'Hide array summary validation',
    hint: 'Hide the summary of validation errors on arrays.',
  },
  {
    key: 'initCollapsed',
    label: 'Collapse arrays initially',
    hint: 'Show arrays collapsed when they first render.',
  },
  {
    key: 'hideAvatar',
    label: 'Hide array item avatar',
    hint: 'Hide the index badges on array items.',
  },
  {
    key: 'enableFilterErrorsBeforeTouch',
    label: 'Enable filter errors before touch',
    hint: 'Filter selected validation errors until the control is touched.',
  },
  {
    key: 'allowAdditionalPropertiesIfMissing',
    label: 'Allow additional properties by default',
    hint: 'Allow adding properties when the schema omits additionalProperties.',
  },
] as const satisfies ReadonlyArray<{
  key: Exclude<keyof DemoRendererConfig, 'filterErrorKeywordsBeforeTouch'>;
  label: string;
  hint: string;
}>;

const validationModes = [
  { text: 'Validate And Show', value: 'ValidateAndShow' },
  { text: 'Validate And Hide', value: 'ValidateAndHide' },
  { text: 'No Validation', value: 'NoValidation' },
];

const locales = [
  { text: 'English (en)', value: 'en' },
  { text: 'German (de)', value: 'de' },
  { text: 'Bulgarian (bg)', value: 'bg' },
  { text: 'Browser Language', value: navigator.language },
];

const blueprints = [
  { text: 'Material Design 1', value: 'md1' },
  { text: 'Material Design 2', value: 'md2' },
  { text: 'Material Design 3', value: 'md3' },
];

const variants = [
  {
    text: 'Regular',
    value: '',
  },
  {
    text: 'Solo',
    value: 'solo',
  },
  {
    text: 'Filled',
    value: 'filled',
  },
  {
    text: 'Outlined',
    value: 'outlined',
  },
  {
    text: 'Plain',
    value: 'plain',
  },
  {
    text: 'Underlined',
    value: 'underlined',
  },
];

const iconsets = [
  { text: 'Material Design', value: 'mdi' },
  { text: 'Font Awesome', value: 'fa' },
];

const layoutMapping: Record<AppstoreLayouts, string> = {
  '': 'Default',
  'demo-and-data': 'Demo and Data',
};

const layouts = appstoreLayouts.map((value: AppstoreLayouts) => ({
  text: layoutMapping[value] ?? value,
  value: value,
}));

const darkModeValue = computed({
  get: () => (appStore.dark === undefined ? 'system' : appStore.dark ? 'dark' : 'light'),
  set: (value) => {
    appStore.dark = value === 'system' ? undefined : value === 'dark';
  },
});
</script>

<template>
  <v-navigation-drawer
    v-model="appStore.settings"
    id="example-settings"
    tag="aside"
    role="dialog"
    aria-modal="true"
    aria-label="Settings"
    :aria-hidden="!appStore.settings"
    aria-describedby="example-settings-description"
    location="end"
    temporary
    retain-focus
    width="300"
    @keydown.esc="appStore.settings = false"
  >
    <v-toolbar flat>
      <v-toolbar-title tag="h2">Settings</v-toolbar-title>
      <v-spacer />
      <v-toolbar-items>
        <v-btn
          ref="closeButton"
          v-tooltip="'Close settings'"
          icon
          variant="text"
          aria-label="Close settings"
          @click="appStore.settings = false"
        >
          <v-icon>$close</v-icon>
        </v-btn>
      </v-toolbar-items>
    </v-toolbar>

    <v-divider />
    <p id="example-settings-description" class="ma-4">
      Change the demo layout and how the form is rendered.
    </p>

    <v-container>
      <v-row><v-col>Mode</v-col></v-row>
      <v-row>
        <v-col>
          <v-btn-toggle
            v-model="darkModeValue"
            borderless
            group
            color="primary"
            style="display: grid; grid-template-columns: 1fr 1fr 1fr"
          >
            <v-btn :value="'light'" aria-label="Light">
              <span class="hidden-sm-and-down">Light</span>

              <v-icon right> $light </v-icon>
            </v-btn>

            <v-btn :value="'dark'" aria-label="Dark">
              <span class="hidden-sm-and-down">Dark</span>

              <v-icon right> $dark </v-icon>
            </v-btn>

            <v-btn :value="'system'" aria-label="System">
              <span class="hidden-sm-and-down">System</span>

              <v-icon right> $lightdark </v-icon>
            </v-btn>
          </v-btn-toggle>
        </v-col>
      </v-row>
    </v-container>

    <v-divider />

    <v-container>
      <v-row><v-col>Direction</v-col></v-row>
      <v-row>
        <v-col>
          <v-btn-toggle
            v-model="appStore.rtl"
            borderless
            mandatory
            group
            color="primary"
            style="display: grid; grid-template-columns: 1fr 1fr"
          >
            <v-btn :value="false" aria-label="LTR">
              <span class="hidden-sm-and-down">LTR</span>

              <v-icon right> $ltr</v-icon>
            </v-btn>

            <v-btn :value="true" aria-label="RTL">
              <span class="hidden-sm-and-down">RTL</span>

              <v-icon right> $rtl </v-icon>
            </v-btn>
          </v-btn-toggle>
        </v-col>
      </v-row>
    </v-container>

    <v-divider />

    <v-container>
      <v-row><v-col>Validation</v-col></v-row>
      <v-row>
        <v-col>
          <v-select
            attach
            outlined
            persistent-hint
            dense
            v-model="appStore.jsonforms.validationMode"
            aria-label="Validation"
            :items="validationModes"
            item-title="text"
            item-value="value"
          ></v-select>
        </v-col>
      </v-row>
    </v-container>

    <v-divider />

    <v-container>
      <v-row><v-col>Locale</v-col></v-row>
      <v-row>
        <v-col>
          <v-select
            outlined
            persistent-hint
            dense
            v-model="appStore.jsonforms.locale"
            aria-label="Locale"
            :items="locales"
            item-title="text"
            item-value="value"
          ></v-select>
        </v-col>
      </v-row>
    </v-container>

    <v-divider />

    <v-container>
      <v-row><v-col>Demo Layout</v-col></v-row>
      <v-row>
        <v-col>
          <v-select
            outlined
            persistent-hint
            dense
            v-model="appStore.layout"
            aria-label="Demo layout"
            :items="layouts"
            item-title="text"
            item-value="value"
          ></v-select>
        </v-col>
      </v-row>
    </v-container>

    <v-divider />

    <v-container>
      <v-row><v-col>Blueprints (need browser reload)</v-col></v-row>
      <v-row>
        <v-col>
          <v-select
            outlined
            persistent-hint
            dense
            v-model="appStore.blueprint"
            :items="blueprints"
            item-title="text"
            item-value="value"
          ></v-select>
        </v-col>
      </v-row>
    </v-container>

    <v-divider />

    <v-container>
      <v-row>
        <v-col>
          <v-select
            outlined
            persistent-hint
            dense
            v-model="appStore.variant"
            label="Field variant"
            :items="variants"
            item-title="text"
            item-value="value"
          ></v-select>
        </v-col>
      </v-row>
    </v-container>

    <v-divider />

    <v-container>
      <v-row><v-col>Icon Set (need browser reload)</v-col></v-row>
      <v-row>
        <v-col>
          <v-select
            outlined
            persistent-hint
            dense
            v-model="appStore.iconset"
            :items="iconsets"
            item-title="text"
            item-value="value"
          ></v-select>
        </v-col>
      </v-row>
    </v-container>

    <v-divider />

    <v-container>
      <h3 class="text-subtitle-1">Options</h3>
      <v-switch v-model="appStore.jsonforms.readonly" label="Read-only" hide-details />
      <v-switch
        v-for="option in rendererOptions"
        :key="option.key"
        :model-value="config[option.key]"
        :label="option.label"
        :hint="option.hint"
        persistent-hint
        @update:model-value="overrides[option.key] = $event === true"
      />
      <v-combobox
        :model-value="config.filterErrorKeywordsBeforeTouch"
        label="Filter error keywords before touch"
        placeholder="e.g., required, minLength, pattern"
        hint="Hide validation errors for these keywords until the control is touched."
        persistent-hint
        chips
        closable-chips
        multiple
        clearable
        :disabled="!config.enableFilterErrorsBeforeTouch"
        @update:model-value="overrides.filterErrorKeywordsBeforeTouch = $event ?? []"
      />
    </v-container>

    <v-divider />
  </v-navigation-drawer>
</template>

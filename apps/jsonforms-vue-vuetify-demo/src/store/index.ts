import type { ExampleDescription } from '@/core/types';
import { getExamples } from '@/examples';
import { themes } from '@/plugins/themes';
import {
  createDemoExamples,
  isDemoLocale,
  useDemoPreference,
  useDemoActiveTab,
  useDemoDrawer,
  useHistoryHash,
  useHistoryHashQuery,
  type DemoExample,
} from '@chobantonov/jsonforms-vue-demo-common';
import type { ValidationMode } from '@jsonforms/core';
import { markRaw, reactive } from 'vue';
import type { RendererConfig } from './rendererConfig';

export const appstoreLayouts = ['', 'demo-and-data'] as const;
export type AppstoreLayouts = (typeof appstoreLayouts)[number];

// Earlier Vuetify demos wrote string preferences directly to localStorage.
const legacyText = { legacyText: true };
const locale = useDemoPreference<string>('vuetify-example-locale', 'en', isDemoLocale, legacyText);
const toExampleDescription = (example: DemoExample): ExampleDescription => ({
  name: example.name,
  label: example.label,
  input: {
    schema: example.schema,
    uischema: example.uischema,
    uischemas: example.uischemas,
    actions: example.actions,
    data: example.data,
    i18n: example.i18n?.translations,
    config: example.config,
    onHandleAction: example.onHandleAction as ExampleDescription['input']['onHandleAction'],
  },
});
const sharedExamples = createDemoExamples(
  'vuetify',
  () => locale.value,
  (next) => {
    locale.value = next;
  },
).map(toExampleDescription);
const vuetifyExamples = getExamples();
const examples = Array.from(
  new Map(
    [...sharedExamples, ...vuetifyExamples].map((example) => [example.name, example]),
  ).values(),
).sort((a, b) => a.label.localeCompare(b.label));

const appstore = reactive({
  examples: markRaw(examples),
  exampleName: useHistoryHash(''),
  rtl: false,
  layout: useDemoPreference<AppstoreLayouts>(
    'vuetify-example-layout',
    '',
    (value) => appstoreLayouts.some((layout) => layout === value),
    legacyText,
  ),
  formOnly: useHistoryHashQuery('form-only', false as boolean),
  activeTab: useDemoActiveTab(),
  useWebComponentView: useHistoryHashQuery('use-webcomponent', false as boolean),
  dark: useDemoPreference<boolean | undefined>(
    'vuetify-example-dark',
    undefined,
    (value) => typeof value === 'boolean',
  ),
  theme: useDemoPreference<string>(
    'vuetify-example-theme',
    'light',
    (value) =>
      typeof value === 'string' &&
      (['light', 'dark', 'system'].includes(value) || Object.keys(themes).includes(value)),
    legacyText,
  ),
  drawer: useDemoDrawer(),
  settings: false,
  variant: useDemoPreference<string>(
    'vuetify-example-variant',
    '',
    (value) =>
      ['', 'solo', 'filled', 'outlined', 'plain', 'underlined'].some(
        (variant) => value === variant,
      ),
    legacyText,
  ),
  iconset: useDemoPreference<string>(
    'vuetify-example-iconset',
    'mdi',
    (value) => value === 'mdi' || value === 'fa',
    legacyText,
  ),
  blueprint: useDemoPreference<string>(
    'vuetify-example-blueprint',
    'md1',
    (value) => value === 'md1' || value === 'md2' || value === 'md3',
    legacyText,
  ),
  jsonforms: {
    readonly: useHistoryHashQuery('read-only', false as boolean),
    validationMode: 'ValidateAndShow' as ValidationMode,
    configOverrides: {} as Partial<RendererConfig>,
    locale,
  },
});

export const useAppStore = () => {
  return appstore;
};

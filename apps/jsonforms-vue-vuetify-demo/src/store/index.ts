import type { ExampleDescription } from '@/core/types';
import { getExamples } from '@/examples';
import {
  createDemoExamples,
  useHistoryHash,
  useHistoryHashQuery,
  type DemoExample,
} from '@chobantonov/jsonforms-vue-demo-common';
import type { ValidationMode } from '@jsonforms/core';
import { useLocalStorage } from '@vueuse/core';
import { markRaw, reactive } from 'vue';

export const appstoreLayouts = ['', 'demo-and-data'] as const;
export type AppstoreLayouts = (typeof appstoreLayouts)[number];

const locale = useLocalStorage('vuetify-example-locale', 'en');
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
  layout: useLocalStorage('vuetify-example-layout', ''),
  formOnly: useHistoryHashQuery('form-only', false as boolean),
  activeTab: useHistoryHashQuery('active-tab', 0 as number),
  useWebComponentView: useHistoryHashQuery('use-webcomponent', false as boolean),
  dark: useLocalStorage<boolean | undefined>(
    'vuetify-example-dark',
    undefined as undefined | boolean,
    {
      serializer: {
        read: (v: string) => {
          if (v === 'true') return true;
          if (v === 'false') return false;
          return undefined;
        },
        write: (v: boolean | undefined) => (v === undefined ? '' : String(v)),
      },
    },
  ),
  theme: useLocalStorage('vuetify-example-theme', 'light'),
  drawer: useHistoryHashQuery('drawer', true as boolean),
  settings: false,
  variant: useLocalStorage('vuetify-example-variant', ''),
  iconset: useLocalStorage('vuetify-example-iconset', 'mdi'),
  blueprint: useLocalStorage('vuetify-example-blueprint', 'md1'),
  jsonforms: {
    readonly: useHistoryHashQuery('read-only', false as boolean),
    validationMode: 'ValidateAndShow' as ValidationMode,
    config: {
      restrict: true,
      trim: false,
      showUnfocusedDescription: false,
      hideRequiredAsterisk: true,
      collapseNewItems: false,
      breakHorizontal: false,
      initCollapsed: false,
      hideAvatar: false,
      hideArraySummaryValidation: false,
      enableFilterErrorsBeforeTouch: false,
      filterErrorKeywordsBeforeTouch: ['required'],
      allowAdditionalPropertiesIfMissing: false,
    },
    locale,
  },
});

export const useAppStore = () => {
  return appstore;
};

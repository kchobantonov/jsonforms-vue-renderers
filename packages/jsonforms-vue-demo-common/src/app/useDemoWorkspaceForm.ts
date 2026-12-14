import { withConditionalFields } from '@chobantonov/jsonforms-vue-extended-renderers';
import type {
  JsonFormsCellRendererRegistryEntry,
  JsonFormsRendererRegistryEntry,
  ValidationMode,
} from '@jsonforms/core';
import { computed, markRaw, reactive, watch, type Component, type Ref } from 'vue';
import type { DemoActionEvent } from '../examples/actions';
import type { DemoExample } from '../examples/definitions';
import { createTranslator } from '../i18n';
import { provideDemoFormContext } from './demoFormContext';
import { createDemoFormHost, type DemoMode } from './demoFormHost';
import { useDemoEditorModels } from './useDemoEditorModels';

interface DemoWorkspaceOptions {
  example: Readonly<Ref<DemoExample | undefined>>;
  locale: Ref<string>;
  mode: Ref<DemoMode>;
  readonly: Ref<boolean>;
  validationMode: Ref<ValidationMode>;
  dark: Readonly<Ref<boolean>>;
  rtl: Readonly<Ref<boolean>>;
  renderers: JsonFormsRendererRegistryEntry[];
  cells: JsonFormsCellRendererRegistryEntry[];
  webComponent: {
    tag: string;
    enabled: Readonly<Ref<boolean>>;
    header: Component;
    customStyle: string;
  };
}

export function useDemoWorkspaceForm(options: DemoWorkspaceOptions) {
  const { example, locale, mode, readonly, validationMode } = options;
  const { state, errors, setData, onChange, ...editors } = useDemoEditorModels();
  const settings = reactive({
    hideRequiredAsterisk: true,
    showUnfocusedDescription: false,
    collapseNewItems: undefined as boolean | undefined,
    hideArraySummaryValidation: undefined as boolean | undefined,
    initCollapsed: undefined as boolean | undefined,
    hideAvatar: undefined as boolean | undefined,
    restrict: true,
    trim: false,
    breakHorizontal: false,
    enableFilterErrorsBeforeTouch: false,
    filterErrorKeywordsBeforeTouch: 'required',
    allowAdditionalPropertiesIfMissing: false,
    hideCheckboxLabel: false,
  });
  const renderers = markRaw(withConditionalFields(options.renderers));
  const cells = markRaw(options.cells);
  const config = computed(() => ({
    ...state.config,
    ...Object.fromEntries(Object.entries(settings).filter(([, value]) => value !== undefined)),
    filterErrorKeywordsBeforeTouch: settings.filterErrorKeywordsBeforeTouch
      .split(',')
      .map((keyword) => keyword.trim())
      .filter(Boolean),
  }));
  const arraySettings = computed(() => {
    const { collapseNewItems, hideArraySummaryValidation, initCollapsed, hideAvatar } =
      config.value;
    return {
      collapseNewItems: collapseNewItems === true,
      hideArraySummaryValidation: hideArraySummaryValidation === true,
      initCollapsed: initCollapsed === true,
      hideAvatar: hideAvatar === true,
    };
  });
  const i18n = computed(() => {
    const translations = state.i18n?.translations ?? {};
    return {
      locale: locale.value,
      translate: createTranslator(locale.value, translations),
      translations,
    };
  });
  const form = computed(() => ({
    data: state.data,
    schema: state.schema,
    uischema: state.uischema,
    uischemas: state.uischemas,
    additionalErrors: state.additionalErrors ?? [],
    config: config.value,
    readonly: readonly.value,
    validationMode: validationMode.value,
    renderers,
    cells,
    i18n: i18n.value,
  }));
  const onElementAction = provideDemoFormContext({
    form,
    errors,
    locale,
    readonly,
    validationMode,
    mode,
    setData,
    onAction: (event) => example.value?.onHandleAction?.(event as DemoActionEvent),
  });
  const JsonFormsHost = createDemoFormHost({
    form,
    validatorI18n: () => state.i18n,
    webComponent: options.webComponent,
    dark: options.dark,
    mode,
    rtl: options.rtl,
    onChange,
    onElementAction,
  });
  watch(locale, () => {
    if (example.value) state.i18n = example.value.i18n;
  });

  return { ...editors, errors, settings, arraySettings, JsonFormsHost };
}

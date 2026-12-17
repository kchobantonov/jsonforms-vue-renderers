import type {
  JsonFormsCellRendererRegistryEntry,
  JsonFormsRendererRegistryEntry,
  ValidationMode,
} from '@jsonforms/core';
import { computed, markRaw, reactive, type Component, type Ref, type VNode } from 'vue';
import type { DemoActionEvent } from '../examples/actions';
import type { DemoExample } from '../examples/definitions';
import { createTranslator } from '../i18n';
import { provideDemoFormContext } from './demoFormContext';
import { createDemoFormHost, type DemoMode } from './demoFormHost';
import {
  resolveRendererConfig,
  type DemoRendererConfig,
  type DemoRendererToggle,
} from './rendererConfig';
import { useDemoEditorModels } from './useDemoEditorModels';
import { useDemoFormOverrides } from './useDemoFormOverrides';
import { useDemoSubmitFeedback } from './useDemoSubmitFeedback';
import { useDemoServerErrors } from './useDemoServerErrors';
import { useDemoValidation } from './validation';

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
  directForm: Component;
  wrapForm?: (form: VNode, dark: boolean, locale: string) => VNode;
  webComponent: {
    tag: string;
    enabled: Readonly<Ref<boolean>>;
    header: Component;
    customStyle: string;
  };
}

export function useDemoWorkspaceForm(options: DemoWorkspaceOptions) {
  const { example, locale, mode, readonly, validationMode } = options;
  const appearance = useDemoFormOverrides(() => example.value?.name, locale, options.dark);
  const formLocale = computed({
    get: () => appearance.locale.value,
    set(value: string) {
      if (appearance.isFormLocal.value) appearance.localLocale.value = value;
      else locale.value = value;
    },
  });
  const formMode = computed<DemoMode>({
    get() {
      const dark = appearance.localDark.value;
      if (dark === undefined) return mode.value;
      return dark ? 'dark' : 'light';
    },
    set(value) {
      if (appearance.isFormLocal.value) appearance.localDark.value = value === 'dark';
      else mode.value = value;
    },
  });
  const { submitFeedback, showSubmitFeedback, closeSubmitFeedback } = useDemoSubmitFeedback(
    () => example.value?.name,
  );
  const { state, setData, onChange, ...editors } = useDemoEditorModels();
  const overrides = reactive<Partial<DemoRendererConfig>>({});
  const renderers = markRaw(options.renderers);
  const cells = markRaw(options.cells);
  const settings = computed(() => resolveRendererConfig(state.config, overrides));
  const filterKeywords = computed({
    get: () => {
      const keywords = settings.value.filterErrorKeywordsBeforeTouch;
      return Array.isArray(keywords) ? keywords.join(', ') : '';
    },
    set: (value: string) => {
      overrides.filterErrorKeywordsBeforeTouch = value
        .split(',')
        .map((word) => word.trim())
        .filter(Boolean);
    },
  });

  function updateSetting(key: DemoRendererToggle, value: boolean) {
    overrides[key] = value;
  }

  const i18n = computed(() => {
    const translations = state.i18n?.translations ?? {};
    return {
      locale: formLocale.value,
      translate: createTranslator(formLocale.value, translations),
      translations,
    };
  });
  const { serverErrors, handleServerAction } = useDemoServerErrors({
    example: () => example.value?.name,
    data: () => state.data,
    translate: () => i18n.value.translate,
  });
  const additionalErrors = computed(() => [
    ...(state.additionalErrors ?? []),
    ...serverErrors.value,
  ]);
  const form = computed(() => ({
    data: state.data,
    schema: state.schema,
    uischema: state.uischema,
    uischemas: state.uischemas,
    additionalErrors: additionalErrors.value,
    config: settings.value,
    readonly: readonly.value,
    validationMode: validationMode.value,
    renderers,
    cells,
    i18n: i18n.value,
  }));
  const onElementAction = provideDemoFormContext({
    form,
    locale: formLocale,
    readonly,
    validationMode,
    mode: formMode,
    dark: appearance.dark,
    setData,
    onAction: (event) => {
      if (handleServerAction(event)) return;
      const action = event as DemoActionEvent;
      action.showSubmitFeedback = showSubmitFeedback;
      return example.value?.onHandleAction?.(action);
    },
  });
  const { validation, onValidityChange } = useDemoValidation();
  const JsonFormsHost = createDemoFormHost({
    form,
    directForm: options.directForm,
    wrapForm: (content) =>
      appearance.isFormLocal.value
        ? (options.wrapForm?.(content, appearance.dark.value, formLocale.value) ?? content)
        : content,
    webComponent: options.webComponent,
    dark: appearance.dark,
    mode: formMode,
    rtl: options.rtl,
    onChange,
    onValidityChange,
    onElementAction,
  });
  return {
    ...editors,
    appliedSchema: computed(() => state.schema),
    validation,
    settings,
    filterKeywords,
    updateSetting,
    JsonFormsHost,
    submitFeedback,
    closeSubmitFeedback,
  };
}

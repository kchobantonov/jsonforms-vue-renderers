/**
 * Framework-agnostic core of a JSON Forms web component "shell".
 *
 * It turns the raw (string-or-object) attributes a custom element receives into
 * a reactive {@link JsonFormsProps} `state`, a {@link FormContext} (carrying the
 * reactive `uidata`), and a live `i18n` object — keeping every prop in sync via
 * watchers. The result is handed to a (per-renderer-set) `ResolvedJsonForms`
 * which is backed by {@link useResolvedJsonForms}.
 *
 * Renderer-set-specific concerns (theme/dark handling, the renderer list, RTL,
 * the actual template) stay in the calling component; this composable only owns
 * the data plumbing that is identical everywhere.
 */

import {
  defaultMiddleware,
  type JsonFormsCellRendererRegistryEntry,
  type JsonFormsRendererRegistryEntry,
  type JsonFormsUISchemaRegistryEntry,
  type Translator,
  type ValidationMode,
} from '@jsonforms/core';
import {
  provide,
  computed,
  markRaw,
  nextTick,
  reactive,
  ref,
  toRaw,
  type Ref,
  type SetupContext,
  watch,
} from 'vue';
import {
  FormContextKey,
  HandleActionEmitterKey,
  type FormContext,
  type JsonFormsProps,
} from '../core';
import { createTranslator } from '../i18n';
import {
  mergeAppliedOptions,
  LabelInterpolationContextKey,
  UIDiagnosticKey,
  type UIDiagnostic,
} from '@chobantonov/jsonforms-vue-renderer-common';

import { parseAndTransformUISchemaRegistryEntries } from '../util';
import { normalizeJson, parseBoolean } from './parse';

/**
 * The generic web-component attribute surface shared by every renderer set.
 * Values may be objects (framework binding) or strings (HTML attributes).
 */
export interface WebComponentFormProps {
  data?: unknown;
  schema?: unknown;
  uischema?: unknown;
  schemaUrl?: string;
  ajv?: JsonFormsProps['ajv'];
  config?: unknown;
  uischemas?: unknown;
  translations?: unknown;
  additionalErrors?: unknown;
  uidata?: unknown;
  interpolationContext?: unknown;
  readonly?: boolean | string;
  validationMode?: ValidationMode;
}

export interface WebComponentHostProps extends WebComponentFormProps {
  locale?: string;
  /** Deprecated alias for the shared `mode` contract. */
  dark?: boolean | string;
  mode?: boolean | string;
  rtl?: boolean | string;
  customStyle?: string;
}

export const webComponentHostDefaults = {
  validationMode: 'ValidateAndShow',
  locale: 'en',
  dark: undefined,
  mode: 'system',
  rtl: 'false',
  readonly: false,
  customStyle: '',
} as const satisfies Partial<WebComponentHostProps>;

function readArray<T>(value: unknown): T[] {
  const parsed: unknown = normalizeJson(value);
  return Array.isArray(parsed) ? parsed : [];
}

export interface UseWebComponentFormOptions {
  /** The reactive props object of the host custom element. */
  props: WebComponentFormProps & Pick<WebComponentHostProps, 'locale'>;
  /** Renderer registry for this renderer set. */
  renderers: JsonFormsRendererRegistryEntry[];
  /** Optional cell renderer registry. */
  cells?: JsonFormsCellRendererRegistryEntry[];
  /** Override the host locale when a renderer set has its own locale options. */
  locale?: Ref<string>;
  onUIDiagnostic?: (diagnostic: UIDiagnostic) => void;
  emit?: (event: 'handle-action' | 'ui-diagnostic', payload: unknown) => void;
}

export interface UseWebComponentFormReturn {
  /** Reactive JsonForms props to feed into ResolvedJsonForms. */
  state: JsonFormsProps;
  /** Form context carrying the reactive `uidata`. */
  context: Ref<FormContext>;
  /** Live i18n object kept in sync with locale + translations. */
  i18n: Ref<{ locale: string; translate: Translator }>;
}

export const useWebComponentForm = (
  options: UseWebComponentFormOptions,
): UseWebComponentFormReturn => {
  const { props, renderers, cells, emit, locale = computed(() => props.locale ?? 'en') } = options;
  const report =
    options.onUIDiagnostic ??
    (emit && ((diagnostic: UIDiagnostic) => emit('ui-diagnostic', diagnostic)));
  if (report) provide(UIDiagnosticKey, report);
  provide(
    LabelInterpolationContextKey,
    computed(() => normalizeJson(props.interpolationContext)),
  );

  const dataNormalized = computed(() => normalizeJson(props.data));
  const schemaNormalized = computed(() => normalizeJson(props.schema));
  const ajv = computed(() => (props.ajv ? markRaw(toRaw(props.ajv)) : undefined));
  const uiSchemaNormalized = computed(() => normalizeJson(props.uischema));
  const configNormalized = computed(() =>
    mergeAppliedOptions(normalizeJson(props.config) as Record<string, any> | undefined),
  );
  const translationsNormalized = computed(() => normalizeJson(props.translations));
  const additionalErrorsNormalized = computed(() =>
    readArray<NonNullable<JsonFormsProps['additionalErrors']>[number]>(props.additionalErrors),
  );
  const uidataNormalized = computed(
    () => (normalizeJson(props.uidata) as Record<string, any>) || {},
  );
  const uischemasNormalized = computed<JsonFormsUISchemaRegistryEntry[]>(() =>
    parseAndTransformUISchemaRegistryEntries(
      readArray<JsonFormsUISchemaRegistryEntry>(props.uischemas),
    ),
  );

  const i18n = ref<{ locale: string; translate: Translator }>({
    locale: locale.value,
    translate: createTranslator(locale.value, translationsNormalized.value),
  });

  const refreshTranslator = () => {
    i18n.value = {
      locale: locale.value,
      translate: createTranslator(locale.value, translationsNormalized.value),
    };
    state.i18n = i18n.value;
  };

  const context: Ref<FormContext> = ref({
    uidata: reactive(uidataNormalized.value),
  });
  if (emit) {
    provide(HandleActionEmitterKey, emit as SetupContext['emit']);
    provide(FormContextKey, context);
  }

  const state = reactive({
    data: dataNormalized.value,
    schema: schemaNormalized.value,
    schemaUrl: props.schemaUrl,
    ajv: ajv.value,
    uischema: uiSchemaNormalized.value,
    renderers,
    cells,
    config: configNormalized.value,
    readonly: parseBoolean(props.readonly, false),
    uischemas: uischemasNormalized.value,
    validationMode: props.validationMode,
    i18n: i18n.value,
    additionalErrors: additionalErrorsNormalized.value,
    middleware: defaultMiddleware,
  });

  // ===== Watchers: keep `state` in sync with the (parsed) props =====
  watch(dataNormalized, async (value, _, onCleanup) => {
    let current = true;
    onCleanup(() => (current = false));
    // Let input widgets finish their native event updates before a replacement can unmount them.
    await nextTick();
    if (current) state.data = value;
  });
  watch(ajv, (value) => (state.ajv = value));
  watch(schemaNormalized, (v) => (state.schema = v), { deep: true });
  watch(uiSchemaNormalized, (v) => (state.uischema = v), { deep: true });
  watch(
    () => props.schemaUrl,
    (v) => (state.schemaUrl = v),
  );
  watch(configNormalized, (v) => (state.config = v), { deep: true });
  watch(uischemasNormalized, (v) => (state.uischemas = v), { deep: true });
  watch(
    () => props.readonly,
    (v) => (state.readonly = parseBoolean(v, false)),
  );
  watch(
    () => props.validationMode,
    (v) => (state.validationMode = v as ValidationMode),
  );
  watch(translationsNormalized, () => refreshTranslator(), { deep: true });
  watch(locale, () => refreshTranslator());
  watch(additionalErrorsNormalized, (v) => (state.additionalErrors = v), {
    deep: true,
  });
  watch(uidataNormalized, (v) => (context.value.uidata = reactive(v)), {
    deep: true,
  });

  return { state: state as JsonFormsProps, context, i18n };
};

/**
 * Framework-agnostic core of a "resolved" JsonForms host.
 *
 * This composable owns the logic shared across renderer sets:
 *  - Schema resource lookup and `schemaUrl` handling
 *  - generating a schema from data and a uischema from the schema
 *  - Ajv lifecycle
 *  - middleware wrapping so the live JsonFormsCore can be observed
 *  - building/merging the {@link FormContext} and wiring `fireActionEvent`
 *
 * Renderer-set-specific concerns (theming, layout chrome, the loading/error
 * UI, container layout options on generated uischemas) are supplied through the
 * {@link UseResolvedJsonFormsOptions} hooks, and the calling component renders
 * its own template by binding the returned `properties` to `<json-forms>`.
 */

import {
  defaultMiddleware,
  type JsonFormsI18nState,
  type JsonFormsSubStates,
  type JsonSchema,
  type Middleware,
  type UISchemaElement,
} from '@jsonforms/core';
import type { JsonFormsChangeEvent } from '@jsonforms/vue';
import type Ajv from 'ajv';
import type { ErrorObject } from 'ajv';
import {
  computed,
  type ComputedRef,
  getCurrentInstance,
  inject,
  markRaw,
  onMounted,
  provide,
  reactive,
  toRaw,
  ref,
  type Ref,
  shallowRef,
  type SetupContext,
  toRefs,
  watch,
} from 'vue';
import {
  type ActionEvent,
  type FormContext,
  FormContextKey,
  HandleActionEmitterKey,
  type JsonFormsProps,
  type ResolvedSchema,
  schemaDialect,
  type SchemaDialect,
} from '../core';
import { provideAdditionalErrors } from '../util';
import { withConditionalFields } from '../util/conditionalRenderers';
import {
  generateRootUISchema,
  useInferredJsonSchema,
  observePendingEdits,
  UIDiagnosticKey,
  type UIDiagnostic,
} from '@chobantonov/jsonforms-vue-renderer-common';

import { withValidatorPolicy } from '../core/validatorPolicy';
import { createAjv as createDefaultAjv } from '../core/validate';
import { schemaResourceView } from '../util/schemaResources';
import { schemaPresentationRenderers } from '../util/schemaPresentation';

export interface JsonFormsValidityEvent {
  readonly current: boolean;
  readonly errors: readonly ErrorObject[];
  readonly additionalErrors: readonly ErrorObject[];
  readonly pending: boolean;
  readonly valid: boolean;
}

export const resolvedFormEmits = {
  change: null,
  'handle-action': null,
  'validity-change': (_event: JsonFormsValidityEvent) => true,
};

interface ResolvedFormEmit {
  (event: 'change', payload: JsonFormsChangeEvent): void;
  (event: 'handle-action', payload: ActionEvent): void;
  (event: 'validity-change', payload: JsonFormsValidityEvent): void;
}

export interface UseResolvedJsonFormsOptions {
  /** Reactive accessor for the incoming JsonForms props/state. */
  state: () => JsonFormsProps;
  /**
   * Emit handler from the host component. Used to forward the `handle-action`
   * event when no {@link HandleActionEmitterKey} emitter has been injected.
   */
  emit: (...message: ['change', JsonFormsChangeEvent] | ['handle-action', ActionEvent]) => void;
  onValidityChange?: (event: JsonFormsValidityEvent) => void;
  /** Create an Ajv instance enhanced for the renderer set. */
  createAjv: (i18n: Ref<JsonFormsI18nState | undefined>, dialect: SchemaDialect) => Ajv;
  /**
   * Hook to customize a uischema that was auto-generated from the schema, e.g.
   * to inject renderer-set-specific layout options. Mutate `uischema` in place.
   */
  customizeGeneratedUiSchema?: (uischema: UISchemaElement, schema: JsonSchema | undefined) => void;
  /**
   * Extra fields merged into the provided {@link FormContext} (e.g. a theme
   * config object). Evaluated once while building the default context.
   */
  extraContext?: () => Record<string, unknown>;
}

export interface UseResolvedJsonFormsReturn<TContext = any> {
  /** Props to bind to `<json-forms v-bind="properties">`. */
  properties: ComputedRef<JsonFormsProps>;
  /** Reactive `$ref` resolution status of the schema. */
  resolvedSchema: ResolvedSchema;
  /** Translated "Resolving Schema..." message. */
  resolvingSchemaMessage: ComputedRef<string>;
  /** Translated schema-resolution error title. */
  errorTitle: ComputedRef<string>;
  /** The provided form context (also `provide`d under {@link FormContextKey}). */
  context: Ref<TContext>;
  /** Change handler to wire to `<json-forms @change>`. */
  onChange: (event: JsonFormsChangeEvent) => void;
  /** The live JsonFormsCore observed through the middleware wrapper. */
  jsonformsCore: Ref<any>;
  /** Bind to the underlying Vue JSON Forms to observe its validation and editors. */
  formInstance: Ref<{ jsonforms: JsonFormsSubStates } | undefined>;
}

export function useResolvedFormHost<TContext>(
  state: UseResolvedJsonFormsOptions['state'],
  emit: ResolvedFormEmit,
  overrides: Partial<
    Pick<UseResolvedJsonFormsOptions, 'createAjv' | 'customizeGeneratedUiSchema' | 'extraContext'>
  > = {},
) {
  return useResolvedJsonForms<TContext>({
    ...overrides,
    createAjv:
      overrides.createAjv ?? ((i18n, dialect) => createDefaultAjv(i18n, undefined, dialect)),
    state,
    emit: (event, payload) => {
      if (event === 'change') emit('change', payload);
      else emit('handle-action', payload);
    },
    onValidityChange: (event) => emit('validity-change', event),
  });
}

export const useResolvedJsonForms = <TContext = any>(
  options: UseResolvedJsonFormsOptions,
): UseResolvedJsonFormsReturn<TContext> => {
  const { state, emit, createAjv, customizeGeneratedUiSchema, extraContext, onValidityChange } =
    options;

  const currentInstance = getCurrentInstance();
  const reportDiagnostic = inject(UIDiagnosticKey, undefined);
  const unhandledActions = new Set<string>();
  const reportUnhandledAction = (action: string, element?: UISchemaElement) => {
    if (unhandledActions.has(action)) return;
    unhandledActions.add(action);
    const diagnostic: UIDiagnostic = {
      code: 'action.unhandled',
      severity: 'warning',
      message: 'The host did not register a callback for this action.',
      details: { action, element: element?.type },
    };
    if (reportDiagnostic) reportDiagnostic(diagnostic);
    else console.warn(diagnostic.code, diagnostic.message, diagnostic.details);
  };
  const { additionalErrors, pendingValidation, wrapMiddleware, withAdditionalErrors } =
    provideAdditionalErrors(() => state().additionalErrors);

  const configToUse = ref(state().config);
  const { inferred, formData, recordFormData } = useInferredJsonSchema(
    () => state().schema,
    () => state().data,
  );

  const onChange = (event: JsonFormsChangeEvent): void => {
    // assign the current data before emitting the event
    // fixes: https://github.com/eclipsesource/jsonforms/pull/2478
    recordFormData(event.data);
    emit('change', withAdditionalErrors(event));
  };

  watch(
    () => state().readonly,
    (value) => {
      readonly.value = value;
    },
  );
  watch(
    () => state().i18n,
    (value) => {
      ajvI18N.value = value;
    },
  );
  watch(
    () => state().middleware,
    (value) => {
      middleware.value = createMiddlewareWrapper(value ?? defaultMiddleware);
    },
  );
  watch(
    () => state().config,
    (config) => {
      configToUse.value = config;
    },
    { deep: true },
  );

  const resolvingSchemaMessage = computed(() => {
    const message = 'Resolving Schema...';
    if (state().i18n?.translate) {
      return state().i18n!.translate!(message, message);
    }
    return message;
  });

  const errorTitle = computed(() => {
    const message = 'Error resolving schema';
    if (state().i18n?.translate) {
      return state().i18n!.translate!('ResolvedJsonForms.resolve_schema_error_title', message);
    }
    return message;
  });

  const createMiddlewareWrapper = (wrappedFunction: Middleware): Middleware => {
    const validate = withValidatorPolicy(
      () => configToUse.value,
      wrappedFunction,
      reportDiagnostic,
    );
    return wrapMiddleware((jfState, action, defaultReducer) => {
      const core = validate(jfState, action, defaultReducer);
      jsonformsCore.value = core;
      return core;
    });
  };

  // Loosely typed: @jsonforms/core's JsonFormsCore embeds an Ajv whose type is
  // structurally distinct from the `ajv` package's Ajv under pnpm, which makes a
  // pinned type incompatible at the package boundary.
  const jsonformsCore = ref<any>(undefined);
  const formInstance = shallowRef<{ jsonforms: JsonFormsSubStates }>();
  if (onValidityChange) {
    const mounted = ref(false);
    onMounted(() => (mounted.value = true));
    const core = computed(() => formInstance.value?.jsonforms.core);
    const pendingEdits = observePendingEdits(() => formInstance.value?.jsonforms);
    const pending = computed(() => pendingEdits.value || pendingValidation.value);
    const mode = computed(() =>
      core.value ? (core.value.validationMode ?? 'ValidateAndShow') : undefined,
    );
    watch(
      [mounted, mode, () => core.value?.errors, additionalErrors, pending],
      ([mounted, mode, schemaErrors, additionalErrors, pending]) => {
        if (!mounted) return;
        const current = mode !== undefined && mode !== 'NoValidation';
        const errors = schemaErrors ?? [];
        onValidityChange({
          current,
          errors,
          additionalErrors,
          pending,
          valid: current && !pending && errors.length === 0 && additionalErrors.length === 0,
        });
      },
      { flush: 'post' },
    );
  }

  const readonly = ref(state().readonly);
  const ajvI18N = ref(state().i18n);
  const schemaToUse = computed(() => {
    const schema = toRaw(state().schema ?? inferred.value);
    const url = state().schemaUrl;
    if (!schema || typeof schema !== 'object' || !url) return schema;
    try {
      const id = '$id' in schema ? schema.$id : undefined;
      const base = new URL(id ?? '', url).href;
      return id === base ? schema : { ...schema, $id: base };
    } catch {
      return schema;
    }
  });
  const dialect = computed(() => schemaDialect(schemaToUse.value));
  const defaultAjv = computed(() => createAjv(ajvI18N, dialect.value));
  const ajv = computed(() => state().ajv ?? defaultAjv.value);
  const schemaView = computed(() => {
    const source = schemaToUse.value;
    return source === undefined ? undefined : schemaResourceView(source, ajv.value);
  });
  const resolvedSchema = reactive<ResolvedSchema>({
    get schema() {
      return schemaView.value?.schema;
    },
    resolved: true,
    get error() {
      const view = schemaView.value;
      if (view?.unsupported.length) {
        const fallback =
          'The renderer cannot resolve dynamically scoped schema references: {references}';
        const references = view.unsupported.join(', ');
        const message =
          state().i18n?.translate?.('reference.dynamicUnsupported', fallback, { references }) ??
          fallback;
        return message.replace(/\$?\{references\}/g, () => references);
      }
      const missing = view?.unresolved;
      return missing?.length
        ? `Schema references must be supplied by the host: ${missing.join(', ')}`
        : undefined;
    },
  });
  const uiSchemaToUse = computed(() => {
    const authored = state().uischema;
    if (authored) return authored;
    const schema = resolvedSchema.schema;
    if (resolvedSchema.error) return;
    const generated = generateRootUISchema(
      schema,
      configToUse.value?.allowAdditionalPropertiesIfMissing,
    );
    customizeGeneratedUiSchema?.(generated, schema);
    return generated;
  });
  const middleware = shallowRef(createMiddlewareWrapper(state().middleware ?? defaultMiddleware));

  const withConditionalRenderers = computed(() =>
    markRaw(withConditionalFields(state().renderers ?? [])),
  );
  const renderers = computed(() => {
    const entries = withConditionalRenderers.value;
    const source = schemaToUse.value;
    const view = schemaView.value;
    return source === undefined || !view
      ? entries
      : schemaPresentationRenderers(entries, source, view);
  });
  const properties = computed<JsonFormsProps>(() => {
    const s = state();
    return {
      ...s,
      readonly: readonly.value,
      data: formData.value,
      additionalErrors: additionalErrors.value,

      uischema: uiSchemaToUse.value,
      config: { restrict: true, ...configToUse.value },
      schema: schemaToUse.value,
      renderers: renderers.value,
      cells: s.cells ? markRaw(s.cells) : s.cells,
      ajv: ajv.value,
      middleware: middleware.value,
    };
  });

  const defaultContext = ref({
    schemaUrl: state().schemaUrl,
    uidata: reactive({}),

    config: computed(() => properties.value.config),
    readonly: readonly,
    locale: computed(() => properties.value.i18n?.locale),
    translate: computed(() => properties.value.i18n?.translate),
    data: formData,
    schema: computed(() => jsonformsCore.value?.schema),
    uischema: computed(() => jsonformsCore.value?.uischema),
    errors: computed(() => jsonformsCore.value?.errors ?? []),
    additionalErrors,

    ...extraContext?.(),

    async fireActionEvent<TypeEl extends Element = any>(
      this: FormContext | undefined,
      action: string,
      params: any,
      el: TypeEl,
      element?: UISchemaElement,
    ) {
      const source: ActionEvent = {
        action: action,
        context: this ?? (context.value as FormContext),
        // the action parameters passed from the UI schema
        params: params ? { ...params } : {},
        $el: el ?? (currentInstance?.proxy?.$el as any),
        element,
      };

      // fire event
      (handleActionEmitter ?? emit)('handle-action', source);

      if (typeof source.callback === 'function') {
        unhandledActions.delete(action);
        await source.callback(source);
      } else {
        reportUnhandledAction(action, element);
      }
    },
  }) as Ref<any>;

  const overrideContext = inject<Ref<any> | undefined>(FormContextKey, undefined);

  const context = (
    overrideContext
      ? ref({
          ...toRefs(defaultContext.value),
          ...toRefs(overrideContext.value),
        })
      : defaultContext
  ) as Ref<TContext>;

  provide(FormContextKey, context as any);

  const handleActionEmitter = inject<SetupContext['emit'] | undefined>(
    HandleActionEmitterKey,
    undefined,
  );
  if (!handleActionEmitter) {
    provide(HandleActionEmitterKey, emit as SetupContext['emit']);
  }

  return {
    properties,
    resolvedSchema,
    resolvingSchemaMessage,
    errorTitle,
    context,
    onChange,
    jsonformsCore,
    formInstance,
  };
};

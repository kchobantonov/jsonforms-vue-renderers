/**
 * Framework-agnostic core of a "resolved" JsonForms host.
 *
 * This composable owns everything that is identical across renderer sets
 * (Vuetify, PrimeVue, future Ant Design Vue, ...):
 *  - JSON schema `$ref` resolution (via json-refs) and `schemaUrl` handling
 *  - generating a schema from data and a uischema from the schema
 *  - Ajv lifecycle and registering the "current" schema under `$id: '/'`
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
  Generate,
  type JsonFormsCore,
  type JsonFormsI18nState,
  type JsonSchema,
  type Middleware,
  type UISchemaElement,
} from '@jsonforms/core';
import type { JsonFormsChangeEvent } from '@jsonforms/vue';
import type Ajv from 'ajv';
import { normalizeId } from 'ajv/dist/compile/resolve';
import * as JsonRefs from 'json-refs';
import _get from 'lodash/get';
import isFunction from 'lodash/isFunction';
import {
  computed,
  type ComputedRef,
  getCurrentInstance,
  inject,
  markRaw,
  onMounted,
  provide,
  reactive,
  ref,
  type Ref,
  shallowRef,
  type SetupContext,
  toRefs,
  watch,
} from 'vue';
import {
  type ActionEvent,
  FormContextKey,
  generateJsonSchema,
  HandleActionEmitterKey,
  type JsonFormsProps,
  type ResolvedSchema,
} from '../core';
import { resolveUISchemaValidations } from '../util';

export interface UseResolvedJsonFormsOptions {
  /** Reactive accessor for the incoming JsonForms props/state. */
  state: () => JsonFormsProps;
  /**
   * Emit handler from the host component. Used to forward the `handle-action`
   * event when no {@link HandleActionEmitterKey} emitter has been injected.
   */
  emit: (event: string, payload: unknown) => void;
  /** Create an Ajv instance enhanced for the renderer set. */
  createAjv: (i18n: Ref<JsonFormsI18nState | undefined>) => Ajv;
  /**
   * Hook to customize a uischema that was auto-generated from the schema, e.g.
   * to inject renderer-set-specific layout options. Mutate `uischema` in place.
   */
  customizeGeneratedUiSchema?: (
    uischema: UISchemaElement,
    schema: JsonSchema | undefined,
  ) => void;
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
}

export const useResolvedJsonForms = <TContext = any>(
  options: UseResolvedJsonFormsOptions,
): UseResolvedJsonFormsReturn<TContext> => {
  const { state, emit, createAjv, customizeGeneratedUiSchema, extraContext } =
    options;

  const currentInstance = getCurrentInstance();

  const resolvedSchema = reactive<ResolvedSchema>({
    schema: undefined,
    resolved: false,
    error: undefined,
  });

  const configToUse = ref(state().config);
  const resolvedUiSchema = ref(
    resolveUISchemaValidations(state().uischema, configToUse),
  );

  const generateUiSchema = (schema: JsonSchema | undefined): UISchemaElement => {
    const uischema = Generate.uiSchema(
      schema as JsonSchema,
      undefined,
      undefined,
      schema as JsonSchema,
    ) ?? {
      type: 'VerticalLayout',
      elements: [],
    };
    customizeGeneratedUiSchema?.(uischema, schema);
    return uischema;
  };

  const onChange = (event: JsonFormsChangeEvent): void => {
    // assign the current data before emitting the event
    // fixes: https://github.com/eclipsesource/jsonforms/pull/2478
    data.value = event.data;
    emit('change', event);
  };

  watch(
    () => state().data,
    (value) => {
      data.value = value;

      if (!state().schema) {
        // if we do not update that then at the moment the core will
        // use the previously generated schema since it doesn't update the
        // generated schema upon data changes
        // fixes: https://github.com/eclipsesource/jsonforms/pull/2478
        resolvedSchema.schema = generateJsonSchema(value);
        if (!state().uischema) {
          resolvedUiSchema.value = generateUiSchema(resolvedSchema.schema);
        }
      } else if (!state().uischema) {
        resolvedUiSchema.value = generateUiSchema(
          resolvedSchema.schema ?? state().schema,
        );
      }
    },
  );
  watch(
    () => state().schema,
    async (schema) => {
      await resolveSchema(schema, state().schemaUrl);
    },
  );
  watch(
    () => state().schemaUrl,
    async (schemaUrl) => {
      await resolveSchema(state().schema, schemaUrl);
    },
  );
  watch(
    () => state().readonly,
    (value) => {
      readonly.value = value;
    },
  );
  watch(
    () => state().additionalErrors,
    (value) => {
      additionalErrors.value = value;
    },
  );
  watch(
    () => state().ajv,
    (value) => {
      ajv.value = value ?? createAjv(ajvI18N);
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
  watch(
    () => state().uischema,
    (uischema) => {
      resolvedUiSchema.value = resolveUISchemaValidations(uischema, configToUse);
    },
    { deep: true },
  );

  const resolveSchema = async (schema?: JsonSchema, schemaUrl?: string) => {
    resolvedSchema.schema = undefined;
    resolvedSchema.resolved = false;
    resolvedSchema.error = undefined;

    if (schema) {
      // have custom filter
      // if not using resolve ref  then the case
      //   { "$ref": "#/definitions/state" }
      //   "definitions": {
      //    "state": { "type": "string", "enum": ["CA", "NY", "FL"] }
      //   }
      // then state won't be renderer automatically - needs to have a specified control
      //
      // if using a resolve ref but then it points to definition with $id if we resolve those then we will get
      // Error: reference "{ref}" resolves to more than one schema
      const refFilter = (refDetails: any, _path: string): boolean => {
        if (refDetails.type === 'local') {
          let uri: string | undefined = refDetails?.uriDetails?.fragment;
          uri = uri ? uri.replace(/\//g, '.') : uri;
          if (uri?.startsWith('.')) {
            uri = uri.substring(1);
          }
          if (uri && (_get(schema, uri) as any)?.$id) {
            // do not resolve ref that points to def with $id
            return false;
          }
        }
        return true;
      };

      try {
        const resolveResult = await JsonRefs.resolveRefs(schema, {
          location: schemaUrl,
          filter: refFilter,
        });

        resolvedSchema.schema = resolveResult.resolved;
        resolvedSchema.resolved = true;
      } catch (err) {
        resolvedSchema.resolved = true;
        resolvedSchema.error = err instanceof Error ? err.message : String(err);
      }
    } else {
      // nothing to resolve
      resolvedSchema.resolved = true;
    }
  };

  onMounted(async () => {
    await resolveSchema(state().schema, state().schemaUrl);
  });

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
      return state().i18n!.translate!(
        'ResolvedJsonForms.resolve_schema_error_title',
        message,
      );
    }
    return message;
  });

  const createMiddlewareWrapper = (wrappedFunction: Middleware): Middleware => {
    return (jfState, action, defaultReducer) => {
      // Delegate the call to the wrapped function
      const core = wrappedFunction(jfState, action, defaultReducer);
      jsonformsCore.value = core;
      return core;
    };
  };

  // Loosely typed: @jsonforms/core's JsonFormsCore embeds an Ajv whose type is
  // structurally distinct from the `ajv` package's Ajv under pnpm, which makes a
  // pinned type incompatible at the package boundary.
  const jsonformsCore = ref<any>(undefined);

  const readonly = ref(state().readonly);
  const data = ref(state().data);
  const additionalErrors = ref(state().additionalErrors);
  const ajvI18N = ref(state().i18n);
  // Typed loosely: the `ajv` package's Ajv and the one bundled by
  // @jsonforms/core are structurally distinct, so we avoid pinning the type.
  const ajv = shallowRef<any>(state().ajv ?? createAjv(ajvI18N));
  const middleware = shallowRef(
    createMiddlewareWrapper(state().middleware ?? defaultMiddleware),
  );

  const properties = computed<JsonFormsProps>(() => {
    const s = state();
    return {
      ...s,
      readonly: readonly.value,
      data: data.value,
      additionalErrors: additionalErrors.value,

      uischema: resolvedUiSchema.value,
      config: configToUse.value,
      schema: resolvedSchema.schema ?? s.schema,
      renderers: s.renderers ? markRaw(s.renderers) : s.renderers,
      cells: s.cells ? markRaw(s.cells) : s.cells,
      ajv: ajv.value,
      middleware: middleware.value,
    };
  });

  const registerCurrentSchema = (schema: JsonSchema | undefined, ajv: any) => {
    // register the current schema using $id equal to '/' so that it can be used
    // by condition schema rules
    const currentSchemaId = '/';
    // remove the previously current schema
    ajv.removeSchema(currentSchemaId);

    if (schema) {
      // clear previous schemas in AJV - schema with key or id "${id}" already exists
      const { schemaId } = ajv.opts;
      let id = (schema as any)[schemaId];
      if (id) {
        id = normalizeId(id);
        if (
          id &&
          !id.startsWith('#') &&
          'http://json-schema.org/draft-07/schema' !== id
        ) {
          if (ajv.getSchema(id)) {
            // schema exists and we are going to add it again so clear it before
            // it throws schema already exists
            ajv.removeSchema(id);
          }
        }
      }

      // register the current schema using $id equal to '/' so that it can be
      // used by condition schema rules
      const registeredSchema = { ...schema, [schemaId]: currentSchemaId };
      ajv.addSchema(registeredSchema);
    }
  };

  watch(
    () => properties.value.schema,
    (schema) => {
      registerCurrentSchema(schema, properties.value.ajv as Ajv);
    },
  );
  watch(
    () => properties.value.ajv,
    (ajv) => {
      registerCurrentSchema(properties.value.schema, ajv as Ajv);
    },
  );

  const defaultContext = ref({
    schemaUrl: state().schemaUrl,
    uidata: reactive({}),

    config: computed(() => properties.value.config),
    readonly: readonly,
    locale: computed(() => properties.value.i18n?.locale),
    translate: computed(() => properties.value.i18n?.translate),
    data: data,
    schema: computed(() => jsonformsCore.value?.schema),
    uischema: computed(() => jsonformsCore.value?.uischema),
    errors: computed(() => jsonformsCore.value?.errors),
    additionalErrors: additionalErrors,

    ...(extraContext?.() ?? {}),

    fireActionEvent: async <TypeEl extends Element = any>(
      action: string,
      params: any,
      el: TypeEl,
      element?: UISchemaElement,
    ) => {
      const source: ActionEvent = {
        action: action,
        context: context.value as any,
        // the action parameters passed from the UI schema
        params: params ? { ...params } : {},
        $el: el ?? (currentInstance?.proxy?.$el as any),
        element,
      };

      // fire event
      (handleActionEmitter ?? emit)('handle-action', source);

      // check if we have a callback to call
      if (isFunction(source.callback)) {
        await source.callback(source);
      } else {
        console.log('action [' + action + '] is not handled');
      }
    },
  }) as Ref<any>;

  const overrideContext = inject<Ref<any> | undefined>(
    FormContextKey,
    undefined,
  );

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
  };
};

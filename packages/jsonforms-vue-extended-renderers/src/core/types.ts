import { requestedTemplateLanguage } from './templateLanguage';
import { allowsScriptEvaluation } from './scriptSecurity';
import {
  presentationWarning,
  UIDiagnosticKey,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  and,
  hasType,
  isControl,
  Resolve,
  formatIs,
  getAjv,
  getCells,
  getConfig,
  getData,
  getI18nKeyPrefixBySchema,
  getRenderers,
  getTranslator,
  hasShowRule,
  isStringControl,
  isInherentlyEnabled,
  isVisible,
  optionIs,
  or,
  rankWith,
  type BaseUISchemaElement,
  type JsonFormsCellRendererRegistryEntry,
  type JsonFormsI18nState,
  type JsonFormsRendererRegistryEntry,
  type JsonFormsUISchemaRegistryEntry,
  type Internationalizable,
  type JsonFormsState,
  type JsonSchema,
  type Layout,
  type Middleware,
  type OwnPropsOfRenderer,
  type Tester,
  type TesterContext,
  type Translator,
  type UISchemaElement,
  type ValidationMode,
  composePaths,
  findUISchema,
  schemaMatches,
  schemaTypeIs,
  uiTypeIs,
} from '@jsonforms/core';
import { useControl, type RendererProps } from '@jsonforms/vue';
import type { Ajv, ErrorObject } from 'ajv';
import {
  computed,
  inject,
  type Component,
  type ComputedOptions,
  type ComputedRef,
  type Directive,
  type InjectionKey,
  type MaybeRefOrGetter,
  type MethodOptions,
  type Reactive,
  type Ref,
  type SetupContext,
} from 'vue';

export const buttonSemanticColors = [
  'primary',
  'secondary',
  'alternative',
  'success',
  'warning',
  'error',
] as const;

export type ButtonSemanticColor = (typeof buttonSemanticColors)[number];

export const toButtonSemanticColor = (value: unknown): ButtonSemanticColor | undefined => {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim().toLowerCase();
  return buttonSemanticColors.find((color) => color === normalized);
};

export interface ButtonElement extends BaseUISchemaElement, Internationalizable {
  name?: string;
  type: 'Button';
  options?: { fullWidth?: boolean; [key: string]: unknown };
  label?: string;
  icon?: string;
  color?: ButtonSemanticColor;
  params?: Record<string, unknown>;
  action?: string;
  script?: string | ((this: ActionEvent, event: ActionEvent) => void | Promise<void>);
}

export interface TemplateLayout extends Layout {
  type: 'TemplateLayout';
  template: string;
  lang?: string;
}

export interface TemplateElement extends BaseUISchemaElement {
  type: 'Template';
  name: string;
  elements?: UISchemaElement[];
}

export interface SlotElement extends BaseUISchemaElement {
  type: 'Slot';
  name?: string;
  elements?: UISchemaElement[];
}

export interface FormContext {
  [key: string]: any;
  schemaUrl?: string;
  uidata?: Reactive<Record<string, any>>;
  config?: MaybeRefOrGetter<any>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  data?: MaybeRefOrGetter<any>;
  locale?: MaybeRefOrGetter<string | undefined>;
  translate?: MaybeRefOrGetter<Translator | undefined>;
  schema?: MaybeRefOrGetter<JsonSchema | undefined>;
  uischema?: MaybeRefOrGetter<UISchemaElement | undefined>;
  errors?: MaybeRefOrGetter<ErrorObject[] | undefined>;
  additionalErrors?: MaybeRefOrGetter<ErrorObject[] | undefined>;
  fireActionEvent?: (
    action: string,
    params: Record<string, unknown> | undefined,
    el: Element,
    element?: UISchemaElement,
  ) => Promise<void>;
}

export interface ActionEvent {
  action: string;
  callback?: (event: ActionEvent) => void | Promise<void>;
  context: FormContext;
  params: Record<string, unknown>;
  $el: Element;
  /** The UI schema element that triggered the action or script. */
  element?: UISchemaElement;
}

export interface JsonFormsProps {
  data: any;
  schema?: JsonSchema;
  schemaUrl?: string;
  uischema?: UISchemaElement;
  renderers: JsonFormsRendererRegistryEntry[];
  cells?: JsonFormsCellRendererRegistryEntry[];
  config?: any;
  readonly?: boolean;
  uischemas?: JsonFormsUISchemaRegistryEntry[];
  validationMode?: ValidationMode;
  ajv?: Ajv;
  i18n?: JsonFormsI18nState & { translations?: Record<string, any> };
  additionalErrors?: ErrorObject<string, Record<string, any>, unknown>[];
  middleware?: Middleware;
  onHandleAction?: (event: ActionEvent) => void;
}

export type ResolvedSchema = {
  schema?: JsonSchema;
  resolved: boolean;
  error?: string;
};

export type NamedUISchemaElement = UISchemaElement & {
  name: string;
};

export const AsyncFunction = Object.getPrototypeOf(async function (
  _event: ActionEvent,
) {}).constructor;

export const FormContextKey: InjectionKey<Ref<FormContext>> = Symbol.for(
  'jsonforms-vue-renderers:extended:form-context',
);

export interface DataProvider {
  loading: boolean;
  data: unknown;
  error: unknown;
}

export const DataProviderKey: InjectionKey<DataProvider> = Symbol.for(
  'jsonforms-vue-renderers:extended:data-provider',
);

export const TemplateSlotsKey: InjectionKey<Ref<Record<string, UISchemaElement>>> = Symbol.for(
  'jsonforms-vue-renderers:extended:template-slots',
);

export const TemplateDirectivesKey: InjectionKey<Record<string, Directive>> = Symbol.for(
  'jsonforms-vue-renderers:extended:template-directives',
);

export const TemplateComputedKey: InjectionKey<ComputedOptions> = Symbol.for(
  'jsonforms-vue-renderers:extended:template-computed',
);

export const TemplateMethodsKey: InjectionKey<MethodOptions> = Symbol.for(
  'jsonforms-vue-renderers:extended:template-methods',
);

export const TemplateFiltersKey: InjectionKey<MethodOptions> = Symbol.for(
  'jsonforms-vue-renderers:extended:template-filters',
);

export const TemplateComponentsKey: InjectionKey<Record<string, Component>> = Symbol.for(
  'jsonforms-vue-renderers:extended:template-components',
);

export const TemplateRenderSlotContentsKey: InjectionKey<
  ComputedRef<Record<string, UISchemaElement>>
> = Symbol.for('jsonforms-vue-renderers:extended:template-render-slot-contents');

export const HandleActionEmitterKey: InjectionKey<SetupContext['emit']> = Symbol.for(
  'jsonforms-vue-renderers:extended:handle-action-emitter',
);

interface OwnPropsOfButton extends OwnPropsOfRenderer {
  uischema: ButtonElement;
}

function buttonCommand({ action, name, script }: ButtonElement) {
  if (typeof script === 'string' || typeof script === 'function')
    return { action: action ?? undefined, script };
  return { action: action ?? name ?? '', script: undefined };
}

const mapStateToButtonProps = (state: JsonFormsState, ownProps: OwnPropsOfButton) => {
  const data = getData(state);
  const config = getConfig(state);
  const { uischema } = ownProps;
  const visible =
    ownProps.visible === undefined || hasShowRule(uischema)
      ? isVisible(uischema, data, ownProps.path ?? '', getAjv(state), config)
      : ownProps.visible;
  const translator = getTranslator()(state);
  const prefix = getI18nKeyPrefixBySchema(undefined, uischema);
  const key = prefix ? `${prefix}.label` : (uischema.label ?? '');
  return {
    label: translator(key, uischema.label, { uischema }),
    icon: uischema.icon,
    ...buttonCommand(uischema),
    fullWidth: uischema.options?.fullWidth === true,
    params: uischema.params,
    color: uischema.color,
    visible,
    enabled: isInherentlyEnabled(state, ownProps, uischema, undefined, data, config),
    config,
    renderers: ownProps.renderers || getRenderers(state),
    cells: ownProps.cells || getCells(state),
  };
};

export const useJsonFormsButton = (props: RendererProps<ButtonElement>) => {
  const { control, ...other } = useControl(props, mapStateToButtonProps);
  const report = inject(UIDiagnosticKey, (diagnostic) =>
    console.warn(diagnostic.code, diagnostic.message),
  );
  const blocked = computed(
    () =>
      control.value.action === undefined &&
      typeof control.value.script === 'string' &&
      !allowsScriptEvaluation(control.value.config),
  );
  const button = computed(() => ({
    ...control.value,
    enabled: control.value.enabled && !blocked.value && props.uischema.options?.disabled !== true,
  }));
  watchUIDiagnostics(() => {
    const { action, script, visible } = control.value;
    if (!visible || script === undefined) return [];
    if (action !== undefined)
      return [
        presentationWarning(
          'button.actionAndScript',
          'Button declares both action and script. The action takes precedence.',
        ),
      ];
    return blocked.value
      ? [
          presentationWarning(
            'script.evaluationDisabled',
            'Enable jsonformsExtended.security.allowScriptEvaluation to run trusted button scripts.',
          ),
        ]
      : [];
  });
  async function runScript(event: ActionEvent) {
    const { action, enabled, script, visible } = button.value;
    if (action !== undefined || !enabled || !visible || script === undefined) return;
    if (typeof script === 'function') {
      await script.call(event, event);
      return;
    }
    let execute;
    try {
      execute = new AsyncFunction(script);
    } catch (error) {
      if (!(error instanceof EvalError)) throw error;
      report(
        presentationWarning(
          'script.evaluationDisabled',
          'The platform blocked button script evaluation.',
        ),
      );
      return;
    }
    await execute.call(event);
  }
  return { button, runScript, ...other };
};

export const useElementArrayControl = <I extends { control: Ref<any> }>(input: I) => {
  const childUiSchema = computed(() =>
    findUISchema(
      input.control.value.uischemas,
      input.control.value.schema,
      input.control.value.uischema.scope,
      input.control.value.path,
      undefined,
      input.control.value.uischema,
      input.control.value.rootSchema,
    ),
  );

  return {
    ...input,
    childUiSchema,
    composePaths,
  };
};

export const useExtendedFormContext = (
  optional = false,
  message = "'formContext' could not be injected. Use a JSON Forms extended renderer host.",
): Ref<FormContext> | undefined => {
  const context = inject(FormContextKey, undefined);
  if (!context && !optional) {
    throw new Error(message);
  }
  return context;
};

export const hasName = (uischema: UISchemaElement): boolean =>
  typeof (uischema as { name?: unknown }).name === 'string';

export const hasStringValueOption =
  (optionName: string): Tester =>
  (uischema: UISchemaElement): boolean =>
    typeof uischema.options?.[optionName] === 'string';

export const optionVariantIs =
  (variant: string): Tester =>
  (uischema: UISchemaElement): boolean =>
    (uischema as { options?: { variant?: unknown } }).options?.variant?.toString().toLowerCase() ===
    variant.toLowerCase();

export const langIs =
  (expected: string, options: { matchMissingDefault?: boolean } = {}): Tester =>
  (
    uischema: UISchemaElement & { lang?: string },
    _schema: JsonSchema,
    context: TesterContext,
  ): boolean => {
    const requested = requestedTemplateLanguage(uischema, context.config);
    return (
      requested === expected ||
      (requested === undefined && expected === 'ractive' && options.matchMissingDefault === true)
    );
  };

export const isArrayControl: Tester = (ui, schema, context) =>
  isControl(ui) &&
  !!ui.scope &&
  hasType(Resolve.schema(schema, ui.scope, context?.rootSchema ?? schema), 'array');

export const isBase64FileControl = and(
  uiTypeIs('Control'),
  isStringControl,
  or(
    optionIs('format', 'file'),
    schemaMatches((schema) => {
      const stringSchema = schema as JsonSchema & { contentEncoding?: string; format?: string };
      return (
        stringSchema.contentEncoding === 'base64' ||
        stringSchema.format === 'binary' ||
        stringSchema.format === 'byte'
      );
    }),
  ),
);

export const isDurationControl = and(
  isStringControl,
  or(formatIs('duration'), optionIs('format', 'duration')),
);
export const durationCellTester = rankWith(4, isDurationControl);
export const cronControlTester = rankWith(
  4,
  and(isStringControl, or(formatIs('cron'), optionIs('format', 'cron'))),
);

export const isNullControl = and(uiTypeIs('Control'), schemaTypeIs('null'));

export const isDataProviderSelectControl = and(
  isStringControl,
  optionIs('variant', 'data-provider-select'),
);

export const isTemplateWithName = and(uiTypeIs('Template'), hasName);

export * from './template';

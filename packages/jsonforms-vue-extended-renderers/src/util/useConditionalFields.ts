import {
  isObjectControl,
  rankWith,
  resolveData,
  schemaMatches,
  type LayoutProps,
  type RankedTester,
  type Tester,
  type UISchemaElement,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';
import {
  conditionalFieldActive,
  createConditionalProjector,
  hasConditionalFields,
  isWholeValueControl,
  type ConditionalProjection,
  presentationWarning,
  referencedRootTester,
  UIDiagnosticKey,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { runWithValidatorPolicy } from '../core/validatorPolicy';

type Boundary = {
  form: ReturnType<typeof useJsonForms>;
  path: string;
  original: LayoutProps['schema'];
  projection?: ConditionalProjection;
};
const BoundaryKey: InjectionKey<ComputedRef<Boundary>> = Symbol('conditional layout boundary');

type Config = { jsonformsExtended?: { conditionalFields?: boolean } };

function schemaAcceptsObject(schema: LayoutProps['schema']) {
  if (!schema || typeof schema !== 'object') return false;
  const { type } = schema;
  if (type === undefined) return true;
  return Array.isArray(type) ? type.includes('object') : type === 'object';
}

function projectionEnabled(local: unknown, config: Config | undefined) {
  if (typeof local === 'boolean') return local;
  return config?.jsonformsExtended?.conditionalFields === true;
}

const hasProjectedObjectFields = schemaMatches(
  (schema, root) =>
    !!schema.allOf?.length &&
    !schema.oneOf?.length &&
    !schema.anyOf?.length &&
    hasConditionalFields(schema, root),
);

export const isConditionalObjectControl: Tester = (ui, schema, context) => {
  const options = ui.options;
  return (
    !['tabs', 'code'].includes(options?.format) &&
    options?.variant !== 'tab' &&
    projectionEnabled(options?.conditionalFields, context.config as Config | undefined) &&
    isObjectControl(ui, schema, context) &&
    hasProjectedObjectFields(ui, schema, context)
  );
};

const ordinaryObjectTester = rankWith(2, referencedRootTester(isObjectControl));
export const objectControlTester: RankedTester = (ui, schema, context) =>
  isConditionalObjectControl(ui, schema, context) ? 5 : ordinaryObjectTester(ui, schema, context);

export function useCurrentConditionalBoundary(path: () => string) {
  const form = inject<Boundary['form']>('jsonforms');
  const boundary = inject(BoundaryKey, undefined);
  return computed(() =>
    boundary?.value.form === form && boundary?.value.path === path() ? boundary?.value : undefined,
  );
}

export function useCurrentConditionalProjection(
  path: () => string,
): ComputedRef<ConditionalProjection | undefined> {
  const boundary = useCurrentConditionalBoundary(path);
  return computed(() => boundary.value?.projection);
}

export function useConditionalFields(
  layout: () => Pick<LayoutProps, 'path' | 'schema' | 'uischema' | 'config'>,
  mode: 'layout' | 'control' = 'layout',
) {
  const form = useJsonForms();
  const parent = inject(BoundaryKey, undefined);
  const report = inject(UIDiagnosticKey, undefined);
  const inherited = computed(() =>
    parent?.value.form === form && parent.value.path === layout().path ? parent.value : undefined,
  );
  const project = createConditionalProjector();

  function projectObject(path: string, schema: LayoutProps['schema'], config: unknown) {
    const { ajv, schema: root } = form.core ?? {};
    if (!ajv || !root || typeof root !== 'object' || !schemaAcceptsObject(schema)) return;
    if (!hasConditionalFields(schema, root)) return;
    const data = resolveData(form.core?.data, path);
    return runWithValidatorPolicy(config, () => project(schema, root, ajv, data), report);
  }

  const boundary = computed<Boundary>(() => {
    const { path, schema, config, uischema } = layout();
    const local = uischema.options?.conditionalFields;
    if (inherited.value && (mode === 'layout' || local !== false)) return inherited.value;
    const next = { form, path, original: inherited.value?.original ?? schema };
    if (!projectionEnabled(local, config as Config | undefined)) return next;
    return { ...next, projection: projectObject(path, schema, config) };
  });
  provide(BoundaryKey, boundary);
  watchUIDiagnostics(() =>
    inherited.value
      ? []
      : (boundary.value.projection?.diagnostics ?? []).map((code) =>
          presentationWarning(
            code,
            code === 'conditional.referenceFailed'
              ? 'A conditional field reference could not be resolved.'
              : 'A conditional field condition could not be evaluated.',
          ),
        ),
  );
  const active = (element: UISchemaElement) =>
    conditionalFieldActive(element, boundary.value.projection);
  const schemaFor = (element: UISchemaElement) => {
    const { original, projection } = boundary.value;
    if (isWholeValueControl(element)) return original;
    return projection?.schema ?? original;
  };
  return { boundary, active, schemaFor };
}

import type { JsonFormsSubStates, JsonSchema } from '@jsonforms/core';
import type { Ajv, AnySchema, Options } from 'ajv';
import { normalizeId } from 'ajv/dist/compile/resolve.js';
import cloneDeep from 'lodash/cloneDeep';
import { computed } from 'vue';

type Resource = NonNullable<Ajv['schemas'][string]>;
const formAlias = '/';

function registeredResources(ajv: Ajv, formId: string) {
  const resources = new Map<string, Resource>();
  for (const [key, resource] of [...Object.entries(ajv.refs), ...Object.entries(ajv.schemas)]) {
    // References to nested IDs are strings. addSchema rediscovers them from their resource.
    if (!key || key === formAlias || !resource || typeof resource === 'string') continue;
    if (resource.root !== resource || key === formId || resource.baseId === formId) continue;
    resources.set(key, resource);
  }
  return resources;
}

function createRuleValidator(
  host: Ajv,
  root: JsonSchema | undefined,
  resources: Map<string, Resource>,
) {
  const Constructor = host.constructor as new (options: Options) => Ajv;
  const resolver = host.opts.uriResolver;
  const uriResolver: typeof resolver = Object.assign(Object.create(resolver), {
    resolve(base: string, reference: string) {
      return reference === formAlias || reference.startsWith('/#')
        ? reference
        : resolver.resolve(base, reference);
    },
  });
  const ajv = new Constructor({ ...host.opts, schemas: undefined, uriResolver });
  // Retain the host's formats and keyword definitions, including custom code keywords.
  // Each validator still owns its registrations, generated functions, and schema cache.
  Object.assign(ajv, { formats: host.formats, RULES: host.RULES });
  for (const [key, resource] of resources) {
    if (ajv.refs[key] || ajv.schemas[key]) continue;
    if (resource.meta && typeof resource.schema === 'object')
      ajv.addMetaSchema(resource.schema, key, false);
    else ajv.addSchema(resource.schema, key, false, false);
  }
  if (root !== undefined) ajv.addSchema(root, formAlias);
  return ajv;
}

function sameRegistrations(
  previous: ReadonlyMap<string, unknown>,
  next: ReadonlyMap<string, unknown>,
) {
  return (
    previous.size === next.size &&
    [...next].every(([key, registration]) => previous.get(key) === registration)
  );
}

function validatorRegistrations(host: Ajv, formId: string) {
  return {
    resources: registeredResources(host, formId),
    formats: new Map(Object.entries(host.formats)),
    keywords: new Map(Object.entries(host.RULES.all)),
  };
}

type Registrations = ReturnType<typeof validatorRegistrations>;

function sameValidatorRegistrations(previous: Registrations, next: Registrations) {
  return (
    sameRegistrations(previous.resources, next.resources) &&
    sameRegistrations(previous.formats, next.formats) &&
    sameRegistrations(previous.keywords, next.keywords)
  );
}

export function formRuleValidator(form: JsonFormsSubStates) {
  const schema = computed(() => cloneDeep(form.core?.schema));
  let current:
    | { host: Ajv; root: JsonSchema | undefined; registrations: Registrations; ajv: Ajv }
    | undefined;
  return (condition: AnySchema, data: unknown) => {
    const host = form.core?.ajv;
    if (!host) return false;
    const root = schema.value;
    const schemaId = host.opts.schemaId ?? '$id';
    const formId = normalizeId((root as { $id?: string; id?: string } | undefined)?.[schemaId]);
    const registrations = validatorRegistrations(host, formId);
    if (
      current?.host !== host ||
      current.root !== root ||
      !sameValidatorRegistrations(current.registrations, registrations)
    ) {
      current = {
        host,
        root,
        registrations,
        ajv: createRuleValidator(host, root, registrations.resources),
      };
    }
    return current.ajv.validate(condition, data) === true;
  };
}

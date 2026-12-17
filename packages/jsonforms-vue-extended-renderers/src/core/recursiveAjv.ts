import type { Ajv, ValidateFunction } from 'ajv';

function canRegisterAnonymousRoot(error: unknown, ajv: Ajv) {
  return (
    error instanceof Error && 'missingRef' in error && error.missingRef === '' && !ajv.getSchema('')
  );
}

export function supportAnonymousRecursiveRoots(ajv: Ajv) {
  if (ajv.opts.addUsedSchema !== false) return;
  const compile = ajv.compile.bind(ajv);
  const removeSchema = ajv.removeSchema.bind(ajv);
  let recursive = new WeakMap<object, ValidateFunction>();

  ajv.removeSchema = ((schema) => {
    if (schema && typeof schema === 'object' && !(schema instanceof RegExp)) {
      recursive.delete(schema);
    } else {
      recursive = new WeakMap();
    }
    return removeSchema(schema);
  }) as typeof ajv.removeSchema;

  ajv.compile = ((schema: Parameters<Ajv['compile']>[0]) => {
    if (!schema || typeof schema !== 'object' || schema.$id) return compile(schema);
    const cached = recursive.get(schema);
    if (cached) return cached;

    try {
      return compile(schema);
    } catch (error) {
      if (!canRegisterAnonymousRoot(error, ajv)) throw error;
    }

    // Ajv resolves a bare "#" through the anonymous root registration.
    // The compiled validator keeps its references after this slot is released.
    ajv.addSchema(schema, '');
    try {
      const validate = compile(schema);
      recursive.set(schema, validate);
      return validate;
    } finally {
      removeSchema('');
    }
  }) as Ajv['compile'];
}

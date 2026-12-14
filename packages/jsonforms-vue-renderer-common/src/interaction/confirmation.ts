type DestructiveOperation = 'typeChange' | 'delete' | 'branchChange';

export interface ConfirmationOptions {
  confirmation?: Partial<Record<DestructiveOperation, unknown>>;
}

export interface ConfirmationConfig {
  jsonformsExtended?: {
    confirmation?: {
      default?: unknown;
      renderers?: Record<string, ConfirmationOptions['confirmation']>;
    };
  };
}

export function needsDestructiveConfirmation(
  data: unknown,
  operation: DestructiveOperation,
  catalog: string,
  options?: ConfirmationOptions,
  config?: ConfirmationConfig,
  complexData = data,
) {
  if (data === undefined) return false;
  const confirmation = config?.jsonformsExtended?.confirmation;
  const policy = [
    options?.confirmation?.[operation],
    confirmation?.renderers?.[catalog]?.[operation],
    confirmation?.default,
  ].find((value) => value === 'always' || value === 'never' || value === 'complex');
  if (policy === 'always' || (policy === undefined && operation === 'branchChange')) return true;
  if (policy === 'never') return false;
  return Array.isArray(complexData)
    ? complexData.length > 0
    : complexData !== null &&
        typeof complexData === 'object' &&
        Object.keys(complexData).length > 0;
}

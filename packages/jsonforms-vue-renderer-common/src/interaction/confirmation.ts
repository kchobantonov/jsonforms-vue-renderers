type DestructiveOperation = 'typeChange' | 'delete' | 'branchChange';
type ConfirmationPolicy = 'always' | 'never' | 'complex';

const confirmationPolicies = new Set<unknown>(['always', 'never', 'complex']);

function fallbackPolicy(operation: DestructiveOperation, catalog: string): ConfirmationPolicy {
  return operation === 'delete' || (operation === 'typeChange' && catalog === 'mixed')
    ? 'complex'
    : 'always';
}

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
  ].find((value): value is ConfirmationPolicy => confirmationPolicies.has(value));
  const effectivePolicy = policy ?? fallbackPolicy(operation, catalog);
  return (
    effectivePolicy === 'always' || (effectivePolicy === 'complex' && hasNestedContent(complexData))
  );
}

export function hasNestedContent(data: unknown): boolean {
  return Array.isArray(data)
    ? data.length > 0
    : data !== null && typeof data === 'object' && Object.keys(data).length > 0;
}

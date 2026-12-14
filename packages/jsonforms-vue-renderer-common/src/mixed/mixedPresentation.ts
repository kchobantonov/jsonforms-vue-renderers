import type { UISchemaElement } from '@jsonforms/core';

interface MixedPresentationConfig {
  jsonformsExtended?: { mixed?: { structuredLayout?: unknown } };
}

export function resolveMixedLayout(
  uischema: UISchemaElement | undefined,
  config?: MixedPresentationConfig,
) {
  const layout =
    uischema?.options?.structuredLayout ?? config?.jsonformsExtended?.mixed?.structuredLayout;
  return layout === 'nested' || layout === 'code' ? layout : 'tree';
}

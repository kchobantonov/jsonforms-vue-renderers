import { isControl, Resolve, type Tester } from '@jsonforms/core';

export function referencedRootTester(tester: Tester): Tester {
  return (ui, schema, context) => {
    const resolved =
      isControl(ui) && ui.scope === '#' && schema.$ref
        ? Resolve.schema(schema, '#', context?.rootSchema ?? schema)
        : schema;
    return tester(ui, resolved ?? schema, context);
  };
}

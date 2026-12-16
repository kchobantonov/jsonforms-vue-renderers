import type { StatePropsOfArrayControl, Translator, UISchemaElement } from '@jsonforms/core';

export type CollectionFeedbackControl = {
  errors?: string;
  path: string;
  uischema: UISchemaElement;
  data?: unknown;
} & Partial<Pick<StatePropsOfArrayControl, 'uischemas' | 'schema' | 'rootSchema'>>;

export function collectionErrorCount(translate: Translator, count: number) {
  const fallback = count === 1 ? '1 error in items.' : `${count} errors in items.`;
  return translate(
    count === 1 ? 'validation.childrenErrorCount' : 'validation.childrenErrorsCount',
    fallback,
    { count },
  );
}

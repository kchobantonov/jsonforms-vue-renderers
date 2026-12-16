import type { InjectionKey } from 'vue';

export interface IsolatedDocument {
  data: () => unknown;
  segments: () => readonly string[];
}

export const IsolatedDocumentKey: InjectionKey<IsolatedDocument> = Symbol(
  'jsonforms-isolated-document',
);

export function documentSegments(document: IsolatedDocument | undefined, path: string) {
  return [...(document?.segments() ?? []), ...(path ? path.split('.') : [])];
}

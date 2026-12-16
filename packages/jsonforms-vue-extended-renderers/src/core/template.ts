import type { JsonFormsUISchemaRegistryEntry, UISchemaElement } from '@jsonforms/core';
import templateFn from 'lodash/template';
import merge from 'lodash/merge';
import type { TemplateExecutor, TemplateOptions } from 'lodash';
import type { Data, DataFn } from 'ractive';
import type { Ref } from 'vue';
import type { FormContext, NamedUISchemaElement, SlotElement, TemplateElement } from './types';

const interpolate = /{{([\s\S]+?)}}/g;

export const template = (templateString?: string, options?: TemplateOptions): TemplateExecutor =>
  templateFn(templateString, merge({ interpolate }, options));

export interface TemplateSlotPlaceholder {
  name: string;
  element: HTMLElement;
  el: HTMLElement;
  index: number;
}

export type TemplateData = (Data | DataFn<any>) & {
  context?: FormContext;
  elements?: NamedUISchemaElement[];
  errors?: unknown;
  data?: unknown;
  translate?: (key: string, fallback?: string) => string;
};

export function toNamedElements(
  elements: UISchemaElement[] | undefined,
  collision?: (code: string, name: string, index: number) => void,
): NamedUISchemaElement[] {
  const children = elements ?? [];
  const authored = children.map((element) => {
    const name = (element as { name?: unknown }).name;
    return typeof name === 'string' && name ? name : undefined;
  });
  const explicit = new Set(authored);
  const used = new Set<string>();
  return children.flatMap((element, index) => {
    const name = authored[index] ?? String(index);
    if (authored[index] === undefined && explicit.has(name)) {
      collision?.('template.childNameCollision', name, index);
      return [];
    }
    if (used.has(name)) {
      collision?.('template.duplicateChildName', name, index);
      return [];
    }
    used.add(name);
    return [{ ...element, name }];
  });
}

export const toNamedElementMap = (
  elements: NamedUISchemaElement[],
): Record<string, NamedUISchemaElement> => {
  const named: Record<string, NamedUISchemaElement> = Object.create(null);
  for (const element of elements) named[element.name] = element;
  return named;
};

export function toTemplateSlotContents(
  elements: UISchemaElement[] | undefined,
  onDuplicate?: (name: string) => void,
): Record<string, UISchemaElement> {
  const slots = new Map<string, UISchemaElement>();
  for (const child of elements ?? []) {
    const name = (child as { name?: unknown }).name;
    if (typeof name !== 'string' || !name) continue;
    if (slots.has(name)) onDuplicate?.(name);
    slots.set(name, child);
  }
  return Object.fromEntries(slots);
}

export const mergeTemplateSlotContents = (
  parent: Record<string, UISchemaElement> | undefined,
  own: Record<string, UISchemaElement>,
): Record<string, UISchemaElement> => (parent ? { ...parent, ...own } : own);

export function templateMatches(
  registry: JsonFormsUISchemaRegistryEntry[] | undefined,
  name: unknown,
) {
  if (typeof name !== 'string' || !name) return [];
  return (registry ?? []).filter(
    ({ uischema }) =>
      Object.prototype.hasOwnProperty.call(uischema, 'name') &&
      (uischema as { name?: unknown }).name === name,
  );
}

export const resolveTemplateUISchema = (
  uischemas: JsonFormsUISchemaRegistryEntry[] | undefined,
  template: TemplateElement,
): UISchemaElement | undefined => templateMatches(uischemas, template.name)[0]?.uischema;

export function resolveSlotUISchema(
  slot: SlotElement,
  slotContents: Record<string, UISchemaElement> | undefined,
): UISchemaElement | undefined {
  if (slot.name && slotContents && Object.prototype.hasOwnProperty.call(slotContents, slot.name)) {
    return slotContents[slot.name];
  }
  return slot.elements?.[0];
}

export const getTemplateContextValue = (context: Ref<FormContext> | undefined): FormContext =>
  context?.value ?? {};

export { RactiveEngineLoadError, RactiveTemplateController } from './ractiveTemplateController';

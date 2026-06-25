import type {
  JsonFormsUISchemaRegistryEntry,
  UISchemaElement,
} from '@jsonforms/core';
import templateFn from 'lodash/template';
import merge from 'lodash/merge';
import type { TemplateExecutor, TemplateOptions } from 'lodash';
import Ractive, {
  type Data,
  type DataFn,
  type ParsedTemplate,
  type Partial,
  type Registry,
} from 'ractive';
import type { Ref } from 'vue';
import type {
  FormContext,
  NamedUISchemaElement,
  SlotElement,
  TemplateElement,
} from './types';

const interpolate = /{{([\s\S]+?)}}/g;

export const template = (
  templateString?: string,
  options?: TemplateOptions,
): TemplateExecutor =>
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

export const toNamedElements = (
  elements: UISchemaElement[] | undefined,
): NamedUISchemaElement[] =>
  (elements ?? []).map((element, index) => ({
    ...element,
    name:
      typeof (element as { name?: unknown }).name === 'string'
        ? String((element as unknown as { name: string }).name)
        : String(index),
  }));

export const toNamedElementMap = (
  elements: NamedUISchemaElement[],
): Record<string, NamedUISchemaElement> =>
  Object.fromEntries(elements.map((element) => [element.name, element]));

export const toTemplateSlotContents = (
  elements: UISchemaElement[] | undefined,
): Record<string, UISchemaElement> =>
  Object.fromEntries(
    (elements ?? [])
      .filter(
        (element) => typeof (element as { name?: unknown }).name === 'string',
      )
      .map((element) => [
        (element as unknown as { name: string }).name,
        element,
      ]),
  );

export const mergeTemplateSlotContents = (
  parent: Record<string, UISchemaElement> | undefined,
  own: Record<string, UISchemaElement>,
): Record<string, UISchemaElement> =>
  parent ? { ...parent, ...own } : own;

export const resolveTemplateUISchema = (
  uischemas: JsonFormsUISchemaRegistryEntry[] | undefined,
  template: TemplateElement,
): UISchemaElement | undefined =>
  uischemas?.find(
    (entry) => (entry.uischema as { name?: string }).name === template.name,
  )?.uischema;

export const resolveSlotUISchema = (
  slot: SlotElement,
  slotContents: Record<string, UISchemaElement> | undefined,
): UISchemaElement | undefined => {
  const fallback = slot.elements?.[0];
  return slot.name ? slotContents?.[slot.name] ?? fallback : fallback;
};

export const getTemplateContextValue = (
  context: Ref<FormContext> | undefined,
): FormContext => context?.value ?? {};

export class RactiveTemplateController<T extends Ractive<T> = Ractive> {
  private ractive: Ractive | null = null;
  private container: HTMLElement | null = null;
  private template: ParsedTemplate | null = null;
  private data: TemplateData | null = null;

  constructor(
    private readonly onMountSlots: (slots: TemplateSlotPlaceholder[]) => void,
  ) {}

  async destroy() {
    if (!this.ractive) return;
    this.ractive.off();
    await this.ractive.teardown().catch(() => {});
    this.ractive = null;
  }

  updateData(keyPath: string, value: unknown) {
    this.ractive?.set(keyPath, value);
  }

  async setup(
    container: HTMLElement,
    template: string,
    data: TemplateData,
    visible: boolean,
  ) {
    this.container = container;
    this.template = Ractive.parse(template);
    this.data = data;

    if (!visible) {
      await this.destroy();
      return;
    }

    await this.render();
  }

  async updateVisibility(visible: boolean) {
    if (visible && !this.ractive) {
      await this.render();
    } else if (!visible && this.ractive) {
      await this.destroy();
    }
  }

  private async render() {
    if (!this.container || !this.template || !this.data) return;

    await this.destroy();
    this.container.innerHTML = '';

    const partials: Registry<Partial> = {};
    this.data.elements?.forEach((element) => {
      partials[element.name] =
        `<div data-jsonforms-slot="${element.name}"></div>`;
    });

    this.ractive = new Ractive({
      el: this.container,
      template: this.template,
      partials,
      data: this.data,
      twoway: true,
      lazy: false,
    });

    const collectSlots = () => {
      if (!this.container) return;
      const slots = Array.from(
        this.container.querySelectorAll<HTMLElement>('[data-jsonforms-slot]'),
      ).map((element, index) => ({
        name: element.dataset.jsonformsSlot ?? '',
        element,
        el: element,
        index,
      }));
      this.onMountSlots(slots);
    };

    this.ractive.on('render', collectSlots);
    this.ractive.on('update', collectSlots);
    collectSlots();
  }
}

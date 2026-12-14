import type { JsonFormsUISchemaRegistryEntry, UISchemaElement } from '@jsonforms/core';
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

let nextAnchorScope = 0;
type TemplateEngine = {
  new (options: {
    el: HTMLElement;
    template: ParsedTemplate;
    partials: Registry<Partial>;
    data: TemplateData;
    twoway: boolean;
    lazy: boolean;
  }): Ractive;
  parse(template: string): ParsedTemplate;
  extend(): TemplateEngine;
  partials: Registry<Partial>;
};

// A browser bundler can expose the CommonJS dependency through an extra default export.
const importedRactive = Ractive as unknown as TemplateEngine & { default: TemplateEngine };
const HostRactive =
  typeof importedRactive.extend === 'function' ? importedRactive : importedRactive.default;
let templateRactive: TemplateEngine | undefined;

function getTemplateRactive() {
  if (!templateRactive) {
    templateRactive = HostRactive.extend();
    // Ractive assigns partials through its constructor's registry, including cached parses.
    templateRactive.partials = Object.create(null);
  }
  return templateRactive;
}

export class RactiveTemplateController<_T extends Ractive<_T> = Ractive> {
  private ractive: Ractive | null = null;
  private container: HTMLElement | null = null;
  private template: ParsedTemplate | null = null;
  private data: TemplateData | null = null;
  private names: readonly string[] = [];

  private revision = 0;
  private anchorObserver?: MutationObserver;
  private readonly anchorScope = `${nextAnchorScope++}:`;
  private teardownPending: Promise<void> | undefined;
  private readonly waitingValues = new Map<string, unknown>();

  constructor(private readonly onMountSlots: (slots: TemplateSlotPlaceholder[]) => void) {}

  async destroy() {
    this.revision++;
    this.onMountSlots([]);
    await this.teardown();
  }

  private async teardown() {
    this.anchorObserver?.disconnect();
    this.anchorObserver = undefined;
    const old = this.ractive;
    if (!old) return this.teardownPending;
    this.ractive = null;
    old.off();
    const pending = old.teardown().then(
      () => undefined,
      () => undefined,
    );
    this.teardownPending = pending;
    await pending;
    if (this.teardownPending === pending) this.teardownPending = undefined;
  }

  updateData(keyPath: string, value: unknown) {
    if (this.ractive) this.ractive.set(keyPath, value);
    else this.waitingValues.set(keyPath, value);
  }

  async setup(
    container: HTMLElement,
    template: string,
    data: TemplateData,
    visible: boolean,
    names = data.elements?.map(({ name }) => name) ?? [],
  ) {
    const parsed = HostRactive.parse(template);
    this.waitingValues.clear();
    this.container = container;
    this.template = parsed;
    this.data = data;
    this.names = names;

    if (!visible) {
      await this.destroy();
      return;
    }

    await this.render();
  }

  async updateVisibility(visible: boolean) {
    if (visible && !this.ractive) {
      await this.render();
    } else if (!visible) {
      await this.destroy();
    }
  }

  private async render() {
    const { container, template, data, names } = this;
    if (!container || !template || !data) return;
    const revision = ++this.revision;
    await this.teardown();
    if (revision !== this.revision) return;
    container.replaceChildren();

    // Opaque anchor indices keep authored names out of the HTML template source.
    const partials: Registry<Partial> = Object.assign(Object.create(null), HostRactive.partials);
    names.forEach((name, index) => {
      partials[name] = `<div data-jsonforms-anchor="${this.anchorScope}${index}"></div>`;
    });

    const TemplateRactive = getTemplateRactive();
    const instance = new TemplateRactive({
      el: container,
      template,
      partials,
      data,
      twoway: false,
      lazy: false,
    });
    this.ractive = instance;

    for (const [key, value] of this.waitingValues) instance.set(key, value);
    this.waitingValues.clear();

    this.trackAnchors(container, names);
  }

  private trackAnchors(container: HTMLElement, names: readonly string[]) {
    let previous: HTMLElement[] | undefined;
    const collect = () => {
      const anchors = Array.from(
        container.querySelectorAll<HTMLElement>(`[data-jsonforms-anchor^="${this.anchorScope}"]`),
      );
      // Mounting a delegated renderer changes DOM inside its anchor.
      if (
        previous?.length === anchors.length &&
        previous.every((anchor, index) => anchor === anchors[index])
      )
        return;
      previous = anchors;
      const slots = anchors.flatMap((element, index) => {
        const token = element.dataset.jsonformsAnchor?.slice(this.anchorScope.length);
        const name = token ? names[Number(token)] : undefined;
        if (name === undefined) return [];
        element.dataset.jsonformsSlot = name;
        return [{ name, element, el: element, index }];
      });
      this.onMountSlots(slots);
    };

    this.anchorObserver = new MutationObserver(collect);
    this.anchorObserver.observe(container, { childList: true, subtree: true });
    collect();
  }
}

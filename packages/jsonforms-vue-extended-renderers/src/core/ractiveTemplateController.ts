import type Ractive from 'ractive';
import type { ParsedTemplate, Partial, Registry } from 'ractive';
import type { TemplateData, TemplateSlotPlaceholder } from './template';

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

export class RactiveEngineLoadError extends Error {
  constructor(cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause));
  }
}

let engines: { host: TemplateEngine; template: TemplateEngine } | undefined;

async function loadRactive() {
  if (engines) return engines;
  try {
    const module = await import('ractive');
    if (engines) return engines;
    // A browser bundler can wrap the CommonJS dependency in another default export.
    const imported = module.default as unknown as TemplateEngine & { default: TemplateEngine };
    const host = typeof imported.extend === 'function' ? imported : imported.default;
    const template = host.extend();
    // Keep authored partial names and cached parses in the template engine's own registry.
    template.partials = Object.create(null);
    return (engines = { host, template });
  } catch (error) {
    throw new RactiveEngineLoadError(error);
  }
}

export class RactiveTemplateController<_T extends Ractive<_T> = Ractive> {
  private ractive: Ractive | null = null;
  private container: HTMLElement | null = null;
  private template: string | null = null;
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
    this.waitingValues.clear();
    this.container = container;
    this.template = template;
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
    if (!container || template === null || !data) return;
    const revision = ++this.revision;
    await this.teardown();
    if (revision !== this.revision) return;
    const { host, template: TemplateRactive } = await loadRactive();
    if (revision !== this.revision) return;
    const parsed = host.parse(template);
    container.replaceChildren();

    // Opaque anchor indices keep authored names out of the HTML template source.
    const partials: Registry<Partial> = Object.assign(Object.create(null), host.partials);
    names.forEach((name, index) => {
      partials[name] = `<div data-jsonforms-anchor="${this.anchorScope}${index}"></div>`;
    });

    const instance = new TemplateRactive({
      el: container,
      template: parsed,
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

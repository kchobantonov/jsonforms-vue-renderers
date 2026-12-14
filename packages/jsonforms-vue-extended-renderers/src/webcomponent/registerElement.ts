import cloneDeepWith from 'lodash/cloneDeepWith';
import isPlainObject from 'lodash/isPlainObject';

export interface FormElementRegistration<Props extends object = Record<string, unknown>> {
  defaults?: Partial<Props>;
}

interface VueFormElement extends HTMLElement {
  _getProp(key: string): unknown;
  _setProp(key: string, value: unknown, reflect?: boolean, update?: boolean): void;
  _setAttr(name: string): void;
}

type VueFormConstructor = {
  new (props?: Record<string, unknown>): VueFormElement;
  def: { props?: string[] | Record<string, unknown> };
};

function copyDefaults<T>(value: T): T {
  return cloneDeepWith(value, (item) =>
    item && typeof item === 'object' && !Array.isArray(item) && !isPlainObject(item)
      ? item
      : undefined,
  );
}

/** Register a separate constructor for each tag and bind defaults to that definition. */
export function registerVueFormElement(
  element: CustomElementConstructor,
  tag: string,
  options: FormElementRegistration<object> = {},
): CustomElementConstructor {
  const existing = customElements.get(tag);
  if (existing) return existing;

  // Vue owns reflection and pre-upgrade property replay in _resolveProps. Apply defaults
  // through the same property hooks so that the component and DOM property stay in sync.
  const Base = element as unknown as VueFormConstructor;
  const { props } = Base.def;
  const keys = new Set(Array.isArray(props) ? props : Object.keys(props ?? {}));
  const defaults = new Map<string, unknown>(Object.entries(copyDefaults(options.defaults ?? {})));
  const attributes = new Map<string, string>();
  for (const name of defaults.keys()) {
    if (!keys.has(name)) throw new TypeError(`Unknown form property in defaults: ${name}`);
    attributes.set(name.replace(/\B([A-Z])/g, '-$1').toLowerCase(), name);
  }

  class RegisteredFormElement extends Base {
    constructor() {
      super(copyDefaults(Object.fromEntries(defaults)));
    }

    adoptedCallback() {
      this.dispatchEvent(new Event('jsonforms:document-change'));
    }

    override _setProp(key: string, value: unknown, reflect = true, update = false) {
      if (value !== undefined || !defaults.has(key)) {
        super._setProp(key, value, reflect, update);
        return;
      }
      if (reflect) super._setProp(key, undefined, true, false);
      super._setProp(key, copyDefaults(defaults.get(key)), false, update);
    }

    override _setAttr(name: string) {
      const key = attributes.get(name);
      if (key && !this.hasAttribute(name)) {
        this._setProp(key, undefined, false, true);
      } else {
        super._setAttr(name);
      }
    }
  }

  for (const name of defaults.keys()) {
    Object.defineProperty(RegisteredFormElement.prototype, name, {
      configurable: true,
      get(this: VueFormElement) {
        return this._getProp(name);
      },
      set(this: VueFormElement, value: unknown) {
        this._setProp(name, value, true, true);
      },
    });
  }
  customElements.define(tag, RegisteredFormElement);
  return RegisteredFormElement;
}

import type { ColDef, IHeaderParams } from 'ag-grid-community';

type RequiredHeaderParams = IHeaderParams & { jsonformsRequired: boolean };

class RequiredColumnHeader {
  private element!: HTMLElement;
  private label!: Text;
  private marker!: HTMLElement;

  init(params: RequiredHeaderParams) {
    const document = params.eGridHeader.ownerDocument;
    this.element = document.createElement('span');
    this.label = document.createTextNode(params.displayName);
    this.marker = document.createElement('span');
    this.marker.setAttribute('aria-hidden', 'true');
    this.marker.setAttribute('data-jsonforms-required-column', '');
    this.marker.textContent = ' *';
    this.marker.style.color = 'var(--ag-invalid-color, currentColor)';
    this.element.append(this.label);
    this.refresh(params);
  }

  getGui() {
    return this.element;
  }

  refresh(params: RequiredHeaderParams) {
    this.label.data = params.displayName;
    if (params.jsonformsRequired) this.element.append(this.marker);
    else this.marker.remove();
    return true;
  }
}

export function requiredColumnHeader(
  column: ColDef,
  defaults: ColDef,
  required: boolean,
): Partial<ColDef> {
  if (column.headerComponent || defaults.headerComponent) return {};
  const inherited = defaults.headerComponentParams;
  const local = column.headerComponentParams;
  if (typeof inherited === 'function' || typeof local === 'function') return {};
  const params = { ...inherited, ...local };
  if (params.innerHeaderComponent || params.template) return {};
  return {
    headerComponentParams: {
      ...params,
      innerHeaderComponent: RequiredColumnHeader,
      innerHeaderComponentParams: {
        ...params.innerHeaderComponentParams,
        jsonformsRequired: required,
      },
    },
  };
}

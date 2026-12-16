import type { ControlElement, JsonSchema, Layout } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/array-detail-modes/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/array-detail-modes/uischema.json';
import registry from '@chobantonov/jsonforms-extended-spec/examples/array-detail-modes/uischemas.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/array-detail-modes/data.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/array-detail-modes/translations.json';
import { createLocalizedExample } from '../definitions';

const uischemas = registry.map(({ match, uischema }) => ({
  match,
  uischema: { ...uischema, i18n: 'detailExample.registeredName' },
}));

const localizeDetail = (control: ControlElement, index: number): ControlElement => {
  const i18n = `arrayDetail.${index}`;
  const detail = control.options?.detail;
  if (typeof detail !== 'object') return { ...control, i18n };
  const detailKeys = ['arrayDetail.inlineNote', 'arrayDetail.inlineName'];
  return {
    ...control,
    i18n,
    options: {
      ...control.options,
      detail: {
        ...detail,
        elements: (detail as Layout).elements.map((element, index) => ({
          ...element,
          i18n: detailKeys[index],
        })),
      },
    },
  };
};

export const createSpecArrayDetailModes = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-array-detail-modes',
      label: 'Spec · Array Detail Modes',
      schema: schema as JsonSchema,
      uischema: {
        ...uischema,
        elements: (uischema.elements as ControlElement[]).map(localizeDetail),
      },
      uischemas,
      data,
    },
    translations,
    getLocale,
  );

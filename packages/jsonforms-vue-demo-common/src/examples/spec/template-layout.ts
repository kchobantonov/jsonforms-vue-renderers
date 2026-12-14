import type { Categorization, JsonSchema, Layout } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/template-layout/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/template-layout/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/template-layout/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/template-layout/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/template-layout/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecTemplateLayout = (getLocale: () => string) => {
  const source = uischema as Layout;
  const elements = source.elements.map((element) =>
    element.type === 'Categorization'
      ? {
          ...element,
          elements: (element as Categorization).elements.filter(
            (category) =>
              'name' in category && (category.name === 'ractive' || category.name === 'resolution'),
          ),
        }
      : element,
  );
  return createLocalizedExample(
    {
      name: 'spec-template-layout',
      label: 'Spec · Template Languages',
      schema: schema as JsonSchema,
      uischema: { ...source, elements },
      data,
      config,
    },
    translations,
    getLocale,
  );
};

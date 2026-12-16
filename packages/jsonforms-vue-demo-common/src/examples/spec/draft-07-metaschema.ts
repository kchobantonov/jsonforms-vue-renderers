import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/draft-07-metaschema/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/draft-07-metaschema/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/draft-07-metaschema/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/draft-07-metaschema/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/draft-07-metaschema/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecDraft07Metaschema = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-draft-07-metaschema',
      label: 'Spec · Draft-07 metaschema',
      schema: schema as unknown as JsonSchema,
      uischema: {
        ...uischema,
        elements: uischema.elements.map((element, index) => ({
          ...element,
          i18n: `specDraft07Metaschema.ui.elements.${index}`,
        })),
      } as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );

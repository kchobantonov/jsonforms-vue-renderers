import type { JsonSchema, JsonSchema7, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/editor-details/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/editor-details/uischema.json';
import registry from '@chobantonov/jsonforms-extended-spec/examples/editor-details/uischemas.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/editor-details/data.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/editor-details/translations.json';
import { createLocalizedExample } from '../definitions.js';

const uischemas = registry.map(({ match, uischema }) => ({
  match,
  uischema: { ...uischema, i18n: 'detailExample.registeredName' },
}));

function localizedSchema(schema: JsonSchema): JsonSchema7 {
  const result = { ...schema } as JsonSchema7;
  if (schema.properties) {
    result.properties = Object.fromEntries(
      Object.entries(schema.properties).map(([key, property]) => [
        key,
        { ...localizedSchema(property), i18n: `detailExample.${key}` },
      ]),
    );
  }
  if (schema.items && !Array.isArray(schema.items)) result.items = localizedSchema(schema.items);
  return result;
}

export const createSpecEditorDetails = (getLocale: () => string) => {
  const [object, mixed, rows] = uischema.elements;
  const detail = mixed.options['object-detail']!;
  const stringDetail = mixed.options['string-detail']!;
  const localized = {
    ...uischema,
    elements: [
      { ...object, i18n: 'editorDetail.object' },
      {
        ...mixed,
        i18n: 'editorDetail.mixed',
        options: {
          ...mixed.options,
          'object-detail': { ...detail, i18n: 'editorDetail.note' },
          'string-detail': {
            ...stringDetail,
            elements: [
              { ...stringDetail.elements[0], i18n: 'editorDetail.string' },
              ...stringDetail.elements.slice(1),
            ],
          },
        },
      },
      rows,
    ],
  };
  return createLocalizedExample(
    {
      name: 'spec-editor-details',
      label: 'Spec · Editor details',
      schema: localizedSchema(schema as JsonSchema),
      uischema: localized as UISchemaElement,
      uischemas,
      data,
    },
    translations,
    getLocale,
  );
};

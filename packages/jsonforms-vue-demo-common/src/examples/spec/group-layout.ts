import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/group-layout/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/group-layout/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/group-layout/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/group-layout/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/group-layout/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecGroupLayout = (
  getLocale: () => string,
  setLocale?: (locale: 'en' | 'bg') => void,
) =>
  createLocalizedExample(
    {
      name: 'spec-group-layout',
      label: 'Spec · Group Layout',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
      onHandleAction: ({ action, params }) => {
        if (action !== 'setLocale') return;
        const locale = params.locale;
        if (locale === 'en' || locale === 'bg') setLocale?.(locale);
      },
    },
    translations,
    getLocale,
  );

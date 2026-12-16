import type { ButtonElement } from '@chobantonov/jsonforms-vue-extended-renderers';
import config from '@chobantonov/jsonforms-extended-spec/examples/button-actions/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/button-actions/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/button-actions/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/button-actions/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/button-actions/uischema.json';
import type { Category, JsonSchema } from '@jsonforms/core';
import { createLocalizedExample } from '../definitions';

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 800));
const log = (label: string, value?: unknown) => console.log(`[button-actions] ${label}`, value);

const nativeScripts = [
  {
    type: 'Button',
    label: 'Arrow function',
    i18n: 'nativeArrow',
    params: { tier: 'express' },
    script: (event) => log('arrow', event.params),
  },
  {
    type: 'Button',
    label: 'Classic function',
    i18n: 'nativeClassic',
    params: { tier: 'standard' },
    script() {
      log('classic', this.params);
    },
  },
  {
    type: 'Button',
    label: 'Async function',
    i18n: 'nativeAsync',
    async script() {
      await wait();
      log('async script finished');
    },
  },
] satisfies ButtonElement[];

const typescript: Category = {
  type: 'Category',
  label: 'TypeScript',
  i18n: 'typescriptTab',
  elements: [{ type: 'Label', i18n: 'typescript' }, ...nativeScripts],
};

export const createSpecButtonActions = (
  getLocale: () => string,
  setLocale?: (locale: 'en' | 'bg') => void,
) =>
  createLocalizedExample(
    {
      name: 'spec-button-actions',
      label: 'Spec · Button Actions',
      schema: schema as JsonSchema,
      uischema: {
        ...uischema,
        elements: uischema.elements.map((element) =>
          element.type === 'Categorization' && element.elements
            ? {
                ...element,
                elements: [
                  ...element.elements.map((category) => ({
                    ...category,
                    elements: category.elements.map((child) =>
                      'script' in child && typeof child.script === 'string'
                        ? {
                            ...child,
                            script: child.script.replace(
                              'this.context.core.data',
                              'this.context.data',
                            ),
                          }
                        : child,
                    ),
                  })),
                  typescript,
                ],
              }
            : element,
        ),
      },
      data,
      config,
      onHandleAction: (event) => {
        event.callback = async ({ action, params, context }) => {
          switch (action) {
            case 'setLocale':
              if (params.locale === 'en' || params.locale === 'bg') setLocale?.(params.locale);
              break;
            case 'reset':
              context.data = { ...data };
              break;
            case 'discard':
              context.data = { ...context.data, fullName: '' };
              break;
            case 'slowExample':
              await wait();
              log('slow action finished', context.data);
              break;
            default:
              log(action || '(empty action)', context.data);
          }
        };
      },
    },
    translations,
    getLocale,
  );

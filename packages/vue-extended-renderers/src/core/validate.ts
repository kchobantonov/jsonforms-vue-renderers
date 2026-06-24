import type { JsonFormsI18nState } from '@jsonforms/core';
import type { Ajv } from 'ajv';
import ajvErrors from 'ajv-errors';
import { markRaw, type ComputedRef, type Ref } from 'vue';
import { ajvTranslations } from '../i18n/ajv-i18n';
import { ajvKeywords } from './keywords';

export const enhanceAjv = (
  ajv: Ajv,
  i18n?:
    | Ref<JsonFormsI18nState | undefined>
    | ComputedRef<JsonFormsI18nState | undefined>,
): Ajv => {
  ajvKeywords(ajv);
  ajvErrors(ajv);
  ajvTranslations(ajv, { i18n });

  return markRaw(ajv);
};


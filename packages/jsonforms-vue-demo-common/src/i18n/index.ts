import { type Translator } from '@jsonforms/core';
import { createTranslator as createCatalogTranslator } from '@chobantonov/jsonforms-vue-extended-renderers/i18n';

const collectionMessagesBg = {
  'collection.pagination': 'Страници',
  'collection.pageSize': 'Елементи на страница',
  'collection.previous': 'Предишна страница',
  'collection.next': 'Следваща страница',
  'collection.page': 'Страница ${current} от ${pages}',
  'collection.errorPage': 'Страница ${page} — грешки: ${count}',
  'collection.addedHidden': 'Новият елемент е скрит от текущия филтър.',
  'collection.clearFilters': 'Изчистване на филтрите',
};

export const createTranslator = (
  locale: string,
  translations?: Record<string, unknown>,
): Translator =>
  createCatalogTranslator(
    locale,
    translations,
    /^bg(?:[-_]|$)/i.test(locale) ? collectionMessagesBg : undefined,
  );

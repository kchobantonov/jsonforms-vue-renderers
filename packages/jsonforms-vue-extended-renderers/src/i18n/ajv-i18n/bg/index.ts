import type { ErrorObject } from 'ajv';
import type { Localize } from 'ajv-i18n/localize/types';

type Params = ErrorObject['params'];
type Message = string | ((params: Params) => string);

const fallback = (keyword: string) =>
  `трябва да премине валидацията на ключовата дума "${keyword}"`;
const plural = (count: unknown, noun: string, suffix: string) =>
  count != 1 ? noun + suffix : noun;
const maximumItems = ({ limit }: Params) =>
  `не трябва да има повече от ${limit} ${plural(limit, 'елемент', 'а')}`;
const comparison = ({ comparison, limit }: Params) => `трябва да бъде ${comparison} ${limit}`;
const dependencies = ({ depsCount, deps, property }: Params) =>
  `трябва да има ${plural(depsCount, 'поле', 'та')} ${deps} когато полето ${property} е налично`;

function discriminator({ error, tag }: Params) {
  if (error === 'tag') return `полето "${tag}" трябва да бъде низ`;
  if (error === 'mapping') return `стойноста на полето "${tag}" трябва да бъде в oneOf`;
  return fallback('discriminator');
}

const messages: Record<string, Message> = {
  additionalItems: maximumItems,
  items: maximumItems,
  additionalProperties: 'не трябва да има допълнителни полета',
  anyOf: 'трябва да съответства на схема в "anyOf"',
  const: 'трябва да бъде равно на константа',
  contains: 'трябва да съдържа валиден елемент',
  dependencies,
  dependentRequired: dependencies,
  discriminator,
  enum: 'трябва да бъде равно на едно от разрешените стойности',
  'false schema': 'схемата е равна на false',
  format: ({ format }) => `трябва да съответства на формата "${format}"`,
  formatMaximum: comparison,
  formatExclusiveMaximum: comparison,
  formatMinimum: comparison,
  formatExclusiveMinimum: comparison,
  if: ({ failingKeyword }) => `трябва да съответства на схемата "${failingKeyword}"`,
  maximum: comparison,
  exclusiveMaximum: comparison,
  maxItems: maximumItems,
  maxLength: ({ limit }) =>
    `не трябва да бъде по-дълго от ${limit} ${plural(limit, 'символ', 'а')}`,
  maxProperties: ({ limit }) =>
    `не трябва да има повече от ${limit} ${plural(limit, 'поле', 'та')}`,
  minimum: comparison,
  exclusiveMinimum: comparison,
  minItems: ({ limit }) => `не трябва да има по-малко от ${limit} ${plural(limit, 'елемент', 'а')}`,
  minLength: ({ limit }) => `не трябва да бъде по-късо от ${limit} ${plural(limit, 'символ', 'а')}`,
  minProperties: ({ limit }) =>
    `не трябва да има по-малко от ${limit} ${plural(limit, 'поле', 'та')}`,
  multipleOf: ({ multipleOf }) => `трябва да бъде кратно на ${multipleOf}`,
  not: 'не трябва да бъде валидно съгласно схемата в "not"',
  oneOf: 'трябва да съответства точно на една схема в "oneOf"',
  pattern: ({ pattern }) => `трябва да съответства на шаблон "${pattern}"`,
  patternRequired: ({ missingPattern }) =>
    `трябва да има поле, което съответства на шаблон "${missingPattern}"`,
  propertyNames: 'името на полето е невалидно',
  required: ({ missingProperty }) => `трябва да има задължително поле ${missingProperty}`,
  type: ({ type }) => `трябва да бъде ${type}`,
  unevaluatedItems: maximumItems,
  unevaluatedProperties: 'не трябва да има непроверени полета',
  uniqueItems: ({ j, i }) =>
    `не трябва да има дублиращи се елементи (елементи ## ${j} и ${i} са идентични)`,
};

export const localize_bg: Localize = (errors) => {
  for (const error of errors ?? []) {
    const message = Object.prototype.hasOwnProperty.call(messages, error.keyword)
      ? messages[error.keyword]
      : undefined;
    error.message =
      typeof message === 'function' ? message(error.params) : (message ?? fallback(error.keyword));
  }
};

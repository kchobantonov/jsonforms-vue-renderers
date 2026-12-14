import {
  composePaths,
  encode,
  enumToEnumOptionMapper,
  getFirstPrimitiveProp,
  getI18nKeyPrefix,
  oneOfToEnumOptionMapper,
  Resolve,
  type JsonSchema,
  type Translator,
  type UISchemaElement,
} from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import isEqual from 'lodash/isEqual';
import { computed, type Ref } from 'vue';

interface ArrayLabelControl {
  schema: JsonSchema;
  rootSchema?: JsonSchema;
  uischema: UISchemaElement;
  path?: string;
  data: unknown;
}

function resolveLabelSchema(schema: JsonSchema, scope: string, root: JsonSchema) {
  try {
    const resolved = Resolve.schema(schema, scope, root);
    return resolved && typeof resolved === 'object' ? resolved : undefined;
  } catch {
    return undefined;
  }
}

function defaultLabelPath(schema: JsonSchema, root: JsonSchema) {
  const item = resolveLabelSchema(schema, '#', root);
  const properties = Object.fromEntries(
    Object.entries(item?.properties ?? {}).map(([property, source]) => [
      property,
      resolveLabelSchema(source, '#', root) ?? source,
    ]),
  );
  return getFirstPrimitiveProp({ properties });
}

function choiceLabel(schema: JsonSchema, value: unknown, translate: Translator, dataPath: string) {
  const prefix = getI18nKeyPrefix(schema, undefined, dataPath);
  const alternative = schema.oneOf?.find(
    (branch) =>
      branch &&
      typeof branch === 'object' &&
      Object.prototype.hasOwnProperty.call(branch, 'const') &&
      isEqual(branch.const, value),
  );
  if (alternative) return oneOfToEnumOptionMapper(alternative, translate, prefix).label;
  if (schema.enum?.some((entry) => isEqual(entry, value))) {
    return enumToEnumOptionMapper(value, translate, prefix).label;
  }
}

function displayValue(value: unknown) {
  if (typeof value === 'boolean') return String(value);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return typeof value === 'string' && value.trim() ? value : undefined;
}

export function useArrayItemLabel(control: Readonly<Ref<ArrayLabelControl>>) {
  const t = useTranslator();
  const field = computed(() => {
    const { schema, rootSchema = schema, uischema } = control.value;
    const authored = uischema.options?.elementLabelProp ?? uischema.options?.childLabelProp;
    const path =
      typeof authored === 'string' && authored ? authored : defaultLabelPath(schema, rootSchema);
    if (!path) return undefined;
    const scope =
      '#/' +
      path
        .split('.')
        .map((segment) => `properties/${encode(segment)}`)
        .join('/');
    return { path, schema: resolveLabelSchema(schema, scope, rootSchema) };
  });

  return (index: number | null) => {
    if (index === null) return '';
    const { data, path = '' } = control.value;
    const labelField = field.value;
    if (labelField && Array.isArray(data)) {
      const value = Resolve.data(data[index], labelField.path);
      if (value !== undefined) {
        const translated = labelField.schema
          ? choiceLabel(
              labelField.schema,
              value,
              t.value,
              composePaths(composePaths(path, String(index)), labelField.path),
            )
          : undefined;
        const label = displayValue(translated) ?? displayValue(value);
        if (label !== undefined) return label;
      }
    }
    const item = index + 1;
    const fallback = `Item ${item}`;
    return displayValue(t.value('collection.itemLabel', fallback, { index: item })) ?? fallback;
  };
}

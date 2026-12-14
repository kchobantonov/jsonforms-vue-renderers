import type { Layout, UISchemaElement } from '@jsonforms/core';
import { useJsonForms, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed, inject, provide, reactive, watch } from 'vue';
import { getTemplateContextValue, template } from '../core/template';
import { DataProviderKey, FormContextKey, type DataProvider } from '../core/types';

interface DataProviderElement extends Layout {
  url?: string;
  elements: UISchemaElement[];
}

function withRefAlias(value: unknown): unknown {
  if (!value || typeof value !== 'object' || 'value' in value) return value;
  return Object.assign({ value }, value);
}

export function useDataProviderLayout(props: RendererProps<Layout>, legacyRefAliases = false) {
  const { layout } = useJsonFormsLayout(props);
  const jsonforms = useJsonForms();
  const context = inject(FormContextKey, undefined);
  const provider = reactive<DataProvider>({ loading: false, data: undefined, error: undefined });
  const element = computed(() => layout.value.uischema as DataProviderElement);
  const elements = computed(() => element.value.elements ?? []);
  const request = computed(() => {
    try {
      const data = jsonforms.core?.data;
      const formContext = getTemplateContextValue(context);
      const source = element.value.url;
      const url =
        source &&
        template(source, {
          imports: {
            data: legacyRefAliases ? withRefAlias(data) : data,
            context: legacyRefAliases ? withRefAlias(formContext) : formContext,
            config: layout.value.config,
          },
        })().trim();
      return { url, error: undefined };
    } catch (error) {
      return { url: undefined, error };
    }
  });

  watch(
    [() => request.value.url, () => request.value.error, () => layout.value.visible],
    async ([url, error, visible], _, cleanup) => {
      provider.error = error;
      provider.loading = !!url && visible;
      if (!url || !visible) {
        provider.data = undefined;
        return;
      }
      const controller = new AbortController();
      cleanup(() => controller.abort());
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
        const payload: unknown = await response.json();
        if (!controller.signal.aborted) provider.data = payload;
      } catch (error) {
        if (controller.signal.aborted) return;
        provider.error = error;
        provider.data = undefined;
      } finally {
        if (!controller.signal.aborted) provider.loading = false;
      }
    },
    { immediate: true },
  );

  provide(DataProviderKey, provider);
  return { layout, elements, provider };
}

export function useDataProviderOptions(
  provider: DataProvider | null,
  options: () => Record<string, unknown> | undefined,
) {
  const compile = (key: string) =>
    computed(() => {
      const source = options()?.[key];
      return typeof source === 'string' && source ? template(source) : undefined;
    });
  const valueTemplate = compile('item-value');
  const labelTemplate = compile('item-text');
  const items = computed(() => {
    const data = provider?.data;
    if (!Array.isArray(data)) return [];
    return data.map((item) => {
      const value = valueTemplate.value?.(item) ?? item?.value ?? item?.id ?? item;
      const label = labelTemplate.value?.(item) ?? item?.label ?? item?.text ?? item?.name ?? value;
      return { value: String(value), label: String(label) };
    });
  });
  const providerError = computed(() => (provider?.error ? String(provider.error) : ''));
  return { items, providerError };
}

import type { Layout, Translator, UISchemaElement } from '@jsonforms/core';
import {
  useJsonForms,
  useJsonFormsLayout,
  useTranslator,
  type RendererProps,
  type useJsonFormsControl,
} from '@jsonforms/vue';
import { computed, inject, provide, reactive, watch, type ComputedRef } from 'vue';
import {
  isControlEditable,
  isReadonlyInputDisabled,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { getTemplateContextValue, template } from '../core/template';
import { allowsScriptEvaluation } from '../core/scriptSecurity';
import { DataProviderKey, FormContextKey, type DataProvider } from '../core/types';

interface DataProviderElement extends Layout {
  url?: string;
  elements: UISchemaElement[];
}

function withRefAlias(value: unknown): unknown {
  if (!value || typeof value !== 'object' || 'value' in value) return value;
  return Object.assign({ value }, value);
}

function providerTemplatePermission(translate: Translator) {
  return translate(
    'dataProvider.templateEvaluationDisabled',
    'To use trusted data provider templates, enable jsonformsExtended.security.allowScriptEvaluation.',
  );
}

function isTemplate(source: string) {
  return source.includes('{{') || source.includes('<%');
}

function firstOptionAttribute(item: unknown, keys: readonly string[]) {
  const fields = Object(item) as Record<string, unknown>;
  for (const key of keys) {
    const value = fields[key];
    if (value != null) return value;
  }
}

const optionValueKeys = ['value', 'id'];
const optionLabelKeys = ['label', 'text', 'name'];

async function fetchProviderData(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return response.json();
}

export function useDataProviderLayout(props: RendererProps<Layout>, legacyRefAliases = false) {
  const { layout } = useJsonFormsLayout(props);
  const jsonforms = useJsonForms();
  const t = useTranslator();
  const context = inject(FormContextKey, undefined);
  const provider = reactive<DataProvider>({ loading: false, data: undefined, error: undefined });
  const element = computed(() => layout.value.uischema as DataProviderElement);
  const elements = computed(() => element.value.elements ?? []);
  const templateValue = legacyRefAliases ? withRefAlias : (value: unknown) => value;
  const request = computed<{ url?: string; error?: unknown }>(() => {
    const source = element.value.url;
    if (!layout.value.visible || typeof source !== 'string' || !source.trim()) return {};
    if (!isTemplate(source)) return { url: source.trim() };
    const { config } = layout.value;
    if (!allowsScriptEvaluation(config)) return { error: providerTemplatePermission(t.value) };
    try {
      const data = jsonforms.core?.data;
      const formContext = getTemplateContextValue(context);
      const url = template(source, {
        imports: {
          data: templateValue(data),
          context: templateValue(formContext),
          config,
        },
      })().trim();
      return { url };
    } catch {
      return {
        error: t.value('dataProvider.urlTemplateFailed', 'The data provider URL could not render.'),
      };
    }
  });

  watch(
    [() => request.value.url, () => request.value.error],
    async ([url, error], _, cleanup) => {
      provider.error = error;
      provider.loading = !!url;
      provider.data = undefined;
      if (!url) return;
      const controller = new AbortController();
      cleanup(() => controller.abort());
      try {
        const payload = await fetchProviderData(url, controller.signal);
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
  config: () => unknown = () => undefined,
) {
  const t = useTranslator();
  const optionSource = (key: string) => {
    const source = options()?.[key];
    return typeof source === 'string' && source ? source : undefined;
  };
  const compile = (source: string | undefined) =>
    source && isTemplate(source) ? template(source) : () => source;
  const choices = computed<{ items: { value: string; label: string }[]; error?: string }>(() => {
    const data = provider?.data;
    if (!Array.isArray(data)) return { items: [] };
    const sources = [optionSource('item-value'), optionSource('item-text')];
    if (!allowsScriptEvaluation(config()) && sources.some((source) => source && isTemplate(source)))
      return { items: [], error: providerTemplatePermission(t.value) };
    try {
      const [readValue, readLabel] = sources.map(compile);
      return {
        items: data.map((item) => {
          const value = readValue(item) ?? firstOptionAttribute(item, optionValueKeys) ?? item;
          const label = readLabel(item) ?? firstOptionAttribute(item, optionLabelKeys) ?? value;
          return { value: String(value), label: String(label) };
        }),
      };
    } catch {
      return {
        items: [],
        error: t.value(
          'dataProvider.optionTemplateFailed',
          'The data provider options could not render.',
        ),
      };
    }
  });
  const items = computed(() => choices.value.items);
  const providerError = computed(() =>
    provider?.error ? String(provider.error) : (choices.value.error ?? ''),
  );
  return { items, providerError };
}

export function useDataProviderChoice(
  provider: DataProvider | null,
  control: ReturnType<typeof useJsonFormsControl>['control'],
  onChange: (value: string | undefined) => void,
  clearValue: string | undefined,
  nativeDisabled: ComputedRef<boolean>,
  idlePlaceholder?: () => string | undefined,
) {
  const { items, providerError } = useDataProviderOptions(
    provider,
    () => control.value.uischema.options,
    () => control.value.config,
  );
  const disabled = computed(
    () =>
      nativeDisabled.value ||
      isReadonlyInputDisabled(control.value) ||
      (!control.value.readonly && !!provider?.loading),
  );
  const inspectable = computed(() => control.value.readonly && !disabled.value);
  const placeholder = computed(() => (provider?.loading ? 'Loading...' : idlePlaceholder?.()));
  const selectedText = computed(() => {
    const current = control.value.data;
    return (
      items.value.find(({ value }) => value === current)?.label ??
      (current == null ? '' : String(current))
    );
  });

  function choose(value: unknown) {
    if (!provider || disabled.value || !control.value.visible || !isControlEditable(control.value))
      return;
    if (value == null || value === '') onChange(clearValue);
    else if (typeof value === 'string' && items.value.some((item) => item.value === value))
      onChange(value);
  }

  return { items, providerError, disabled, inspectable, placeholder, selectedText, choose };
}

export function useDataProviderSelect(
  provider: DataProvider | null,
  widget: {
    control: ReturnType<typeof useJsonFormsControl>['control'];
    onChange: (value: string | undefined) => void;
    appliedOptions: ComputedRef<{ placeholder?: string }>;
  },
  clearValue: string | undefined,
  nativeProps: ComputedRef<{ disabled?: unknown }>,
  fallbackPlaceholder?: string,
) {
  return useDataProviderChoice(
    provider,
    widget.control,
    widget.onChange,
    clearValue,
    computed(() => nativeProps.value.disabled === true),
    () => widget.appliedOptions.value.placeholder ?? fallbackPlaceholder,
  );
}

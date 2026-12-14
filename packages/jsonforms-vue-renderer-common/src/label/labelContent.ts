import type { JsonFormsSubStates } from '@jsonforms/core';
import { shallowRef, watch, type WatchSource } from 'vue';
import type { TemplateResult } from './celTemplate';
import {
  buildNamespaceScope,
  dynamicValuesEnabled,
  hasExpressions,
  splitTemplate,
} from './interpolate';
import { escapeLabelMarkdown } from './labelInterpolation';
import { textParamSpansEnabled } from './textParamSpans';

type Evaluator = typeof import('./celTemplate');

export function useLabelEvaluator(needed: WatchSource<boolean>) {
  const evaluator = shallowRef<Evaluator>();
  const loadFailed = shallowRef(false);
  watch(
    needed,
    async (required, _previous, onCleanup) => {
      if (!required || evaluator.value) return;
      let active = true;
      onCleanup(() => (active = false));
      loadFailed.value = false;
      try {
        const module = await import('./celTemplate');
        if (active) evaluator.value = module;
      } catch {
        if (active) loadFailed.value = true;
      }
    },
    { immediate: true },
  );
  return { evaluator, loadFailed };
}

interface LabelContentOptions {
  text: string;
  options?: Record<string, any>;
  form: JsonFormsSubStates;
  config: JsonFormsSubStates['config'];
  evaluator?: Evaluator;
  item: () => unknown;
  context: () => unknown;
  trackParameters?: boolean;
}

export function resolveLabelContent({
  text,
  options,
  form,
  config,
  evaluator,
  item,
  context,
  trackParameters,
}: LabelContentOptions): TemplateResult {
  if (options?.interpolate !== true) return { text, failures: [] };

  const segments = splitTemplate(text);
  if (!evaluator || !hasExpressions(segments)) {
    return {
      text: segments.map((segment) => (segment.kind === 'literal' ? segment.text : '')).join(''),
      failures: [],
    };
  }

  const { locale, translate } = form.i18n ?? {};
  const allowed = dynamicValuesEnabled(config);
  const params = evaluator.resolveTextParams(
    options.textParams,
    buildNamespaceScope({
      data: allowed ? form.core?.data : undefined,
      locale,
      config,
      dynamicAllowed: allowed,
      get item() {
        return item();
      },
      context: allowed ? context() : undefined,
    }),
    locale,
    translate,
  );
  const markdown = config?.jsonformsExtended?.markup?.markdown;
  const escape =
    options.markup === 'markdown' && markdown?.enabled !== false
      ? (value: string, index: number, segments: ReturnType<typeof splitTemplate>) =>
          escapeLabelMarkdown(value, index, segments, markdown?.allowHtml === true)
      : undefined;
  const result = evaluator.renderTemplate(
    segments,
    params.params,
    escape,
    locale,
    translate,
    trackParameters && textParamSpansEnabled(options, config),
  );
  return { ...result, failures: [...params.failures, ...result.failures] };
}

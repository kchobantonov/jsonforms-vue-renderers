import type { JsonFormsSubStates } from '@jsonforms/core';
import { shallowRef, watch, type WatchSource } from 'vue';
import type { TemplateResult } from './celTemplate';
import {
  buildNamespaceScope,
  dynamicValuesEnabled,
  hasExpressions,
  splitTemplate,
} from './interpolate';
import { escapeLabelMarkdown, literalTemplateText } from './labelInterpolation';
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

function markdownParameterEscape(
  options: NonNullable<LabelContentOptions['options']>,
  config: LabelContentOptions['config'],
): Parameters<Evaluator['renderTemplate']>[2] {
  if (options.markup !== 'markdown') return;
  const markdown = config?.jsonformsExtended?.markup?.markdown;
  if (markdown?.enabled === false) return;
  const allowHtml = markdown?.allowHtml === true;
  return (value, index, segments) => escapeLabelMarkdown(value, index, segments, allowHtml);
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
      text: literalTemplateText(segments),
      failures: [],
    };
  }

  const { locale, translate } = form.i18n ?? {};
  const allowed = dynamicValuesEnabled(config);
  const params = evaluator.resolveTextParams(
    options.textParams,
    buildNamespaceScope({
      get data() {
        return form.core?.data;
      },
      locale,
      config,
      dynamicAllowed: allowed,
      get item() {
        return item();
      },
      get context() {
        return context();
      },
    }),
    locale,
    translate,
  );
  const result = evaluator.renderTemplate(
    segments,
    params.params,
    markdownParameterEscape(options, config),
    locale,
    translate,
    trackParameters && textParamSpansEnabled(options, config),
  );
  return { ...result, failures: [...params.failures, ...result.failures] };
}

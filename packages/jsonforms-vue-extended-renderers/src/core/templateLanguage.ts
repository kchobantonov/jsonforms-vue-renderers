export type TemplateLanguage = 'ractive' | 'vue';

type TemplateLanguageConfig = {
  defaultTemplateLang?: unknown;
  jsonformsExtended?: {
    defaultTemplateLang?: unknown;
    security?: { allowScriptEvaluation?: unknown };
  };
};

export function requestedTemplateLanguage(
  uischema: { lang?: unknown },
  config: TemplateLanguageConfig | undefined,
): unknown {
  if (uischema.lang !== undefined) return uischema.lang;
  const configured = config?.jsonformsExtended?.defaultTemplateLang;
  return configured === undefined ? config?.defaultTemplateLang : configured;
}

export function resolveTemplateLanguage(
  uischema: { lang?: unknown },
  config: TemplateLanguageConfig | undefined,
) {
  const requested = requestedTemplateLanguage(uischema, config);
  return requested === undefined ? 'ractive' : requested;
}

export function templateEngineIssue(language: unknown, config: TemplateLanguageConfig | undefined) {
  if (language !== 'ractive' && language !== 'vue') return 'template.unsupportedLanguage';
  if (!allowsScriptEvaluation(config)) return 'template.evaluationDisabled';
}

export function templateLanguageLabel(language: unknown) {
  return typeof language === 'object' && language !== null ? 'invalid value' : String(language);
}
import { allowsScriptEvaluation } from './scriptSecurity';

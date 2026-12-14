import { expect, it } from 'vitest';
import { langIs } from '../src/core/types';
import { resolveTemplateLanguage, templateEngineIssue } from '../src/core/templateLanguage';

it('prefers an explicit language, then the namespaced host default', () => {
  const config = {
    defaultTemplateLang: 'ractive',
    jsonformsExtended: { defaultTemplateLang: 'vue' },
  };
  expect(resolveTemplateLanguage({ lang: 'ractive' }, config)).toBe('ractive');
  expect(resolveTemplateLanguage({}, config)).toBe('vue');
  expect(resolveTemplateLanguage({}, { defaultTemplateLang: 'vue' })).toBe('vue');
  expect(resolveTemplateLanguage({}, undefined)).toBe('ractive');

  const layout = { type: 'TemplateLayout' };
  const context = { rootSchema: {}, config };
  expect(langIs('vue')(layout, {}, context)).toBe(true);
  expect(langIs('ractive', { matchMissingDefault: true })(layout, {}, context)).toBe(false);
  expect(
    langIs('ractive', { matchMissingDefault: true })(layout, {}, { rootSchema: {}, config: {} }),
  ).toBe(true);
});

it('keeps unsupported languages separate from the script permission', () => {
  const trusted = { jsonformsExtended: { security: { allowScriptEvaluation: true } } };
  expect(templateEngineIssue(resolveTemplateLanguage({ lang: 'jsx' }, trusted), trusted)).toBe(
    'template.unsupportedLanguage',
  );
  expect(templateEngineIssue(resolveTemplateLanguage({ lang: '' }, trusted), trusted)).toBe(
    'template.unsupportedLanguage',
  );
  expect(templateEngineIssue(resolveTemplateLanguage({ lang: null }, trusted), trusted)).toBe(
    'template.unsupportedLanguage',
  );
  expect(templateEngineIssue('vue', undefined)).toBe('template.evaluationDisabled');
  expect(
    templateEngineIssue('ractive', {
      jsonformsExtended: { security: { allowScriptEvaluation: 'true' } },
    }),
  ).toBe('template.evaluationDisabled');
  expect(templateEngineIssue('vue', trusted)).toBeUndefined();
  expect(templateEngineIssue('ractive', trusted)).toBeUndefined();
});

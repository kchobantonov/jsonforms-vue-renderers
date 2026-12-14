---
'@chobantonov/jsonforms-vue-extended-renderers': major
'@chobantonov/jsonforms-vue-antdv-extended-renderers': major
'@chobantonov/jsonforms-vue-shadcn-extended-renderers': major
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': major
---

Resolve TemplateLayout languages from the authored language, the form default, and the portable Ractive fallback. Report unsupported languages, disabled evaluation, and Vue compiler failures separately. Executable Ractive and Vue layouts require the host to set `config.jsonformsExtended.security.allowScriptEvaluation` to true for trusted templates.

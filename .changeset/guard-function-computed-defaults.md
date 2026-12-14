---
'@chobantonov/jsonforms-vue-extended-renderers': major
'@chobantonov/jsonforms-vue-antdv-webcomponent': major
'@chobantonov/jsonforms-vue-shadcn-webcomponent': major
'@chobantonov/jsonforms-vue-vuetify-webcomponent': major
---

Require the form's `config.jsonformsExtended.security.allowScriptEvaluation` opt-in for the `dynamicDefaults` function provider. Check permission before compiling and before each use of a cached provider. Direct Vue hosts can pass `withValidatorPolicy` as middleware. Date, time, query, and other non-script defaults remain available without the opt-in.

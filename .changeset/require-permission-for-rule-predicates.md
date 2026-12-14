---
'@chobantonov/jsonforms-vue-extended-renderers': major
'@chobantonov/jsonforms-vue-antdv-webcomponent': major
'@chobantonov/jsonforms-vue-shadcn-webcomponent': major
'@chobantonov/jsonforms-vue-vuetify-webcomponent': major
---

Require `config.jsonformsExtended.security.allowScriptEvaluation: true` for trusted serialized `condition.validate` predicates. Support them in composed rules and registered or inline details, and keep guarded actions disabled when permission is absent or evaluation fails. Application-provided function predicates retain their existing behavior.

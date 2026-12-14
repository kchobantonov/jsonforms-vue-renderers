---
'@chobantonov/jsonforms-vue-extended-renderers': major
---

Resolve the current-form `/#` rule reference in a private context that preserves authored schema IDs and host formats, keywords, and external references. Forms sharing Ajv keep independent rule caches and do not change the host's `/` registration. Direct hosts using `withConditionalFields` no longer need to register a global form alias.

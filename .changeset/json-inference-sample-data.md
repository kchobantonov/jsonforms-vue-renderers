---
'@chobantonov/jsonforms-vue-extended-renderers': patch
---

Infer schemas from replacement data when the host omits its schema. Keep explicit empty and boolean schemas in place. Infer mixed arrays with alternatives that accept the sample values even when item shapes overlap, and render unrestricted values with the mixed editor.

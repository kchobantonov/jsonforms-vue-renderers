---
'@chobantonov/jsonforms-vue-extended-renderers': patch
---

Resolve translation keys through regional, language, and English catalogs.
Substitute validation parameters such as `{limit}` from JSON Forms' AJV error
context. Catalog placeholders accept scalar values and dotted paths, including
the existing `${name}` spelling.

If a catalog used JavaScript expressions inside placeholders, supply the
computed value in the translation context and reference it by name.

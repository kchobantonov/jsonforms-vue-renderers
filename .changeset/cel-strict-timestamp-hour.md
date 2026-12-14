---
'@chobantonov/jsonforms-vue-extended-renderers': patch
---

Treat hour 24 in RFC 3339 date-time expressions as an interpolation error instead of displaying the following day's midnight.

Allow declared Label parameters such as `optional` to coexist with CEL built-ins so they no longer block the rest of the Label's substitutions.

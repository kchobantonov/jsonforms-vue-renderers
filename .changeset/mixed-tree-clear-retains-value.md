---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Keep dynamic property keys and array positions when their editors clear a selected mixed-tree value. Empty strings and false booleans are valid clear values. Empty numeric input remains a draft until it can be committed. Deleting a key or array item remains a separate tree action.

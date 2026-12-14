---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-antdv-extended-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-extended-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Resolve queued text edits before running a Button action and keep unresolved
numeric input local until it is corrected. Cancel queued writes when the
editor is disposed, changes target, or loses permission to edit.

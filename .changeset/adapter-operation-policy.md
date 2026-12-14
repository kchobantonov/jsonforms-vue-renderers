---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-extended-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-extended-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Require explicit permission for inline Button scripts. Buttons without an action or script dispatch their stable name, or an empty action name for unnamed buttons. Report denied scripts as `script.evaluationDisabled` and report conflicting declarations as `button.actionAndScript`. Apply `options.fullWidth` within the Button's existing layout cell. Vuetify AG Grid bulk deletion uses the configured confirmation policy.

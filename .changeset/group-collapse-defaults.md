---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Honor component and form-wide collapse defaults for Groups. Share the option precedence and invalid-value diagnostic with accordion, array, and mixed-value renderers. Preserve manual expansion until the effective collapse option changes. Support Space on Ant Design Vue Group headers.

Render one Vuetify disclosure button per Group. Use the Group title as its accessible name and keep the data indicator as a separate status.

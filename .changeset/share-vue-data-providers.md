---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-extended-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-extended-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Use one `DataProvider` renderer across the Vue families. Refresh remote choices when the URL changes, cancel superseded requests, and show request failures without clearing the selected form value. Update the Vuetify select bindings so choosing and clearing a value updates the form.

---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-webcomponent': patch
'@chobantonov/jsonforms-vue-shadcn-webcomponent': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-webcomponent': patch
---

Use the browser CSS parser to register custom Web Component fonts in the owning document. Preserve form-local selectors, handle supported stylesheet imports, and retain custom faces while another mounted form still uses them.

Resolve nested font stylesheet imports with cycle protection and preserve custom font precedence when bundled fonts finish loading later.

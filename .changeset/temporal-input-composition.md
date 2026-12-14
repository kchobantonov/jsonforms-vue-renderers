---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Keep unfinished composition local in shadcn-vue temporal text inputs and
Vuetify's unmasked date control and date cells. Finish parsing when composition
ends. Preserve invalid unmasked drafts for correction and stop form actions
from reading an unfinished edit.

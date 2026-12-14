---
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Keep incomplete numeric edits local, detect precision loss, and apply numeric
bounds without clamping. Add consistent decimal stepping and focus-preserving
clear actions for Ant Design Vue, shadcn-vue, and Vuetify, including editable
table cells. Preserve the selected Integer or Number editor when switching
between those two types, and show feedback for incompatible values. Keep the
upstream Vuetify slider for eligible sliders.

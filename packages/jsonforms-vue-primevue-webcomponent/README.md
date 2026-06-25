# @chobantonov/jsonforms-vue-primevue-webcomponent

Self-registering PrimeVue web component for JSON Forms.

- Custom element tag: `jsonforms-vue-primevue`
- Bundle file: `jsonforms-vue-primevue.js`

```html
<script type="module" src="./dist/jsonforms-vue-primevue.js"></script>

<jsonforms-vue-primevue
  schema='{"type":"object","properties":{"name":{"type":"string"}}}'
  uischema='{"type":"Control","scope":"#/properties/name"}'
  data='{"name":"Ada"}'
  mode="system"
></jsonforms-vue-primevue>
```

Object-valued inputs can also be assigned as JavaScript properties. The element
emits composed `change` and `handle-action` custom events.

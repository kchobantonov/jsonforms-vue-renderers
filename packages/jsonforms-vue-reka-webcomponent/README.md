# @chobantonov/jsonforms-vue-reka-webcomponent

Self-registering Reka UI web component for JSON Forms.

- Custom element tag: `jsonforms-vue-reka`
- Bundle file: `jsonforms-vue-reka.js`

```html
<script type="module" src="./dist/jsonforms-vue-reka.js"></script>

<jsonforms-vue-reka
  schema='{"type":"object","properties":{"name":{"type":"string"}}}'
  uischema='{"type":"Control","scope":"#/properties/name"}'
  data='{"name":"Ada"}'
  mode="system"
></jsonforms-vue-reka>
```

Object-valued inputs can also be assigned as JavaScript properties. The element
emits composed `change` and `handle-action` custom events.

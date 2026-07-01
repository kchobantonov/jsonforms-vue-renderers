# @chobantonov/jsonforms-vue-ark-webcomponent

Self-registering Ark UI web component for JSON Forms.

- Custom element tag: `jsonforms-vue-ark`
- Bundle file: `jsonforms-vue-ark.js`

```html
<script type="module" src="./dist/jsonforms-vue-ark.js"></script>

<jsonforms-vue-ark
  schema='{"type":"object","properties":{"name":{"type":"string"}}}'
  uischema='{"type":"Control","scope":"#/properties/name"}'
  data='{"name":"Ada"}'
  mode="system"
></jsonforms-vue-ark>
```

Object-valued inputs can also be assigned as JavaScript properties. The element
emits composed `change` and `handle-action` custom events.

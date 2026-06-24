# JSON Forms Vue PrimeVue Renderers

PrimeVue 4 renderer set for Vue 3 and JSON Forms `^3.8.0`.

```ts
import { JsonForms } from '@jsonforms/vue';
import { primeVueRenderers } from '@chobantonov/jsonforms-vue-primevue-renderers';
```

`primeVueRenderers` contains the standard controls and layouts.
`extendedPrimeVueRenderers` also includes JSON Forms-style autocomplete enum
controls.

UI schema options can pass component props under `options.primevue`, for
example:

```json
{
  "type": "Control",
  "scope": "#/properties/name",
  "options": {
    "primevue": {
      "InputText": {
        "variant": "filled"
      }
    }
  }
}
```

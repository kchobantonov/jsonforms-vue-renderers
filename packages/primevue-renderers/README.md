# JSON Forms Vue PrimeVue Renderers

PrimeVue 4 renderer set for Vue 3 and JSON Forms `^3.8.0`.

```ts
import { JsonForms } from '@jsonforms/vue';
import {
  primeVueExtendedRenderers,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
```

`primeVueRenderers` contains the standard controls and layouts.
`primeVueExtendedRenderers` also includes autocomplete, file, duration, null,
button, splitter, template, and slot renderers.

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

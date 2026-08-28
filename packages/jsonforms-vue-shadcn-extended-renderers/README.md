# @chobantonov/jsonforms-vue-shadcn-extended-renderers

Optional advanced shadcn-vue renderers for JSON Forms.

The consuming application must provide the Shadcn components required by the base renderer set,
plus `alert` and `label`. Follow the component installation and
`@jsonforms-vue-shadcn-ui/*` alias setup in the
[`@chobantonov/jsonforms-vue-shadcn-renderers` README](../jsonforms-vue-shadcn-renderers/README.md).

```ts
import { shadcnRenderers } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { shadcnExtendedRenderers } from '@chobantonov/jsonforms-vue-shadcn-extended-renderers';
import '@chobantonov/jsonforms-vue-shadcn-renderers/lib/jsonforms-vue-shadcn.css';
import '@chobantonov/jsonforms-vue-shadcn-extended-renderers/lib/jsonforms-vue-shadcn-extended-renderers.css';

const renderers = [...shadcnRenderers, ...shadcnExtendedRenderers];
```

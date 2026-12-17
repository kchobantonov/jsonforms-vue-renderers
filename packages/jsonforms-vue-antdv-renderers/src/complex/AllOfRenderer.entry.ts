import { createAllOfRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
import { recursiveObjectButton } from './ObjectRenderer.entry';

export const allOfRendererEntry = createAllOfRendererEntry(recursiveObjectButton);
export { allOfRendererEntry as entry };

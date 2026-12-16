export { default as CategorizationRenderer } from './CategorizationRenderer.vue';
export { default as CategorizationAccordionRenderer } from './CategorizationAccordionRenderer.vue';
export { default as CategorizationStepperRenderer } from './CategorizationStepperRenderer.vue';
export { default as GroupRenderer } from './GroupRenderer.vue';
export { default as HorizontalLayoutRenderer } from './HorizontalLayoutRenderer.vue';
export { default as VerticalLayoutRenderer } from './VerticalLayoutRenderer.vue';
export { default as ArrayLayoutRenderer } from './ArrayLayoutRenderer.vue';

import { createRecursiveTreeRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayLayoutRenderer from './ArrayLayoutRenderer.vue';
import RecursiveTreeNavigation from './components/RecursiveTreeNavigation.vue';
import { arrayLayoutRendererEntry } from './ArrayLayoutRenderer.entry';
import { categorizationRendererEntry } from './CategorizationRenderer.entry';
import { categorizationAccordionRendererEntry } from './CategorizationAccordionRenderer.entry';
import { categorizationStepperRendererEntry } from './CategorizationStepperRenderer.entry';
import { groupRendererEntry } from './GroupRenderer.entry';
import { horizontalLayoutRendererEntry } from './HorizontalLayoutRenderer.entry';
import { layoutRendererEntry } from './layoutRenderer.entry';
import { verticalLayoutRendererEntry } from './VerticalLayoutRenderer.entry';

export const layoutRenderers = [
  createRecursiveTreeRendererEntry(ArrayLayoutRenderer, {
    tree: RecursiveTreeNavigation,
    removeDialog: CollectionRemoveDialog,
    button: Button,
    buttonProps: {
      action: { type: 'button', variant: 'ghost', size: 'sm' },
      link: { type: 'button', variant: 'link', size: 'sm' },
      danger: { type: 'button', variant: 'destructive', size: 'sm' },
      submit: { type: 'submit', size: 'sm' },
    },
    input: Input,
  }),
  arrayLayoutRendererEntry,
  categorizationStepperRendererEntry,
  categorizationRendererEntry,
  categorizationAccordionRendererEntry,
  groupRendererEntry,
  horizontalLayoutRendererEntry,
  verticalLayoutRendererEntry,
  layoutRendererEntry,
];

export {
  arrayLayoutRendererEntry,
  categorizationRendererEntry,
  categorizationAccordionRendererEntry,
  categorizationStepperRendererEntry,
  groupRendererEntry,
  horizontalLayoutRendererEntry,
  layoutRendererEntry,
  verticalLayoutRendererEntry,
};

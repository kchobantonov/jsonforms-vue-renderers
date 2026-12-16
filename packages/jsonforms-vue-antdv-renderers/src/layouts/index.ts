export { default as CategorizationRenderer } from './CategorizationRenderer.vue';
export { default as CategorizationAccordionRenderer } from './CategorizationAccordionRenderer.vue';
export { default as CategorizationStepperRenderer } from './CategorizationStepperRenderer.vue';
export { default as GroupRenderer } from './GroupRenderer.vue';
export { default as HorizontalLayoutRenderer } from './HorizontalLayoutRenderer.vue';
export { default as VerticalLayoutRenderer } from './VerticalLayoutRenderer.vue';
export { default as ArrayLayoutRenderer } from './ArrayLayoutRenderer.vue';

import { createRecursiveTreeRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button, Input } from 'ant-design-vue';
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
      action: { type: 'text', size: 'small' },
      link: { type: 'link', size: 'small' },
      danger: { type: 'text', size: 'small', danger: true },
      submit: { type: 'primary', size: 'small', htmlType: 'submit' },
    },
    input: Input,
    inputModel: 'value',
    inputProps: { size: 'small' },
  }),
  arrayLayoutRendererEntry,
  layoutRendererEntry,
  verticalLayoutRendererEntry,
  horizontalLayoutRendererEntry,
  groupRendererEntry,
  categorizationRendererEntry,
  categorizationAccordionRendererEntry,
  categorizationStepperRendererEntry,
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

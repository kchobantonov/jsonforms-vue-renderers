import CollectionPager from '../components/CollectionPager.vue';
import {
  SharedTemplateRenderer as TemplateRenderer,
  SharedSlotRenderer as SlotRenderer,
  unsupportedTemplateLayoutEntry,
  isMixedItemArray,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { categorizationAccordionTester } from '@chobantonov/jsonforms-vue-renderer-common';
import {
  and,
  categorizationHasCategory,
  isCategorization,
  isObjectArray,
  isObjectArrayWithNesting,
  not,
  optionIs,
  or,
  rankWith,
  uiTypeIs,
} from '@jsonforms/core';
import {
  dateControlRendererEntry,
  dateTimeControlRendererEntry,
  extendedVuetifyRenderers,
  mixedRendererEntry,
  stringMaskControlRendererEntry,
  timeControlRendererEntry,
} from '@jsonforms/vue-vuetify';
import { VBtn, VTextField } from 'vuetify/components';
import GroupRenderer from './GroupRenderer.vue';
import VuetifyHorizontalColumnsRenderer from './HorizontalColumnsRenderer.vue';
import NativeLayoutSlots from '../overrides/NativeLayoutSlots.vue';
import VerticalLayoutRenderer from '../overrides/VerticalLayoutRenderer.vue';
import CategorizationRenderer from '../overrides/CategorizationRenderer.vue';
import CategorizationAccordionRenderer from '../overrides/CategorizationAccordionRenderer.vue';
import ArrayLayoutValidationRenderer from '../overrides/ArrayLayoutValidationRenderer.vue';
import RecursiveTreeNavigation from './components/RecursiveTreeNavigation.vue';
import ListWithDetailRenderer from '../overrides/ListWithDetailRenderer.vue';
import CategorizationStepperRenderer from '../overrides/CategorizationStepperRenderer.vue';
export { GroupRenderer, VuetifyHorizontalColumnsRenderer };
import {
  createPresentationRenderers,
  createMarkupLabelRendererEntry,
  createTupleRendererEntry,
  createRecursiveTreeRendererEntry,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import TupleDetailDialog from './TupleDetailDialog.vue';
import { tupleActionButtons } from './tupleActionButtons';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import { vuetifyControlOverrides } from '../overrides';
export { MarkupLabelRenderer, SpacerRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';
import ImageViewRenderer from './ImageViewRenderer.vue';
import SeparatorRenderer from './SeparatorRenderer.vue';
export { ImageViewRenderer, SeparatorRenderer };
import { default as ButtonRenderer } from './ButtonRenderer.vue';
import { default as DataProviderRenderer } from './DataProviderRenderer.vue';
import { default as DataProviderSelectRenderer } from './DataProviderSelectRenderer.vue';
import { default as ColorRenderer } from './ColorRenderer.vue';
import { default as DurationRenderer } from './DurationRenderer.vue';
import { default as FileRenderer } from './FileRenderer.vue';
import { default as MonacoRenderer } from './MonacoRenderer.vue';
import { default as NullControlRenderer } from './NullControlRenderer.vue';
import { default as VueTemplateLayoutRenderer } from './VueTemplateLayoutRenderer.vue';
import { default as TemplateLayoutRenderer } from './TemplateLayoutRenderer.vue';
import { default as SplitLayoutRenderer } from './SplitLayoutRenderer.vue';
import { default as AgGridArrayControlRenderer } from './AgGridArrayControlRenderer.vue';

import { entry as buttonRendererEntry } from './ButtonRenderer.entry';
import { entry as dataProviderRendererEntry } from './DataProviderRenderer.entry';
import { entry as dataProviderSelectRendererEntry } from './DataProviderSelectRenderer.entry';
import { entry as colorRendererEntry } from './ColorRenderer.entry';
import { entry as cronRendererEntry } from './CronRenderer.entry';
import CronRenderer from './CronRenderer.vue';
import { entry as durationRendererEntry } from './DurationRenderer.entry';
import { entry as fileRendererEntry } from './FileRenderer.entry';
import { entry as signatureControlRendererEntry } from './SignatureControlRenderer.entry';
import SignatureControlRenderer from './SignatureControlRenderer.vue';
import { entry as monacoRendererEntry } from './MonacoRenderer.entry';
import { entry as nullControlRendererEntry } from './NullControlRenderer.entry';
import { entry as slotRendererEntry } from './SlotRenderer.entry';
import { entry as vueTemplateLayoutRendererEntry } from './VueTemplateLayoutRenderer.entry';
import { entry as templateLayoutRendererEntry } from './TemplateLayoutRenderer.entry';
import { entry as templateRendererEntry } from './TemplateRenderer.entry';
import { entry as splitLayoutRendererEntry } from './SplitLayoutRenderer.entry';
import { entry as agGridArrayControlRendererEntry } from './AgGridArrayControlRenderer.entry';

const categorization = and(isCategorization, categorizationHasCategory);

export const extraVuetifyRenderers = [
  createRecursiveTreeRendererEntry(ArrayLayoutValidationRenderer, {
    tree: RecursiveTreeNavigation,
    removeDialog: CollectionRemoveDialog,
    button: VBtn,
    buttonProps: {
      action: { type: 'button', variant: 'text', size: 'small' },
      link: { type: 'button', variant: 'plain', size: 'small' },
      danger: { type: 'button', variant: 'text', size: 'small', color: 'error' },
      submit: { type: 'submit', color: 'primary', size: 'small' },
    },
    input: VTextField,
    inputProps: { density: 'compact', hideDetails: true },
  }),
  {
    tester: rankWith(5, and(uiTypeIs('ListWithDetail'), or(isObjectArray, isMixedItemArray))),
    renderer: ListWithDetailRenderer,
  },
  {
    tester: rankWith(
      5,
      and(
        or(isObjectArrayWithNesting, and(uiTypeIs('Control'), isMixedItemArray)),
        not(optionIs('variant', 'ag-grid')),
      ),
    ),
    renderer: ArrayLayoutValidationRenderer,
  },
  { tester: rankWith(3, categorization), renderer: CategorizationRenderer },
  { tester: categorizationAccordionTester, renderer: CategorizationAccordionRenderer },
  {
    tester: rankWith(4, and(categorization, optionIs('variant', 'stepper'))),
    renderer: CategorizationStepperRenderer,
  },
  { tester: rankWith(3, uiTypeIs('Group')), renderer: GroupRenderer },
  { tester: rankWith(3, uiTypeIs('HorizontalLayout')), renderer: VuetifyHorizontalColumnsRenderer },
  // Vuetify's upstream vertical layout keys children by the current list length.
  { tester: rankWith(3, uiTypeIs('VerticalLayout')), renderer: VerticalLayoutRenderer },
  { tester: rankWith(3, uiTypeIs('Category')), renderer: NativeLayoutSlots },
  ...createPresentationRenderers(SeparatorRenderer, ImageViewRenderer),
  createMarkupLabelRendererEntry(undefined, 'text-body-1'),
  ...vuetifyControlOverrides,
  createTupleRendererEntry(
    TupleDetailDialog,
    CollectionRemoveDialog,
    tupleActionButtons,
    CollectionPager,
  ),
  buttonRendererEntry,
  dataProviderRendererEntry,
  dataProviderSelectRendererEntry,
  colorRendererEntry,
  cronRendererEntry,
  durationRendererEntry,
  fileRendererEntry,
  signatureControlRendererEntry,
  monacoRendererEntry,
  nullControlRendererEntry,
  slotRendererEntry,
  vueTemplateLayoutRendererEntry,
  templateLayoutRendererEntry,
  unsupportedTemplateLayoutEntry,
  templateRendererEntry,
  splitLayoutRendererEntry,
  agGridArrayControlRendererEntry,
];

export const vuetifyExtendedRenderers = extraVuetifyRenderers;

const replacedUpstreamRenderers = new Set([
  mixedRendererEntry,
  stringMaskControlRendererEntry,
  dateControlRendererEntry,
  dateTimeControlRendererEntry,
  timeControlRendererEntry,
]);
export const vuetifyRenderersWithExtensions = [
  ...extendedVuetifyRenderers.filter((entry) => !replacedUpstreamRenderers.has(entry)),
  ...vuetifyExtendedRenderers,
];

export {
  ButtonRenderer,
  DataProviderRenderer,
  DataProviderSelectRenderer,
  ColorRenderer,
  CronRenderer,
  DurationRenderer,
  FileRenderer,
  SignatureControlRenderer,
  MonacoRenderer,
  NullControlRenderer,
  SlotRenderer,
  VueTemplateLayoutRenderer,
  TemplateLayoutRenderer,
  TemplateRenderer,
  SplitLayoutRenderer,
  AgGridArrayControlRenderer,
};

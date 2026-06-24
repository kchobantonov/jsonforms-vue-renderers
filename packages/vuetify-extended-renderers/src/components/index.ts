export { default as ResolvedJsonForms } from './ResolvedJsonForms.vue';
export {
  DynamicElement,
  SlotElementComponent,
  TemplateCompiler,
} from '@chobantonov/jsonforms-vue-extended-renderers';
export const VMonacoEditor = () =>
  import('./VMonacoEditor').then((m) => m.VMonacoEditor);
export { default as VSplitpanes } from './VSplitpanes.vue';
export { default as VPane } from './VPane.vue';

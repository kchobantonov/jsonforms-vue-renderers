import type { DefineComponent } from 'vue';
import type { MonacoEditorProps } from './VMonacoEditor/types';

export { default as ResolvedJsonForms } from './ResolvedJsonForms.vue';
export {
  DynamicElement,
  SlotElementComponent,
  TemplateCompiler,
} from '@chobantonov/jsonforms-vue-extended-renderers';
export type { MonacoEditorProps } from './VMonacoEditor/types';

export const VMonacoEditor = async (): Promise<DefineComponent<MonacoEditorProps>> => {
  const { VMonacoEditor } = await import('./VMonacoEditor');
  return VMonacoEditor as unknown as DefineComponent<MonacoEditorProps>;
};
export { default as VSplitpanes } from './VSplitpanes.vue';
export { default as VSplitPanePair } from './VSplitPanePair.vue';
export { default as VPane } from './VPane.vue';

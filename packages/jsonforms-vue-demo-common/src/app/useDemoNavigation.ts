import { computed, ref, type Ref } from 'vue';
import { createDemoExamples, type DemoExample, type DemoExamplesVariant } from '../examples';
import { parseEmbeddedFormDocument } from './formDocument';
import { useDemoActiveTab, useDemoDrawer, useHistoryHash, useHistoryHashQuery } from './urlState';

const importedFormName = 'imported-form';

export function useDemoNavigation(variant: DemoExamplesVariant, locale: Ref<string>) {
  const readonly = useHistoryHashQuery<boolean>('read-only', false);
  const formOnly = useHistoryHashQuery<boolean>('form-only', false);
  const useWebComponent = useHistoryHashQuery<boolean>('use-webcomponent', false);
  const sidebarOpen = useDemoDrawer();
  const activeTab = useDemoActiveTab();
  const exampleName = useHistoryHash('');
  const importedExample = ref<DemoExample>();
  const examples = computed(() => {
    const catalog = createDemoExamples(
      variant,
      () => locale.value,
      (next) => {
        locale.value = next;
      },
    );
    return importedExample.value ? [importedExample.value, ...catalog] : catalog;
  });
  const currentExample = computed(() =>
    examples.value.find(({ name }) => name === exampleName.value),
  );

  function openExample(name: string) {
    activeTab.value = 'demo';
    exampleName.value = name;
  }

  async function importExample(file: File) {
    const { i18n, ...parts } = parseEmbeddedFormDocument(await file.text());
    importedExample.value = {
      ...parts,
      name: importedFormName,
      label: file.name,
      data: parts.data,
      i18n: { translations: i18n },
    };
    formOnly.value = false;
    openExample(importedFormName);
  }

  return {
    readonly,
    formOnly,
    useWebComponent,
    sidebarOpen,
    activeTab,
    exampleName,
    examples,
    currentExample,
    formHostKey: computed(() => Symbol(currentExample.value?.name)),
    home: computed(() => !currentExample.value),
    openExample,
    importExample,
  };
}

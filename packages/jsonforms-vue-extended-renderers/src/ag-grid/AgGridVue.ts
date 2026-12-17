import { defineAsyncComponent } from 'vue';

export const AsyncAgGridVue: typeof import('ag-grid-vue3').AgGridVue = defineAsyncComponent(
  async () => {
    const [{ AgGridVue }, { ModuleRegistry, AllCommunityModule }] = await Promise.all([
      import('ag-grid-vue3'),
      import('ag-grid-community'),
    ]);
    ModuleRegistry.registerModules([AllCommunityModule]);
    return AgGridVue;
  },
);

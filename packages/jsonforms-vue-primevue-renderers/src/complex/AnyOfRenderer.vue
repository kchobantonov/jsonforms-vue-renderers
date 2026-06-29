<template>
  <div v-if="control.visible">
    <combinator-properties
      :schema="control.schema"
      combinatorKeyword="anyOf"
      :path="path"
      :rootSchema="control.rootSchema"
    />

    <Tabs v-model:value="selectedIndex">
      <TabList>
        <Tab
          v-for="(anyOfRenderInfo, anyOfIndex) in anyOfRenderInfos"
          :key="`${control.path}-${anyOfRenderInfos.length}-${anyOfIndex}`"
          :value="anyOfIndex"
        >
          {{ anyOfRenderInfo.label }}
        </Tab>
      </TabList>

      <TabPanels>
        <TabPanel
          v-for="(anyOfRenderInfo, anyOfIndex) in anyOfRenderInfos"
          :key="`${control.path}-${anyOfRenderInfos.length}-${anyOfIndex}-panel`"
          :value="anyOfIndex"
        >
          <dispatch-renderer
            v-if="selectedIndex === anyOfIndex"
            :schema="anyOfRenderInfo.schema"
            :uischema="anyOfRenderInfo.uischema"
            :path="control.path"
            :renderers="control.renderers"
            :cells="control.cells"
            :enabled="control.enabled"
            :readonly="control.readonly"
          />
        </TabPanel>
      </TabPanels>
    </Tabs>
  </div>
</template>

<script lang="ts">
import {
  type CombinatorSubSchemaRenderInfo,
  type ControlElement,
  createCombinatorRenderInfos,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  type RendererProps,
  useJsonFormsAnyOfControl,
} from '@jsonforms/vue';
import { defineComponent, ref, computed } from 'vue';
import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';
import TabPanels from 'primevue/tabpanels';
import TabPanel from 'primevue/tabpanel';
import { usePrimeVueControl } from '../util';
import { CombinatorProperties } from './components';

const controlRenderer = defineComponent({
  name: 'any-of-renderer',
  components: {
    DispatchRenderer,
    CombinatorProperties,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const input = useJsonFormsAnyOfControl(props);
    const control = input.control.value;

    // initial selected tab = indexOfFittingSchema if present, otherwise 0
    const selectedIndex = ref<number>(control.indexOfFittingSchema ?? 0);

    const anyOfRenderInfos = computed<CombinatorSubSchemaRenderInfo[]>(
      () => {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const infos = createCombinatorRenderInfos(
          control.schema.anyOf!,
          control.rootSchema,
          'anyOf',
          control.uischema,
          control.path,
          control.uischemas,
        );
        return infos.filter((info) => info.uischema);
      },
    );

    return {
      ...usePrimeVueControl(input),
      selectedIndex,
      anyOfRenderInfos,
    };
  },
});

export default controlRenderer;
</script>

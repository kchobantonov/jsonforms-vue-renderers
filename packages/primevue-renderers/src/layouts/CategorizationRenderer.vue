<template>
  <div v-if="layout.visible" :class="styles.categorization.root">
    <Tabs
      v-model:value="activeCategory"
      v-bind="primevueProps('Tabs')"
      :scrollable="!isVertical"
    >
      <div :style="mainContainerStyle">
        <TabList
          :style="listStyle"
          v-bind="primevueProps('TabList')"
          :pt="tabListPassThrough"
        >
          <Tab
            v-for="(_, index) in visibleCategories"
            :key="`${layout.path}-${visibleCategories.length}-${index}`"
            :value="index"
            v-bind="primevueProps('Tab')"
            :pt="getTabItemPassThrough(index)"
          >
            {{ visibleCategoryLabels[index] }}
          </Tab>
        </TabList>

        <TabPanels :style="panelsStyle" v-bind="primevueProps('TabPanels')">
          <TabPanel
            v-for="(element, index) in visibleCategories"
            :key="`${layout.path}-${visibleCategories.length}-${index}`"
            :value="index"
            v-bind="primevueProps('TabPanel')"
          >
            <dispatch-renderer
              :schema="layout.schema"
              :uischema="element.value.uischema"
              :path="layout.path"
              :enabled="layout.enabled"
              :renderers="layout.renderers"
              :cells="layout.cells"
            />
          </TabPanel>
        </TabPanels>
      </div>
    </Tabs>
  </div>
</template>

<script lang="ts">
import { type Layout } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsCategorization,
  type RendererProps,
} from '@jsonforms/vue';
import { defineComponent, ref } from 'vue';
import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';
import TabPanels from 'primevue/tabpanels';
import TabPanel from 'primevue/tabpanel';
import { usePrimeVueLayout } from '../util';

const layoutRenderer = defineComponent({
  name: 'categorization-renderer',
  components: {
    DispatchRenderer,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
  },
  props: {
    ...rendererProps<Layout>(),
  },
  setup(props: RendererProps<Layout>) {
    const activeCategory = ref(0);
    return {
      ...usePrimeVueLayout(useJsonFormsCategorization(props)),
      activeCategory,
    };
  },
  methods: {
    getTabItemPassThrough(index: number) {
      const isActive = index === this.activeCategory;

      if (this.isVertical) {
        return {
          root: {
            style: {
              'border-width': isActive ? '0 0 0 2px' : '0',
              'text-align': 'left',
            },
          },
        };
      }
      return {};
    },
  },
  computed: {
    visibleCategories() {
      return this.categories.filter((category) => category.value.visible);
    },
    visibleCategoryLabels(): string[] {
      return this.visibleCategories.map((element) => {
        return element.value.label;
      });
    },
    isVertical(): boolean {
      return this.appliedOptions?.vertical === true;
    },
    mainContainerStyle(): Record<string, string> {
      return {
        display: 'flex',
        flexDirection: this.isVertical ? 'row' : 'column',
        height: '100%',
      };
    },
    listStyle(): Record<string, string> {
      return {
        flexShrink: this.isVertical ? '0' : '1',
        minWidth: this.isVertical ? '8rem' : '0',
        width: this.isVertical ? 'auto' : '100%',
      };
    },
    tabListPassThrough(): Record<string, any> {
      if (this.isVertical) {
        return {
          tabList: {
            style: {
              borderBottom: '0',
              display: 'flex',
              flexDirection: 'column',
            },
          },
          previousButton: { style: { display: 'none' } },
          nextButton: { style: { display: 'none' } },
          activeBar: { style: 'display: none;' },
        };
      }
      return {};
    },
    panelsStyle(): Record<string, string> {
      return {
        flex: '1 1 auto',
      };
    },
  },
});

export default layoutRenderer;
</script>

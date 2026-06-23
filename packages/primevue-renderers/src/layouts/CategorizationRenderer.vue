<template>
  <div v-if="layout.visible" :class="styles.categorization.root">
    <Tabs
      v-model:value="activeCategory"
      v-bind="primevueProps('Tabs')"
      :scrollable="!isVertical"
    >
      <div :class="mainContainerClasses">
        <TabList
          :class="listClasses"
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

        <TabPanels :class="panelsClasses" v-bind="primevueProps('TabPanels')">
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
            class: ['text-left'],
            style: {
              'border-width': isActive ? '0 0 0 2px' : '0',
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
    mainContainerClasses(): Record<string, boolean | string> {
      return {
        'flex h-full': true,
        'flex-row': this.isVertical,
        'flex-col': !this.isVertical,
      };
    },
    listClasses(): Record<string, boolean | string> {
      return {
        'flex-shrink-0': this.isVertical,
        'min-w-32': this.isVertical,
        'w-full': !this.isVertical,
      };
    },
    tabListPassThrough(): Record<string, any> {
      if (this.isVertical) {
        return {
          tabList: { class: 'flex flex-col border-b-0' },
          previousButton: { class: 'hidden' },
          nextButton: { class: 'hidden' },
          activeBar: { style: 'display: none;' },
        };
      }
      return {};
    },
    panelsClasses(): Record<string, boolean> {
      return {
        'flex-1': true,
      };
    },
  },
});

export default layoutRenderer;
</script>

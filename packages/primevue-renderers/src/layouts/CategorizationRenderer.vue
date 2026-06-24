<template>
  <div v-if="layout.visible" :class="styles.categorization.root">
    <Tabs
      v-model:value="activeCategory"
      v-bind="primevueProps('Tabs')"
      :scrollable="!isVertical"
    >
      <div
        class="jsonforms-primevue-categorization-content"
        :class="{ 'jsonforms-primevue-categorization-content-vertical': isVertical }"
      >
        <TabList
          class="jsonforms-primevue-categorization-list"
          :class="{ 'jsonforms-primevue-categorization-list-vertical': isVertical }"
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

        <TabPanels
          class="jsonforms-primevue-categorization-panels"
          v-bind="primevueProps('TabPanels')"
        >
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
            class: [
              'jsonforms-primevue-categorization-tab',
              {
                'jsonforms-primevue-categorization-tab-active': isActive,
              },
            ],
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
    tabListPassThrough(): Record<string, any> {
      if (this.isVertical) {
        return {
          tabList: {
            class: 'jsonforms-primevue-categorization-tab-list-vertical',
          },
          previousButton: { class: 'jsonforms-primevue-hidden' },
          nextButton: { class: 'jsonforms-primevue-hidden' },
          activeBar: { class: 'jsonforms-primevue-hidden' },
        };
      }
      return {};
    },
  },
});

export default layoutRenderer;
</script>

<style scoped>
.jsonforms-primevue-categorization-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.jsonforms-primevue-categorization-content-vertical {
  flex-direction: row;
}

.jsonforms-primevue-categorization-list {
  flex-shrink: 1;
  min-width: 0;
  width: 100%;
}

.jsonforms-primevue-categorization-list-vertical {
  flex-shrink: 0;
  min-width: 8rem;
  width: auto;
}

.jsonforms-primevue-categorization-panels {
  flex: 1 1 auto;
}

:deep(.jsonforms-primevue-categorization-tab) {
  border-width: 0;
  text-align: left;
}

:deep(.jsonforms-primevue-categorization-tab-active) {
  border-width: 0 0 0 2px;
}

:deep(.jsonforms-primevue-categorization-tab-list-vertical) {
  border-bottom: 0;
  display: flex;
  flex-direction: column;
}

:deep(.jsonforms-primevue-hidden) {
  display: none;
}
</style>

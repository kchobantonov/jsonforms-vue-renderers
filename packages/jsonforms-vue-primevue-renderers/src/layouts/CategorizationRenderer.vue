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
            v-for="entry in visibleCategoriesWithIndex"
            :key="`${layout.path}-${entry.originalIndex}`"
            :value="entry.originalIndex"
            v-bind="primevueProps('Tab')"
            :pt="getTabItemPassThrough(entry.originalIndex)"
          >
            {{ entry.category.value.label }}
          </Tab>
        </TabList>

        <TabPanels
          class="jsonforms-primevue-categorization-panels"
          v-bind="primevueProps('TabPanels')"
        >
          <TabPanel
            v-for="entry in visibleCategoriesWithIndex"
            :key="`${layout.path}-${entry.originalIndex}`"
            :value="entry.originalIndex"
            v-bind="primevueProps('TabPanel')"
          >
            <dispatch-renderer
              :schema="layout.schema"
              :uischema="entry.category.value.uischema"
              :path="layout.path"
              :enabled="layout.enabled"
              :readonly="layout.readonly"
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
import { computed, defineComponent, ref, watch } from 'vue';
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
    const layout = usePrimeVueLayout(useJsonFormsCategorization(props));

    // Keep a stable original index for each category so tab/panel selection is
    // tied to the category identity, not to its position in the filtered list
    // (which shifts when rules show/hide categories).
    const visibleCategoriesWithIndex = computed(() =>
      layout.categories
        .map((category, originalIndex) => ({ category, originalIndex }))
        .filter((e) => e.category.value.visible),
    );

    // When the currently selected category becomes hidden, fall back to the
    // first visible one (mirrors the Vuetify renderer).
    watch(
      visibleCategoriesWithIndex,
      (visibleCategories) => {
        if (
          visibleCategories.length > 0 &&
          !visibleCategories.some(
            (entry) => entry.originalIndex === activeCategory.value,
          )
        ) {
          activeCategory.value = visibleCategories[0].originalIndex;
        }
      },
      { immediate: true },
    );

    return {
      ...layout,
      visibleCategoriesWithIndex,
      activeCategory,
    };
  },
  methods: {
    getTabItemPassThrough(originalIndex: number) {
      const isActive = originalIndex === this.activeCategory;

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

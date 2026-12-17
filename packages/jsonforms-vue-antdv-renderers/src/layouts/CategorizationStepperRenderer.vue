<template>
  <div v-if="input.layout.value.visible" :class="input.styles.categorization.root">
    <Steps
      :current="Math.max(position, 0)"
      :direction="input.appliedOptions.value.vertical === true ? 'vertical' : 'horizontal'"
      :items="stepItems"
      v-bind="input.antdvProps('Steps')"
      @change="position = $event"
    />
    <div class="jsonforms-antdv-categorization-step">
      <SectionValidationSummary
        v-if="activeEntry"
        :key="'summary-' + activeEntry.key"
        :layout="input.layout.value"
        :element="activeEntry.category.uischema"
      />
      <DispatchRenderer
        v-if="activeEntry"
        v-bind="
          layoutChildDispatchProps(
            input.layout,
            activeEntry.category.uischema,
            activeEntry.originalIndex,
          )
        "
        :key="activeEntry.key"
      />
    </div>
    <div
      v-if="input.appliedOptions.value.showNavButtons"
      class="jsonforms-antdv-categorization-actions"
    >
      <Button :disabled="position <= 0" @click="position--">{{ navigationLabels.previous }}</Button>
      <Button
        type="primary"
        :disabled="position < 0 || position >= entries.length - 1"
        @click="position++"
      >
        {{ navigationLabels.next }}
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useCategorySelection,
  layoutChildDispatchProps,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type Categorization } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { Button, Steps } from 'ant-design-vue';
import { computed, h } from 'vue';
import { useAntdvLayout } from '../util';

const props = defineProps(rendererProps<Categorization>());
const selection = useCategorySelection(props as RendererProps<Categorization>);
const input = useAntdvLayout(selection);
const { entries, activeEntry, position, navigationLabels } = selection;
const stepItems = computed(() =>
  entries.value.map(({ category }) => ({
    title: h('span', [
      category.label,
      h(ContainerValidationIndicator, {
        element: category.uischema,
        path: input.layout.value.path,
      }),
    ]),
  })),
);
</script>

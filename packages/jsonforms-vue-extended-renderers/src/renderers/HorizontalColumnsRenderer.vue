<template>
  <div
    v-if="layout.visible"
    style="display: flex; flex-direction: column; gap: 1rem; min-width: 0; width: 100%"
  >
    <div
      v-for="row in rows"
      :key="row"
      :data-columns-row="row"
      style="display: flex; gap: 1rem; min-width: 0"
    >
      <div
        v-for="item in items.filter((item) => item.row === row)"
        :key="layout.path + '-' + item.index"
        :style="item.style"
        :data-columns="item.columns"
        :data-part="item.part"
        :data-columns-diagnostic="item.diagnostic"
      >
        <DispatchRenderer
          :schema="layout.schema"
          :uischema="item.element"
          :path="layout.path"
          :enabled="layout.enabled"
          :readonly="layout.readonly"
          :renderers="layout.renderers"
          :cells="layout.cells"
        />
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { useHorizontalLayout } from '../util/layoutState';
const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const items = useHorizontalLayout(layout);
const rows = computed(() => [...new Set(items.value.map((item) => item.row))]);
</script>

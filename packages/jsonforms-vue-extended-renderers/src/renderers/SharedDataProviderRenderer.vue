<template>
  <div v-if="layout.visible" v-bind="$attrs" style="display: contents">
    <template v-for="(element, index) in elements" :key="`${layout.path}-${index}`">
      <DispatchRenderer
        :schema="layout.schema"
        :uischema="element"
        :path="layout.path"
        :enabled="layout.enabled"
        :readonly="layout.readonly"
        :renderers="layout.renderers"
        :cells="layout.cells"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import type { Layout } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { provide, type InjectionKey, type PropType } from 'vue';
import type { DataProvider } from '../core/types';
import { useDataProviderLayout } from '../util/dataProvider';

defineOptions({ inheritAttrs: false });
const props = defineProps({
  ...rendererProps<Layout>(),
  legacyProviderKey: Symbol as PropType<InjectionKey<DataProvider>>,
});
const { layout, elements, provider } = useDataProviderLayout(
  props as RendererProps<Layout>,
  !!props.legacyProviderKey,
);
if (props.legacyProviderKey) provide(props.legacyProviderKey, provider);
</script>

<script lang="ts" setup generic="TData = any">
import { AsyncAgGridVue } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { GridApi } from 'ag-grid-community';
import { computed, nextTick, onMounted, ref, useAttrs, type CSSProperties, type Ref } from 'vue';
import { useRtl, useTheme } from 'vuetify';
import type { Props } from './utils';
import { getProps } from './utils';

import 'ag-grid-community/styles/ag-grid.css';
import './VAgGrid.scss';
import { useResolvedVuetifyTheme } from '../../util/useResolvedVuetifyTheme';

type StyleValue = string | CSSProperties | Array<string | CSSProperties> | undefined;

type PropsWithVuetifyTheme<TData> = Omit<Props<TData>, 'theme'> & {
  theme?: string;
};

const attrs = useAttrs();
const props = withDefaults(defineProps<PropsWithVuetifyTheme<TData>>(), {
  ...getProps(),
});
const style = (attrs.style as StyleValue) || {};
const vuetifyTheme = useTheme();
const selectedTheme = useResolvedVuetifyTheme(vuetifyTheme, () => props.theme);

const themeClasses = computed(() => [
  'v-ag-grid',
  selectedTheme.value.dark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz',
  `${vuetifyTheme.prefix}theme--${selectedTheme.value.name}`,
]);

// RTL support
const rtl = useRtl();

// AG Grid API ref
const api: Ref<GridApi | undefined> = ref(undefined);
const gridRef = ref<any>(null);

// Expose API
defineExpose({
  api,
});

// Bind the grid instance API once mounted
onMounted(() => {
  nextTick(() => {
    if (gridRef.value?.api) {
      api.value = gridRef.value.api;
    }
  });
});

const propsWithoutTheme = computed(() => {
  const { theme, ...rest } = props;
  return rest;
});
</script>

<template>
  <Suspense>
    <template #default>
      <AsyncAgGridVue
        ref="gridRef"
        v-bind="{ ...propsWithoutTheme, ...attrs }"
        :class="themeClasses"
        :enableRtl="rtl.isRtl.value"
        theme="legacy"
      />
    </template>

    <template #fallback>
      <div class="d-flex align-center justify-center" :style="style">
        <v-progress-circular indeterminate color="primary" size="48" />
      </div>
    </template>
  </Suspense>
</template>

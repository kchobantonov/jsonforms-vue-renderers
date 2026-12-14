<template>
  <ArrayCollectionFeedback :control="control" :reveal="reveal" />
  <ArrayPanelBody :panel="panel">
    <RowDetailFrame
      :panes="RowDetailSplitter"
      :buttons="detailButtons"
      :state="detail"
      :schema="control.schema"
    >
      <slot />
    </RowDetailFrame>
  </ArrayPanelBody>
</template>

<script setup lang="ts">
import { ArrayPanelBody, RowDetailFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ArrayPanelState, RowDetailState } from '@chobantonov/jsonforms-vue-renderer-common';
import type { StatePropsOfArrayControl } from '@jsonforms/core';
import ArrayCollectionFeedback from './ArrayCollectionFeedback.vue';
import RowDetailSplitter from './RowDetailSplitter.vue';
import { detailButtons } from './rowDetailButtons';

defineProps<{
  control: StatePropsOfArrayControl;
  panel: ArrayPanelState;
  detail: RowDetailState;
  reveal: (index: number) => unknown;
}>();
</script>

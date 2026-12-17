<template>
  <template v-if="content.visible">
    <DispatchRenderer
      v-if="content.enclosingLayout"
      v-bind="content.dispatchProps"
      :schema="content.enclosingSchema"
      :uischema="content.enclosingLayout"
    />
    <slot />
    <CombinatorBranch
      v-if="!content.showTabs && content.branch"
      :key="content.selected!"
      :direct="!content.showDropdown"
      v-bind="{ ...(!content.showDropdown ? $attrs : {}), ...content.branch }"
    />
    <slot name="confirmation" />
  </template>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import type { useOneOfSelection } from '@chobantonov/jsonforms-vue-renderer-common';
import type { PropType } from 'vue';
import CombinatorBranch from './CombinatorBranch.vue';

type Content = ReturnType<typeof useOneOfSelection>['content']['value'];

defineOptions({ inheritAttrs: false });
defineProps({ content: { type: Object as PropType<Content>, required: true } });
</script>

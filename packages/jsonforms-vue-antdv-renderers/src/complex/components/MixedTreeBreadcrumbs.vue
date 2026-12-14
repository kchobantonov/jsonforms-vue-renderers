<template>
  <Breadcrumb
    :aria-label="t('mixed.valuePath', 'Value path')"
    class="jsonforms-antdv-mixed-breadcrumbs"
  >
    <BreadcrumbItem v-for="(item, index) in items" :key="item.id">
      <TypographyLink
        v-if="index < items.length - 1"
        href="#"
        :aria-label="item.rootType ? t('mixed.root', 'Root') : undefined"
        @click.prevent="emit('navigate', item.segments)"
      >
        <JsonTypeIcon v-if="item.rootType" :type="item.rootType" />
        <template v-else>{{ item.label }}</template>
      </TypographyLink>
      <span v-else aria-current="page">
        <JsonTypeIcon v-if="item.rootType" :type="item.rootType" />
        <template v-else>{{ item.label }}</template>
      </span>
    </BreadcrumbItem>
  </Breadcrumb>
</template>

<script setup lang="ts">
import { JsonTypeIcon } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { MixedTreeBreadcrumb } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import { Breadcrumb, BreadcrumbItem, TypographyLink } from 'ant-design-vue';

defineProps<{ items: MixedTreeBreadcrumb[] }>();
const emit = defineEmits<{ navigate: [segments: string[]] }>();
const t = useTranslator();
</script>

<style scoped>
.jsonforms-antdv-mixed-breadcrumbs {
  margin-block-end: 0.75rem;
}

.jsonforms-antdv-mixed-breadcrumbs :deep(svg) {
  display: inline-block;
  vertical-align: middle;
}
</style>

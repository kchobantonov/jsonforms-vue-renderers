<template>
  <Breadcrumb
    :aria-label="t('mixed.valuePath', 'Value path')"
    class="jsonforms-shadcn-mixed-breadcrumbs"
  >
    <BreadcrumbList class="jsonforms-shadcn-mixed-breadcrumb-list">
      <template v-for="(item, index) in items" :key="item.id">
        <BreadcrumbSeparator v-if="index > 0" />
        <BreadcrumbItem>
          <component
            :is="index < items.length - 1 ? BreadcrumbLink : BreadcrumbPage"
            v-bind="linkProps(item, index)"
          >
            <JsonTypeIcon v-if="item.rootType" :type="item.rootType" />
            <template v-else>{{ item.label }}</template>
          </component>
        </BreadcrumbItem>
      </template>
    </BreadcrumbList>
  </Breadcrumb>
</template>

<script setup lang="ts">
import { JsonTypeIcon } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { MixedTreeBreadcrumb } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@jsonforms-vue-shadcn-ui/breadcrumb';

const props = defineProps<{ items: MixedTreeBreadcrumb[] }>();
const emit = defineEmits<{ navigate: [segments: string[]] }>();
const t = useTranslator();

function linkProps(item: MixedTreeBreadcrumb, index: number) {
  if (index === props.items.length - 1) return {};
  return {
    href: '#',
    'aria-label': item.rootType ? t.value('mixed.root', 'Root') : undefined,
    class: 'jsonforms-shadcn-mixed-breadcrumb-link',
    onClick: (event: MouseEvent) => {
      event.preventDefault();
      emit('navigate', item.segments);
    },
  };
}
</script>

<style scoped>
.jsonforms-shadcn-mixed-breadcrumbs {
  margin-block-end: 0.75rem;
}

.jsonforms-shadcn-mixed-breadcrumb-list {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.jsonforms-shadcn-mixed-breadcrumb-link {
  color: var(--jsonforms-shadcn-muted);
}

.jsonforms-shadcn-mixed-breadcrumb-link:hover,
.jsonforms-shadcn-mixed-breadcrumb-link:focus-visible {
  color: var(--jsonforms-shadcn-text);
  text-decoration: underline;
}
</style>

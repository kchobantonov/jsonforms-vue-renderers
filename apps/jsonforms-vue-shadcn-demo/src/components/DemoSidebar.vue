<template>
  <Dialog v-if="compact" v-model:open="open">
    <DialogContent
      class="mobile-navigation"
      :aria-describedby="undefined"
      @close-auto-focus.prevent="emit('restoreFocus')"
    >
      <DialogHeader>
        <DialogTitle>Examples</DialogTitle>
        <DialogClose as-child>
          <Button type="button" variant="ghost" size="icon" aria-label="Close navigation">
            <XIcon aria-hidden="true" />
          </Button>
        </DialogClose>
      </DialogHeader>
      <ExampleNavigation
        v-model="search"
        v-model:source="source"
        :matches="matches"
        :active-example="activeExample"
        @select="select"
      />
    </DialogContent>
  </Dialog>
  <aside v-else-if="open" class="sidebar">
    <ExampleNavigation
      v-model="search"
      v-model:source="source"
      :matches="matches"
      :active-example="activeExample"
      @select="select"
    />
  </aside>
</template>

<script setup lang="ts">
import {
  useDemoMediaQuery,
  useExampleFilter,
  type ExampleLink,
} from '@chobantonov/jsonforms-vue-demo-common';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';
import { XIcon } from '@lucide/vue';
import ExampleNavigation from './ExampleNavigation.vue';

const props = defineProps<{ examples: readonly ExampleLink[]; activeExample: string }>();
const emit = defineEmits<{ select: [name: string]; restoreFocus: [] }>();
const open = defineModel<boolean>('open', { required: true });
const compact = useDemoMediaQuery('(max-width: 700px)');
const { search, source, matches } = useExampleFilter(() => props.examples);

function select(name: string) {
  emit('select', name);
  if (compact.value) open.value = false;
}
</script>

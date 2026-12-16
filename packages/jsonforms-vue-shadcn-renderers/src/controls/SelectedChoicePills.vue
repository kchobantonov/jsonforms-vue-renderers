<template>
  <div v-if="items.length" class="jsonforms-shadcn-multi-select-values">
    <span v-for="item in items" :key="item.id" class="jsonforms-shadcn-choice-pill">
      {{ item.label }}
      <Button
        v-if="canRemove(item.id)"
        type="button"
        variant="ghost"
        size="icon-xs"
        :aria-label="removeLabel(item.label)"
        @click="$emit('remove', item.id, $event)"
      >
        <XIcon aria-hidden="true" />
      </Button>
    </span>
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { XIcon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';

defineProps<{ items: { id: string; label: string }[]; canRemove: (id: string) => boolean }>();
defineEmits<{ remove: [id: string, event: MouseEvent] }>();
const translate = useTranslator(true);

function removeLabel(label: string) {
  return (
    translate?.value('arrayChoices.remove', 'Remove {label}', { label }) ?? 'Remove {label}'
  ).replace('{label}', label);
}
</script>

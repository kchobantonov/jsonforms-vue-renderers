<template>
  <Dialog :open="open" @update:open="!$event && $emit('dismiss')">
    <DialogContent
      class="jsonforms-shadcn-tuple-dialog"
      :aria-describedby="undefined"
      @overlay-pointer-down="$event.button === 0 && $emit('dismiss')"
      @close-auto-focus.prevent="$emit('afterClose')"
    >
      <DialogHeader><DialogTitle>{{ title }}</DialogTitle></DialogHeader>
      <slot />
      <DialogFooter class="jsonforms-tuple-detail-actions">
        <Button
          v-if="showClear"
          type="button"
          variant="outline"
          :disabled="clearDisabled"
          :title="clearTitle"
          @click="$emit('clear')"
        >
          {{ clearLabel }}
        </Button>
        <Button type="button" variant="outline" @click="$emit('dismiss')">{{ cancelLabel }}</Button>
        <Button type="button" :disabled="applyDisabled" @click="$emit('apply')">
          {{ applyLabel }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';
import type { TupleDialogProps } from '@chobantonov/jsonforms-vue-extended-renderers';

defineProps<TupleDialogProps>();
defineEmits<{ dismiss: []; afterClose: []; apply: []; clear: [] }>();
</script>

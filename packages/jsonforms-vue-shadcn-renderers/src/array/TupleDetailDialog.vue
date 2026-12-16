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
        <ActionTooltip v-if="showClear" :label="clearTitle">
          <Button type="button" variant="outline" :disabled="clearDisabled" @click="$emit('clear')">
            {{ clearLabel }}
          </Button>
        </ActionTooltip>
        <ActionTooltip :label="cancelTitle">
          <Button type="button" variant="outline" @click="$emit('dismiss')">{{
            cancelLabel
          }}</Button>
        </ActionTooltip>
        <ActionTooltip :label="applyTitle">
          <Button type="button" :disabled="applyDisabled" @click="$emit('apply')">
            {{ applyLabel }}
          </Button>
        </ActionTooltip>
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
import ActionTooltip from '../components/ActionTooltip.vue';

withDefaults(defineProps<TupleDialogProps>(), { cancelTitle: '', applyTitle: '' });
defineEmits<{ dismiss: []; afterClose: []; apply: []; clear: [] }>();
</script>

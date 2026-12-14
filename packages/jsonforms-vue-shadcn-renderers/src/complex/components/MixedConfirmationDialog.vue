<template>
  <Dialog :open="open" @update:open="!$event && emit('cancel')">
    <DialogContent @close-auto-focus.prevent="emit('closed')">
      <DialogHeader>
        <DialogTitle>{{ title }}</DialogTitle>
        <DialogDescription>{{ message }}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('cancel')">{{ cancelLabel }}</Button>
        <Button type="button" variant="destructive" @click="emit('confirm')">{{
          confirmLabel
        }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';

defineProps<{
  open: boolean;
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
}>();
const emit = defineEmits<{ confirm: []; cancel: []; closed: [] }>();
</script>

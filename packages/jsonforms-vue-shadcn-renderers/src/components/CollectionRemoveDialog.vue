<template>
  <Dialog :open="removal.isConfirming.value" @update:open="!$event && removal.cancelRemoval()">
    <DialogContent @close-auto-focus="removal.restoreFocus">
      <DialogHeader>
        <DialogTitle>{{ removal.confirmation.value.title }}</DialogTitle>
        <DialogDescription>{{ removal.confirmation.value.message }}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button type="button" variant="outline" @click="removal.cancelRemoval">
          {{ removal.confirmation.value.cancel }}
        </Button>
        <Button type="button" variant="destructive" @click="removal.confirmRemoval">
          {{ removal.confirmation.value.accept }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import type { useArrayRowRemoval } from '@chobantonov/jsonforms-vue-renderer-common';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';

defineProps<{ removal: ReturnType<typeof useArrayRowRemoval> }>();
</script>

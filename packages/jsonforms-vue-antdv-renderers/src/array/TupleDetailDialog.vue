<template>
  <!-- Ant focuses the dialog after its enter animation. Avoid a late focus change in nested edits. -->
  <Modal
    class="jsonforms-antdv-tuple-dialog"
    :open="open"
    :title="title"
    :aria-label="title"
    :get-container="false"
    :focus-trigger-after-close="false"
    :after-close="() => $emit('afterClose')"
    transition-name=""
    mask-transition-name=""
    width="min(36rem, calc(100vw - 2rem))"
    @cancel="$emit('dismiss')"
  >
    <slot />
    <template #footer>
      <div class="jsonforms-tuple-detail-actions">
        <Button
          v-if="showClear"
          :disabled="clearDisabled"
          :title="clearTitle"
          @click="$emit('clear')"
        >
          {{ clearLabel }}
        </Button>
        <Button @click="$emit('dismiss')">{{ cancelLabel }}</Button>
        <Button type="primary" :disabled="applyDisabled" @click="$emit('apply')">
          {{ applyLabel }}
        </Button>
      </div>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import { Button, Modal } from 'ant-design-vue';
import type { TupleDialogProps } from '@chobantonov/jsonforms-vue-extended-renderers';

defineProps<TupleDialogProps>();
defineEmits<{ dismiss: []; afterClose: []; apply: []; clear: [] }>();
</script>

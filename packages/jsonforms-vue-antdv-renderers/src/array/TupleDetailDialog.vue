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
        <ActionTooltip v-if="showClear" :label="clearTitle">
          <Button :disabled="clearDisabled" @click="$emit('clear')">{{ clearLabel }}</Button>
        </ActionTooltip>
        <ActionTooltip :label="cancelTitle">
          <Button @click="$emit('dismiss')">{{ cancelLabel }}</Button>
        </ActionTooltip>
        <ActionTooltip :label="applyTitle">
          <Button type="primary" :disabled="applyDisabled" @click="$emit('apply')">
            {{ applyLabel }}
          </Button>
        </ActionTooltip>
      </div>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import { Button, Modal } from 'ant-design-vue';
import type { TupleDialogProps } from '@chobantonov/jsonforms-vue-extended-renderers';
import ActionTooltip from '../components/ActionTooltip.vue';

withDefaults(defineProps<TupleDialogProps>(), { cancelTitle: '', applyTitle: '' });
defineEmits<{ dismiss: []; afterClose: []; apply: []; clear: [] }>();
</script>

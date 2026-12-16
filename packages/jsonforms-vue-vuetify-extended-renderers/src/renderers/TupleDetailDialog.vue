<template>
  <VDialog
    class="jsonforms-vuetify-tuple-dialog"
    :model-value="open"
    :aria-label="title"
    max-width="36rem"
    @update:model-value="!$event && $emit('dismiss')"
    @after-leave="$emit('afterClose')"
  >
    <VCard :title="title" @keydown.esc.stop="!$event.defaultPrevented && $emit('dismiss')">
      <VCardText><slot /></VCardText>
      <VCardActions class="jsonforms-tuple-detail-actions">
        <ActionTooltip v-if="showClear" v-slot="{ activator }" :label="clearTitle">
          <VBtn v-bind="activator" :disabled="clearDisabled" @click="$emit('clear')">
            {{ clearLabel }}
          </VBtn>
        </ActionTooltip>
        <VSpacer />
        <ActionTooltip v-slot="{ activator }" :label="cancelTitle">
          <VBtn v-bind="activator" @click="$emit('dismiss')">{{ cancelLabel }}</VBtn>
        </ActionTooltip>
        <ActionTooltip v-slot="{ activator }" :label="applyTitle">
          <VBtn
            v-bind="activator"
            color="primary"
            variant="flat"
            :disabled="applyDisabled"
            @click="$emit('apply')"
          >
            {{ applyLabel }}
          </VBtn>
        </ActionTooltip>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<script setup lang="ts">
import { VBtn, VCard, VCardActions, VCardText, VDialog, VSpacer } from 'vuetify/components';
import type { TupleDialogProps } from '@chobantonov/jsonforms-vue-extended-renderers';
import ActionTooltip from '../components/ActionTooltip.vue';

withDefaults(defineProps<TupleDialogProps>(), { cancelTitle: '', applyTitle: '' });
defineEmits<{ dismiss: []; afterClose: []; apply: []; clear: [] }>();
</script>

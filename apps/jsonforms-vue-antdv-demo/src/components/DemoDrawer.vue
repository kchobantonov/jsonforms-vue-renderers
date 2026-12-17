<template>
  <Drawer
    v-model:open="open"
    :placement="placement"
    :width="width"
    :closable="false"
    :drawer-style="{ background: 'var(--surface-card)', color: 'var(--text)' }"
    destroy-on-close
    @after-open-change="afterOpenChange"
  >
    <div ref="content" role="dialog" :aria-modal="true" :aria-label="title" tabindex="-1">
      <header class="drawer-heading">
        <h2>{{ title }}</h2>
        <Button
          type="text"
          shape="circle"
          :aria-label="`Close ${title.toLowerCase()}`"
          @click="open = false"
        >
          <CloseOutlined />
        </Button>
      </header>
      <slot />
    </div>
  </Drawer>
</template>

<script setup lang="ts">
import { CloseOutlined } from '@ant-design/icons-vue';
import { Button, Drawer } from 'ant-design-vue';
import { ref } from 'vue';

defineProps<{ title: string; placement: 'left' | 'right'; width: string }>();
const emit = defineEmits<{ restoreFocus: [] }>();
const open = defineModel<boolean>('open', { required: true });
const content = ref<HTMLElement>();

function afterOpenChange(visible: boolean) {
  if (!visible) {
    emit('restoreFocus');
  } else if (!content.value?.contains(document.activeElement)) {
    content.value?.focus();
  }
}
</script>

<style scoped>
.drawer-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-block-end: 1rem;
}

.drawer-heading h2 {
  margin: 0;
  font-size: 1.125rem;
}
</style>

<template>
  <template v-if="enabled">
    <div v-if="showFirst" class="demo-font-form">
      <slot name="remove" :remove="removeFirst" />
      <slot
        name="form"
        :peer="{ data: peer, change: changePeer }"
        :custom-style="elementFontStyle"
      />
    </div>
    <div class="demo-font-form" data-font-form="remaining">
      <slot name="form" :peer="undefined" :custom-style="elementFontStyle" />
    </div>
    <a :href="licenseUrl">Patrick Hand font license</a>
  </template>
  <slot v-else name="form" :peer="undefined" :custom-style="undefined" />
</template>

<script setup lang="ts">
import fontUrl from '@chobantonov/jsonforms-extended-spec/examples/web-component-fonts/PatrickHand-Regular.ttf?url';
import licenseUrl from '@chobantonov/jsonforms-extended-spec/examples/web-component-fonts/OFL.txt?url';
import { ref, watch } from 'vue';
import { firstFontExample } from '../examples/fontExample';
import type { DemoFormPeer } from '../app/demoFormHost';

const props = defineProps<{ enabled: boolean }>();
defineSlots<{
  remove(props: { remove: () => void }): unknown;
  form(props: { peer?: DemoFormPeer; customStyle?: string }): unknown;
}>();
const showFirst = ref(true);
const peer = ref<DemoFormPeer['data']>({ ...firstFontExample });

watch(
  () => props.enabled,
  (enabled) => {
    if (!enabled) return;
    showFirst.value = true;
    peer.value = { ...firstFontExample };
  },
);

function removeFirst() {
  showFirst.value = false;
}

function changePeer(event: Parameters<DemoFormPeer['change']>[0]) {
  peer.value = event.data;
}

const elementFontStyle = `
  @font-face {
    font-family: "Patrick Hand Shadow Form";
    src: url("${fontUrl}") format("truetype");
    font-display: swap;
  }
  label, input { font-family: "Patrick Hand Shadow Form", cursive !important; }
`;
</script>

<style>
@font-face {
  font-family: 'Patrick Hand Demo Form';
  src: url('@chobantonov/jsonforms-extended-spec/examples/web-component-fonts/PatrickHand-Regular.ttf')
    format('truetype');
  font-display: swap;
}

.demo-font-form label,
.demo-font-form input {
  font-family: 'Patrick Hand Demo Form', cursive;
}
</style>

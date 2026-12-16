<template>
  <svg
    id="Layer_1"
    data-name="Layer 1"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 87.5 100"
    :width="width"
    :height="height"
    :class="play ? 'animate' : null"
  >
    <title>Vuetify Logo</title>
    <polyline :style="{ fill: primaryColor }" points="43.75 0 23.31 0 43.75 48.32" />
    <polygon
      :style="{ fill: primaryLightColor }"
      points="43.75 62.5 43.75 100 0 14.58 22.92 14.58 43.75 62.5"
    />
    <polyline :style="{ fill: primaryDarkColor }" points="43.75 0 64.19 0 43.75 48.32" />
    <polygon
      :style="{ fill: primaryLighterColor }"
      points="64.58 14.58 87.5 14.58 43.75 100 43.75 62.5 64.58 14.58"
    />
  </svg>
</template>

<script lang="ts" setup>
import { themeColorToHex } from '@/plugins/themes';
import { shiftHexColor } from '@chobantonov/jsonforms-vue-demo-common';
import { computed, ref, watch } from 'vue';
import { useTheme } from 'vuetify';

const theme = useTheme();
const props = defineProps<{
  width: string | number;
  height: string | number;
  animate?: boolean;
}>();

const primaryColor = computed(() => themeColorToHex(theme.current.value.colors.primary));
const primaryLightColor = computed(() => shiftHexColor(primaryColor.value, 20));
const primaryDarkColor = computed(() => shiftHexColor(primaryColor.value, -20));
const primaryLighterColor = computed(() => shiftHexColor(primaryColor.value, 40));

const play = ref(props.animate);
if (props.animate) {
  watch(primaryColor, () => {
    play.value = false;

    setTimeout(() => {
      play.value = true;
    }, 10);
  });
}
</script>

<style scoped>
.animate {
  animation: spin 3s ease-in-out;
}

@keyframes spin {
  0% {
    transform: rotateY(0deg);
  }
  100% {
    transform: rotateY(360deg);
  }
}
</style>

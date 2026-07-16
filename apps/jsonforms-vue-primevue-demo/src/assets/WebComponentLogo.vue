<template>
  <svg
    viewBox="0 0 161 132"
    :width="width"
    :height="height"
    :class="{ animate }"
    xmlns="http://www.w3.org/2000/svg"
    focusable="false"
    aria-hidden="true"
  >
    <g fill="none" fill-rule="evenodd">
      <path :fill="primaryDarkerColor" d="M160.6 65.9l-17.4 29.3-24.4-29.7 24.4-28.9z" />
      <path :fill="secondaryColor" d="M141.3 100.2l-26.5-31.7-15.9 26.6 24.7 36.1z" />
      <path :fill="primaryDarkerColor" d="M141 31.4l-26.2 31.8-15.9-26.6L123.6.9z" />
      <path :fill="primaryColor" d="M61.1 31.4H141L123.4.9H78.7z" />
      <path :fill="primaryColor" d="M114.8 63.3H159l-15.9-26.8H98.8" />
      <path :fill="secondaryColor" d="M141.3 100.3H61l17.6 30.5h45z" />
      <path :fill="onSurfaceColor" d="M78.6 130.8L41 65.8 79.1.8H37.9L.4 65.8l37.5 65z" />
      <path :fill="secondaryColor" d="M114.8 68.4H159l-15.9 26.8H98.8" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    width?: string | number;
    height?: string | number;
    animate?: boolean;
    primaryColor?: string;
    secondaryColor?: string;
    onSurfaceColor?: string;
  }>(),
  {
    width: 20,
    height: 20,
    animate: false,
    primaryColor: '#EF562F',
    secondaryColor: '#B4D44E',
    onSurfaceColor: '#111827',
  },
);

const primaryDarkerColor = computed(() => {
  const parsed = Number.parseInt(props.primaryColor.replace('#', ''), 16);
  if (Number.isNaN(parsed)) return props.primaryColor;
  const amount = Math.round(2.55 * 40);
  const channel = (value: number) => Math.min(255, Math.max(0, value - amount));
  const color =
    0x1000000 +
    channel(parsed >> 16) * 0x10000 +
    channel((parsed >> 8) & 0xff) * 0x100 +
    channel(parsed & 0xff);
  return `#${color.toString(16).slice(1).toUpperCase()}`;
});
</script>

<style scoped>
.animate {
  animation: webcomponent-spin 3s ease-in-out infinite;
  transform-origin: center;
  transform-box: fill-box;
}

@keyframes webcomponent-spin {
  to {
    transform: rotateY(360deg);
  }
}
</style>

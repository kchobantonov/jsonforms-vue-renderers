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
import { shiftHexColor } from '../app/hexColor';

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

const primaryDarkerColor = computed(() => shiftHexColor(props.primaryColor, -40));
</script>

<style scoped>
.animate {
  animation: webcomponent-spin 3s ease-in-out infinite;
  transform-origin: center;
  transform-box: fill-box;
}

@media (prefers-reduced-motion: reduce) {
  .animate {
    animation: none;
  }
}

@keyframes webcomponent-spin {
  to {
    transform: rotateY(360deg);
  }
}
</style>

<template>
  <svg
    id="webcomponent-logo"
    data-name="WebComponent Logo"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 161 132"
    :width="width"
    :height="height"
    focusable="false"
    aria-hidden="true"
  >
    <g fill="none" fill-rule="evenodd">
      <path
        fill="color-mix(in srgb, var(--p-primary-color), black 40%)"
        d="M160.6 65.9l-17.4 29.3-24.4-29.7 24.4-28.9z"
      />
      <path
        fill="var(--p-primary-400)"
        d="M141.3 100.2l-26.5-31.7-15.9 26.6 24.7 36.1z"
      />
      <path
        fill="color-mix(in srgb, var(--p-primary-color), black 40%)"
        d="M141 31.4l-26.2 31.8-15.9-26.6L123.6.9z"
      />
      <path fill="var(--p-primary-color)" d="M61.1 31.4H141L123.4.9H78.7z" />
      <path fill="var(--p-primary-color)" d="M114.8 63.3H159l-15.9-26.8H98.8" />
      <path fill="var(--p-primary-400)" d="M141.3 100.3H61l17.6 30.5h45z" />
      <path
        fill="var(--p-text-color)"
        d="M78.6 130.8L41 65.8 79.1.8H37.9L.4 65.8l37.5 65z"
      />
      <path fill="var(--p-primary-400)" d="M114.8 68.4H159l-15.9 26.8H98.8" />
    </g>
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    width?: string | number;
    height?: string | number;
  }>(),
  {
    width: 100,
    height: 100,
  },
);
</script>

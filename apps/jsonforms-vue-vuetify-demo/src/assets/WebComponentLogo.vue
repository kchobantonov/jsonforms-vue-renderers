<template>
  <WebComponentLogo
    :width="width"
    :height="height"
    :animate="animate"
    :primary-color="primaryColor"
    :secondary-color="secondaryColor"
    :on-surface-color="onSurfaceColor"
  />
</template>

<script lang="ts" setup>
import { themeColorToHex } from '@/plugins/themes';
import { WebComponentLogo } from '@chobantonov/jsonforms-vue-demo-common';
import { computed } from 'vue';
import { useTheme } from 'vuetify';

withDefaults(
  defineProps<{ width?: string | number; height?: string | number; animate?: boolean }>(),
  {
    width: 100,
    height: 100,
    animate: false,
  },
);

const theme = useTheme();
const primaryColor = computed(() => themeColorToHex(theme.current.value.colors.primary));
const secondaryColor = computed(() =>
  themeColorToHex(theme.current.value.colors.secondary ?? '#b4d44e'),
);
const onSurfaceColor = computed(() =>
  themeColorToHex(theme.current.value.colors['on-surface'] ?? '#000000'),
);
</script>

<script setup lang="ts">
import VuetifyLogo from '../assets/VuetifyLogo.vue';
import { useAppStore } from '../store';

const appStore = useAppStore();
const openFirstExample = () => {
  const first = appStore.examples[0];
  if (first) appStore.exampleName = first.name;
};
</script>

<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12" class="text-center">
        <VuetifyLogo height="200" width="200" animate></VuetifyLogo
      ></v-col>
      <v-col cols="12" class="text-center">
        <h1 class="text-h2 font-weight-bold mb-3">
          JSON Forms Vuetify Renderers
        </h1>
        <h2 class="text-h4 font-weight-bold mb-3">More Forms. Less Code.</h2>
        <p class="text-body-1 text-medium-emphasis mx-auto mb-6 home-copy">
          Explore the Vue 3 Vuetify renderer set, extended renderers, and the
          equivalent web component using the examples in the navigation drawer.
        </p>
        <v-btn color="primary" size="large" @click="openFirstExample"
          >Open an example</v-btn
        >
      </v-col>
    </v-row>
  </v-container>
</template>

<style scoped>
.home-copy {
  max-width: 42rem;
}
</style>

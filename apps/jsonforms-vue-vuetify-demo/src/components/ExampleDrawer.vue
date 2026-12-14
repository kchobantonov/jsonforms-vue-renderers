<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue';
import { useDisplay } from 'vuetify';
import type { VTextField } from 'vuetify/components';
import { useAppStore } from '../store';

const emit = defineEmits<{ restoreFocus: [] }>();
const appStore = useAppStore();
const { mobile } = useDisplay();
const search = ref('');
const searchField = useTemplateRef<VTextField>('searchField');

const filteredExamples = computed(() => {
  const query = search.value.trim().toLowerCase();
  return appStore.examples.filter((example) => example.label.toLowerCase().includes(query));
});

watch(
  [() => appStore.drawer, mobile, searchField],
  ([open, compact, field], [wasOpen]) => {
    if (!compact) return;
    if (open) field?.focus();
    else if (wasOpen) emit('restoreFocus');
  },
  { flush: 'post' },
);

function openExample(name: string) {
  appStore.activeTab = 'demo';
  appStore.exampleName = name;
  if (mobile.value) appStore.drawer = false;
}

function closeMobileNavigation() {
  if (mobile.value) appStore.drawer = false;
}
</script>

<template>
  <v-navigation-drawer
    id="example-navigation"
    v-model="appStore.drawer"
    location="start"
    :tag="mobile ? 'aside' : 'nav'"
    :role="mobile ? 'dialog' : undefined"
    :aria-modal="mobile || undefined"
    aria-label="Examples"
    :aria-hidden="!appStore.drawer"
    :retain-focus="mobile"
    disable-resize-watcher
    @keydown.esc="closeMobileNavigation"
  >
    <template #prepend>
      <v-toolbar title="Examples" density="compact" color="transparent">
        <template v-if="mobile" #append>
          <v-btn
            v-tooltip="'Close navigation'"
            icon="$close"
            variant="text"
            aria-label="Close navigation"
            @click="closeMobileNavigation"
          />
        </template>
      </v-toolbar>
      <v-divider />
      <v-text-field
        ref="searchField"
        v-model="search"
        clearable
        density="compact"
        label="Search examples"
        hide-details
        class="ma-3"
      />
    </template>
    <v-list v-if="filteredExamples.length" density="compact" nav>
      <v-list-item
        v-for="example in filteredExamples"
        :key="example.name"
        :value="example.name"
        :active="appStore.exampleName === example.name"
        :aria-current="appStore.exampleName === example.name ? 'page' : undefined"
        link
        color="primary"
        @click="openExample(example.name)"
      >
        <v-list-item-title class="text-wrap">{{ example.label }}</v-list-item-title>
      </v-list-item>
    </v-list>
    <p v-else role="status" class="ma-3">No examples match your search.</p>
  </v-navigation-drawer>
</template>

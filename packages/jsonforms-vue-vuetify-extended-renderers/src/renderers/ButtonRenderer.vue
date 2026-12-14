<template>
  <v-btn
    v-if="button.visible"
    :disabled="!button.enabled || loading"
    :loading="loading"
    :color="button.color"
    v-bind="vuetifyProps('v-btn')"
    :style="{ inlineSize: button.fullWidth ? '100%' : undefined }"
    :icon="button.icon !== undefined"
    @click="click"
  >
    <v-icon v-if="button.icon">{{ button.icon }}</v-icon>
    <span v-if="button.label">{{ button.label }}</span>
  </v-btn>
</template>

<script lang="ts">
import { usePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';
import { rendererProps, useTranslator, type RendererProps } from '@jsonforms/vue';
import { defineComponent, ref } from 'vue';
import { VBtn, VIcon } from 'vuetify/components';
import { type ActionEvent } from '../core';
import { useFormContext, useJsonFormsButton, useVuetifyButton, type ButtonElement } from '../util';

const controlRenderer = defineComponent({
  name: 'button-renderer',
  components: {
    VBtn,
    VIcon,
  },
  props: {
    ...rendererProps<ButtonElement>(),
  },
  setup(props: RendererProps<ButtonElement>) {
    const t = useTranslator();
    const button = useVuetifyButton(useJsonFormsButton(props));
    const formContext = useFormContext();

    const loading = ref(false);

    return {
      ...button,
      t,
      formContext,
      loading,
      resolvePendingEdits: usePendingEdits().resolve,
    };
  },
  methods: {
    async click() {
      if (this.loading || !this.button.enabled) return;
      const element = this.$el as Element;
      this.loading = true;

      try {
        if (!(await this.resolvePendingEdits()) || !this.button.enabled || !this.button.visible)
          return;
        if (this.button.action !== undefined) {
          await this.formContext.fireActionEvent?.(
            this.button.action,
            this.button.params ? { ...this.button.params } : {},
            element,
            this.button.uischema,
          );
        } else if (this.button.script) {
          const source: ActionEvent = {
            action: this.button.action,
            context: this.formContext,
            // the action parameters passes from the UI schema
            params: this.button.params ? { ...this.button.params } : {},
            $el: element,
            element: this.button.uischema,
          };
          await this.runScript(source);
        }
      } finally {
        this.loading = false;
      }
    },
  },
});

export default controlRenderer;
</script>

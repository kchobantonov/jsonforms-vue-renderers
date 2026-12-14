<template>
  <div class="editor-panel panel">
    <div class="editor-heading">
      <h2>{{ title }}</h2>
      <div class="action-row">
        <Tooltip>
          <TooltipTrigger as-child>
            <Button
              variant="outline"
              size="icon"
              type="button"
              :aria-label="`Reload ${title}`"
              @click="emit('reload')"
            >
              <RotateCcwIcon aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Reload {{ title }}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger as-child>
            <Button size="icon" type="button" :aria-label="`Apply ${title}`" @click="emit('apply')">
              <SaveIcon aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Apply {{ title }}</TooltipContent>
        </Tooltip>
      </div>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <MonacoEditor v-model="model" :dark="dark" />
  </div>
</template>

<script setup lang="ts">
import { MonacoEditor } from '@chobantonov/jsonforms-vue-demo-common';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
import { RotateCcwIcon, SaveIcon } from '@lucide/vue';

defineProps<{ title: string; dark?: boolean; error?: string }>();
const emit = defineEmits<{ reload: []; apply: [] }>();
const model = defineModel<string>({ required: true });
</script>

<template>
  <div v-if="control.visible">
    <combinator-properties
      :schema="control.schema"
      combinatorKeyword="oneOf"
      :path="path"
      :rootSchema="control.rootSchema"
    />

    <Tabs
      v-model:value="selectIndex"
      @update:model-value="handleTabChange"
      :disabled="!isControlEditable(control)"
    >
      <TabList>
        <Tab
          v-for="(oneOfRenderInfo, oneOfIndex) in oneOfRenderInfos"
          :key="`${control.path}-${oneOfRenderInfos.length}-${oneOfIndex}`"
          :value="oneOfIndex"
        >
          {{ oneOfRenderInfo.label }}
        </Tab>
      </TabList>

      <TabPanels>
        <TabPanel
          v-for="(oneOfRenderInfo, oneOfIndex) in oneOfRenderInfos"
          :key="`${control.path}-${oneOfRenderInfos.length}-${oneOfIndex}`"
          :value="oneOfIndex"
        >
          <dispatch-renderer
            v-if="selectedIndex === oneOfIndex"
            :schema="oneOfRenderInfo.schema"
            :uischema="oneOfRenderInfo.uischema"
            :path="control.path"
            :renderers="control.renderers"
            :cells="control.cells"
            :enabled="control.enabled"
            :readonly="control.readonly"
          />
        </TabPanel>
      </TabPanels>
    </Tabs>

    <Dialog
      v-model:visible="dialog"
      modal
      :closable="false"
      :maximizable="false"
      append-to="self"
    >
      <Card>
        <template #title>
          {{ control.translations.clearDialogTitle }}
        </template>
        <template #content>
          {{ control.translations.clearDialogMessage }}
        </template>
        <template #footer>
          <div class="jsonforms-primevue-dialog-footer">
            <Button
              label="Cancel"
              text
              @click="cancel"
              data-testid="clear-dialog-decline"
            >
              {{ control.translations.clearDialogDecline }}
            </Button>
            <Button
              label="Confirm"
              text
              ref="confirm"
              @click="confirm"
              data-testid="clear-dialog-accept"
            >
              {{ control.translations.clearDialogAccept }}
            </Button>
          </div>
        </template>
      </Card>
    </Dialog>
  </div>
</template>

<script lang="ts">
import {
  type CombinatorSubSchemaRenderInfo,
  type ControlElement,
  createCombinatorRenderInfos,
  createDefaultValue,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  type RendererProps,
  useJsonFormsOneOfControl,
} from '@jsonforms/vue';
import { defineComponent, ref } from 'vue';
import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';
import TabPanels from 'primevue/tabpanels';
import TabPanel from 'primevue/tabpanel';
import Dialog from 'primevue/dialog';
import Card from 'primevue/card';
import Button from 'primevue/button';
import { CombinatorProperties } from './components';
import {
  isControlEditable,
  useCombinatorTranslations,
  usePrimeVueControl,
} from '../util';

const controlRenderer = defineComponent({
  name: 'one-of-renderer',
  components: {
    DispatchRenderer,
    CombinatorProperties,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
    Dialog,
    Card,
    Button,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const input = useJsonFormsOneOfControl(props);
    const control = input.control.value;

    const selectedIndex = ref(control.indexOfFittingSchema || 0);
    const selectIndex = ref(selectedIndex.value);
    const newSelectedIndex = ref(0);
    const dialog = ref(false);

    return {
      ...useCombinatorTranslations(usePrimeVueControl(input)),
      isControlEditable,
      selectedIndex,
      selectIndex,
      dialog,
      newSelectedIndex,
    };
  },
  computed: {
    oneOfRenderInfos(): CombinatorSubSchemaRenderInfo[] {
      const result = createCombinatorRenderInfos(
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        this.control.schema.oneOf!,
        this.control.rootSchema,
        'oneOf',
        this.control.uischema,
        this.control.path,
        this.control.uischemas,
      );
      return result.filter((info) => info.uischema);
    },
  },
  methods: {
    handleTabChange(): void {
      this.newSelectedIndex = this.selectIndex;
      // revert back to the orginal value until the dialog is done
      this.selectIndex = this.selectedIndex;

      if (this.control.data === undefined) {
        this.openNewTab(this.newSelectedIndex);
      } else {
        this.dialog = true;
        this.$nextTick(() => {
          // cast to 'any' instead of 'Vue' because of Typescript problems (excessive stack depth when comparing types) during rollup build
          ((this.$refs.confirm as any).$el as HTMLElement).focus();
        });
      }
    },
    confirm(): void {
      this.openNewTab(this.newSelectedIndex);
      this.dialog = false;
    },
    cancel(): void {
      this.dialog = false;
    },
    openNewTab(newIndex: number): void {
      this.handleChange(
        this.control.path,
        createDefaultValue(
          this.oneOfRenderInfos[newIndex].schema,
          this.control.rootSchema,
        ),
      );
      this.selectIndex = newIndex;
      this.selectedIndex = newIndex;
    },
  },
});

export default controlRenderer;
</script>

<style scoped>
.jsonforms-primevue-dialog-footer {
  display: flex;
  justify-content: flex-end;
}
</style>

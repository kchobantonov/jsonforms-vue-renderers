import type { ValidationMode } from '@jsonforms/core';
import { computed, reactive, ref, watch, type Ref } from 'vue';
import type { DemoMode } from './demoFormHost';
import type { DemoEditorKind } from './editorValue';
import { demoEditorTabs } from './useDemoEditorModels';
import type { DemoValidationSummary } from './validation';
import { demoBrowserLocale } from './preferenceStorage';

export const demoModeOptions: { label: string; value: DemoMode }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];
export const demoValidationOptions: { label: string; value: ValidationMode }[] = [
  { label: 'Validate and show', value: 'ValidateAndShow' },
  { label: 'Validate and hide', value: 'ValidateAndHide' },
  { label: 'No validation', value: 'NoValidation' },
];
export const demoLayoutOptions = [
  { label: 'Default', value: '' },
  { label: 'Demo and data', value: 'demo-and-data' },
];

export const demoLocaleOptions = [
  { label: 'English (en)', value: 'en' },
  { label: 'German (de)', value: 'de' },
  { label: 'Bulgarian (bg)', value: 'bg' },
  { label: 'Browser language', value: demoBrowserLocale },
];

export interface DemoSettingsState {
  open: boolean;
  mode: DemoMode;
  layout: '' | 'demo-and-data';
  rtl: boolean;
  locale: string;
  validationMode: ValidationMode;
  readonly: boolean;
  filterKeywords: string;
}

type DemoSettingsRefs = {
  [Key in Exclude<keyof DemoSettingsState, 'open'>]: Ref<DemoSettingsState[Key]>;
};

export function useDemoSettings(formOnly: Readonly<Ref<boolean>>, settings: DemoSettingsRefs) {
  const settingsOpen = ref(false);
  watch(formOnly, (hidden) => {
    if (hidden) settingsOpen.value = false;
  });
  const settingsState: DemoSettingsState = reactive({ open: settingsOpen, ...settings });
  return { settingsOpen, settingsState };
}

type EditorTab = { key: DemoEditorKind; label: string };

export interface DemoWorkspaceProps {
  title: string;
  tabs: EditorTab[];
  layout: string;
  rtl: boolean;
  formOnly?: boolean;
  validation: DemoValidationSummary;
}

export function useDemoWorkspaceProps(options: {
  activeTab: Ref<string>;
  layout: Readonly<Ref<string>>;
  rtl: Readonly<Ref<boolean>>;
  formOnly: Readonly<Ref<boolean>>;
  validation: Readonly<Ref<DemoValidationSummary>>;
}) {
  const { activeTab, layout, rtl, formOnly, validation } = options;
  const tabs = useDemoEditorTabs(layout, activeTab);
  return computed(() => ({
    tabs: tabs.value,
    layout: layout.value,
    rtl: rtl.value,
    formOnly: formOnly.value,
    validation: validation.value,
  }));
}

export interface DemoWorkspaceSlots {
  demo(): void;
  editor(props: { tab: EditorTab }): void;
}

export function useVisibleDemoTab(activeTab: Ref<string>, formOnly: () => boolean) {
  return computed({
    get: () => (formOnly() ? 'demo' : activeTab.value),
    set: (tab: string) => {
      if (!formOnly()) activeTab.value = tab;
    },
  });
}

export function useDemoEditorTabs(layout: Readonly<Ref<string>>, activeTab: Ref<string>) {
  watch(
    [layout, activeTab],
    ([currentLayout, tab]) => {
      if (currentLayout === 'demo-and-data' && tab === 'data') activeTab.value = 'demo';
    },
    { immediate: true },
  );
  return computed(() =>
    layout.value === 'demo-and-data'
      ? demoEditorTabs.filter((tab) => tab.key !== 'data')
      : demoEditorTabs,
  );
}

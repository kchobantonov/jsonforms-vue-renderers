import type { ValidationMode } from '@jsonforms/core';
import { computed, watch, type Ref } from 'vue';
import type { DemoMode } from './demoFormHost';
import type { DemoEditorKind } from './editorValue';
import { demoEditorTabs } from './useDemoEditorModels';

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

export const demoLocaleOptions = () => [
  { label: 'English (en)', value: 'en' },
  { label: 'German (de)', value: 'de' },
  { label: 'Bulgarian (bg)', value: 'bg' },
  { label: 'Browser language', value: navigator.language },
];

type EditorTab = { key: DemoEditorKind; label: string };

export interface DemoWorkspaceProps {
  tabs: EditorTab[];
  layout: string;
  rtl: boolean;
  errorCount: number;
  messages: string[];
}

export interface DemoWorkspaceSlots {
  demo(): void;
  editor(props: { tab: EditorTab }): void;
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

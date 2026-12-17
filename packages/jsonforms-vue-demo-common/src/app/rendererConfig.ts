const rendererDefaults = {
  restrict: true,
  trim: false,
  showUnfocusedDescription: false,
  hideRequiredAsterisk: false,
  collapseNewItems: false,
  breakHorizontal: false,
  initCollapsed: false,
  hideAvatar: false,
  hideArraySummaryValidation: false,
  enableFilterErrorsBeforeTouch: false,
  filterErrorKeywordsBeforeTouch: ['required'],
  allowAdditionalPropertiesIfMissing: false,
  hideCheckboxLabel: false,
};

export type DemoRendererConfig = typeof rendererDefaults;

export function resolveRendererConfig(
  authored: Record<string, unknown> | undefined,
  overrides: Partial<DemoRendererConfig>,
) {
  return { ...rendererDefaults, ...authored, ...overrides };
}

export const demoRendererToggles = [
  { key: 'hideRequiredAsterisk', label: 'Hide required asterisk' },
  { key: 'showUnfocusedDescription', label: 'Show unfocused description' },
  { key: 'restrict', label: 'Restrict' },
  { key: 'collapseNewItems', label: 'Collapse new array items' },
  { key: 'hideArraySummaryValidation', label: 'Hide array summary validation' },
  { key: 'initCollapsed', label: 'Collapse arrays initially' },
  { key: 'hideAvatar', label: 'Hide array item avatar' },
  { key: 'trim', label: 'Trim text values' },
  { key: 'breakHorizontal', label: 'Break horizontal layouts' },
  { key: 'enableFilterErrorsBeforeTouch', label: 'Enable filter errors before touch' },
  { key: 'allowAdditionalPropertiesIfMissing', label: 'Allow additional properties by default' },
  { key: 'hideCheckboxLabel', label: 'Hide checkbox labels' },
] as const satisfies readonly {
  key: Exclude<keyof DemoRendererConfig, 'filterErrorKeywordsBeforeTouch'>;
  label: string;
}[];

export type DemoRendererToggle = (typeof demoRendererToggles)[number]['key'];

const rendererDefaults = {
  restrict: true,
  trim: false,
  showUnfocusedDescription: false,
  hideRequiredAsterisk: true,
  collapseNewItems: false,
  breakHorizontal: false,
  initCollapsed: false,
  hideAvatar: false,
  hideArraySummaryValidation: false,
  enableFilterErrorsBeforeTouch: false,
  filterErrorKeywordsBeforeTouch: ['required'],
  allowAdditionalPropertiesIfMissing: false,
};

export type RendererConfig = typeof rendererDefaults;

export function resolveRendererConfig(
  authored: Record<string, unknown> | undefined,
  overrides: Partial<RendererConfig>,
) {
  return { ...rendererDefaults, ...authored, ...overrides };
}

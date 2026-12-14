export interface DetailPaneOptions {
  visible: boolean;
  orientation: 'right' | 'bottom';
  resizable: boolean;
  label: string;
  container?: HTMLElement;
  stacked?: boolean;
  initialSize?: number;
  minSize?: number;
  maxSize?: number;
}

export const defaultDetailPaneSizes = { initialSize: 60, minSize: 25, maxSize: 75 };

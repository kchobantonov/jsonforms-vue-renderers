import { ref, watchEffect, type ComponentPublicInstance, type Ref } from 'vue';

export function usePaneStacking(
  frame: Readonly<Ref<HTMLElement | null | undefined>>,
  isNarrow: (width: number, frame: HTMLElement) => boolean,
) {
  const stacked = ref(false);
  watchEffect((onCleanup) => {
    const element = frame.value;
    if (!element) return;
    const update = (width: number) => {
      stacked.value = isNarrow(width, element);
    };
    update(element.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => update(entry.contentRect.width));
    observer.observe(element);
    onCleanup(() => observer.disconnect());
  });
  return stacked;
}

interface SplitPanePairOptions {
  label: string;
  primaryPaneId?: string;
  enabled: boolean;
  minSize: number;
  maxSize: number;
  horizontal?: boolean;
}

export function useSplitPanePair(
  splitter: Ref<ComponentPublicInstance | null | undefined>,
  initialSize: number,
  options: () => SplitPanePairOptions,
) {
  const size = ref(initialSize);
  const divider = ref<HTMLElement>();

  watchEffect((onCleanup) => {
    const root = splitter.value?.$el;
    if (!(root instanceof HTMLElement)) return;

    const findDivider = () => {
      divider.value =
        root.querySelector<HTMLElement>(':scope > .splitpanes__splitter') ?? undefined;
    };
    const observer = new MutationObserver(findDivider);
    observer.observe(root, { childList: true });
    findDivider();
    onCleanup(() => {
      observer.disconnect();
      divider.value = undefined;
    });
  });

  watchEffect(() => {
    const handle = divider.value;
    if (!handle) return;
    const { label, primaryPaneId, enabled, minSize, maxSize, horizontal } = options();
    handle.tabIndex = enabled ? 0 : -1;
    handle.hidden = !enabled;
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-label', label);
    handle.setAttribute('aria-orientation', horizontal ? 'horizontal' : 'vertical');
    if (enabled && primaryPaneId) handle.setAttribute('aria-controls', primaryPaneId);
    else handle.removeAttribute('aria-controls');
    handle.setAttribute('aria-valuemin', String(minSize));
    handle.setAttribute('aria-valuemax', String(maxSize));
    handle.setAttribute('aria-valuenow', String(Math.round(size.value)));
  });

  function rememberSize(panes: { size: number }[]) {
    if (options().enabled && panes.length === 2) size.value = panes[0].size;
  }

  function resizeWithKeyboard(event: KeyboardEvent) {
    const handle = divider.value;
    const { enabled, minSize, maxSize, horizontal } = options();
    if (!handle || event.target !== handle || !enabled) return;
    const step = !horizontal && getComputedStyle(handle).direction === 'rtl' ? -3 : 3;
    const sizes: Record<string, number> = {
      [horizontal ? 'ArrowUp' : 'ArrowLeft']: size.value - step,
      [horizontal ? 'ArrowDown' : 'ArrowRight']: size.value + step,
      Home: minSize,
      End: maxSize,
    };
    if (!Object.prototype.hasOwnProperty.call(sizes, event.key)) return;
    event.preventDefault();
    size.value = Math.min(maxSize, Math.max(minSize, sizes[event.key]));
  }

  return { size, rememberSize, resizeWithKeyboard };
}

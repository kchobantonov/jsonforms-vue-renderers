type Axis = 'width' | 'height';

function measureLength(host: HTMLElement, value: string, axis: Axis, fallback: number) {
  if (value.endsWith('px')) {
    const pixels = Number(value.slice(0, -2));
    if (Number.isFinite(pixels)) return pixels;
  }
  if (value === 'auto' || value === 'none' || !CSS.supports(axis, value)) return fallback;
  const probe = host.ownerDocument.createElement('div');
  probe.style.cssText =
    'position:absolute;visibility:hidden;pointer-events:none;box-sizing:border-box';
  probe.style[axis] = value;
  host.append(probe);
  const pixels = probe.getBoundingClientRect()[axis];
  probe.remove();
  return pixels;
}

function paneSize(pane: HTMLElement, host: HTMLElement, axis: Axis) {
  const vertical = axis === 'height';
  const style = getComputedStyle(pane);
  const size = pane.getBoundingClientRect()[axis];
  const min = measureLength(host, vertical ? style.minHeight : style.minWidth, axis, 0);
  const max = measureLength(host, vertical ? style.maxHeight : style.maxWidth, axis, Infinity);
  return { index: Number(pane.dataset.splitPane), size, min, max: Math.max(min, max) };
}

export function measureSplitterPair(divider: HTMLElement, axis: Axis) {
  const first = paneSize(
    divider.previousElementSibling as HTMLElement,
    divider.parentElement!,
    axis,
  );
  const second = paneSize(divider.nextElementSibling as HTMLElement, divider.parentElement!, axis);
  const total = first.size + second.size;
  const lower = Math.min(first.size, Math.max(first.min, total - second.max));
  const upper = Math.max(first.size, Math.min(first.max, total - second.min));
  return { first, second, total, lower, upper };
}

export function resizeSplitterPair(
  pair: ReturnType<typeof measureSplitterPair>,
  requested: number,
) {
  const first = Math.min(pair.upper, Math.max(pair.lower, requested));
  return [first, pair.total - first] as const;
}

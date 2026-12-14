import { computed, nextTick, ref, type Ref } from 'vue';
import type { DetailDialogOptions } from '../collections/rowDetails';

function cssSize(size: number | string | undefined) {
  return typeof size === 'number' ? `${size}px` : size;
}

const keyboardOffsets: Record<string, [number, number]> = {
  ArrowLeft: [-16, 0],
  ArrowRight: [16, 0],
  ArrowUp: [0, -16],
  ArrowDown: [0, 16],
};

export function useDetailDialogGeometry(
  element: Ref<HTMLDialogElement | undefined>,
  options: () => DetailDialogOptions,
) {
  const maximized = ref(false);
  const position = ref({ x: 0, y: 0 });
  const size = ref<{ width: number; height: number }>();
  const drag = ref<{
    mode: 'move' | 'size';
    pointer: number;
    origin: { x: number; y: number };
    rect: DOMRect;
    position: { x: number; y: number };
    inlineEnd: 1 | -1;
  }>();
  const style = computed(() => ({
    '--detail-width': cssSize(size.value?.width ?? options().width),
    '--detail-height': cssSize(size.value?.height ?? options().height),
    '--detail-x': `${maximized.value ? 0 : position.value.x}px`,
    '--detail-y': `${maximized.value ? 0 : position.value.y}px`,
  }));

  function start(mode: 'move' | 'size', event: PointerEvent) {
    if (maximized.value || event.button !== 0 || !event.isPrimary || !element.value) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    drag.value = {
      mode,
      pointer: event.pointerId,
      origin: { x: event.clientX, y: event.clientY },
      rect: element.value.getBoundingClientRect(),
      position: position.value,
      inlineEnd: getComputedStyle(element.value).direction === 'rtl' ? -1 : 1,
    };
  }

  function move(event: PointerEvent) {
    const active = drag.value;
    if (active?.pointer !== event.pointerId) return;
    const x = event.clientX - active.origin.x;
    const y = event.clientY - active.origin.y;
    if (active.mode === 'move') {
      position.value = { x: active.position.x + x, y: active.position.y + y };
      clamp();
      return;
    }
    // Anchor the block-start and inline-start edges while drawing the trailing corner.
    const room = active.inlineEnd === 1 ? window.innerWidth - active.rect.left : active.rect.right;
    const width = Math.min(room - 12, Math.max(260, active.rect.width + x * active.inlineEnd));
    const height = Math.min(
      window.innerHeight - active.rect.top - 12,
      Math.max(180, active.rect.height + y),
    );
    setCornerSize(width, height, active.rect, active.position, active.inlineEnd);
  }

  function clamp() {
    if (!element.value || maximized.value) return;
    const { width, height } = element.value.getBoundingClientRect();
    const limitX = Math.max(0, (window.innerWidth - width) / 2 - 12);
    const limitY = Math.max(0, (window.innerHeight - height) / 2 - 12);
    position.value = {
      x: Math.min(limitX, Math.max(-limitX, position.value.x)),
      y: Math.min(limitY, Math.max(-limitY, position.value.y)),
    };
  }

  function moveWithKeyboard(event: KeyboardEvent) {
    const delta = keyboardOffsets[event.key];
    if (maximized.value || !Array.isArray(delta)) return;
    event.preventDefault();
    position.value = { x: position.value.x + delta[0], y: position.value.y + delta[1] };
    clamp();
  }

  function setCornerSize(
    width: number,
    height: number,
    rect: DOMRect,
    origin: { x: number; y: number },
    inlineEnd: 1 | -1,
  ) {
    size.value = { width, height };
    position.value = {
      x: origin.x + ((width - rect.width) / 2) * inlineEnd,
      y: origin.y + (height - rect.height) / 2,
    };
  }

  function resizeWithKeyboard(event: KeyboardEvent) {
    const dialog = element.value;
    if (!dialog || maximized.value) return;
    const delta = keyboardOffsets[event.key];
    if (!Array.isArray(delta)) return;
    event.preventDefault();
    const rect = dialog.getBoundingClientRect();
    const inlineEnd = getComputedStyle(dialog).direction === 'rtl' ? -1 : 1;
    const width = Math.min(
      window.innerWidth - 24,
      Math.max(260, rect.width + delta[0] * inlineEnd),
    );
    const height = Math.min(window.innerHeight - 24, Math.max(180, rect.height + delta[1]));
    setCornerSize(width, height, rect, position.value, inlineEnd);
    void nextTick(clamp);
  }

  return {
    maximized,
    style,
    start,
    move,
    clamp,
    moveWithKeyboard,
    resizeWithKeyboard,
    stop: () => {
      drag.value = undefined;
    },
  };
}

<template>
  <div
    ref="root"
    data-signature-control
    role="group"
    :aria-label="control.label"
    :aria-describedby="inspectionDescription"
    :aria-invalid="invalidAttribute"
    :tabindex="inspectable ? 0 : -1"
    @keydown.esc="dismiss"
  >
    <div
      ref="frame"
      class="frame"
      data-signature-frame
      :data-active="activeAttribute"
      :data-invalid="invalidAttribute"
      :style="{ height: `${signatureHeight}px` }"
    >
      <canvas
        v-if="session"
        ref="canvas"
        data-signature-surface
        :aria-label="message('surface')"
        :aria-describedby="`${control.id}-signature-status`"
        :width="session.size.width"
        :height="session.size.height"
        :class="{ 'themed-ink': session.pen.themedInk }"
        :style="{
          '--signature-aspect-ratio': session.size.width / session.size.height,
          backgroundColor: session.pen.background,
        }"
      />
      <img
        v-else-if="visiblePreview"
        :key="preview"
        :id="previewId"
        :src="preview"
        :alt="message('preview')"
        :class="{ 'themed-ink': themedImage === preview }"
        @load="imageLoaded"
        @error="failedImage = preview"
      />
      <span v-else-if="showPreviewStatus" :id="previewId" class="feedback" role="status">
        {{ message(hasValue ? 'previewError' : 'empty') }}
      </span>
      <slot v-else name="action" v-bind="startAction" />
    </div>
    <template v-if="session">
      <span :id="`${control.id}-signature-status`" class="visually-hidden" role="status">
        {{ draftStatus }}
      </span>
      <div v-if="feedback" role="alert">{{ message(feedback) }}</div>
      <div class="actions">
        <slot
          name="action"
          :text="message('clearDrawing')"
          :attrs="{ disabled: draftActionDisabled, onClick: clear }"
        />
        <div class="trailing">
          <slot
            name="action"
            :text="message('cancel')"
            :attrs="{ 'data-signature-action': 'cancel', onClick: close }"
          />
          <slot
            name="action"
            :text="message('accept')"
            :attrs="{ disabled: draftActionDisabled, onClick: accept }"
            primary
          />
        </div>
      </div>
    </template>
    <div v-else-if="canReplace" class="actions">
      <div class="trailing">
        <slot
          v-if="clearable"
          name="action"
          text="×"
          :attrs="{ 'aria-label': message('remove'), title: message('remove'), onClick: remove }"
        />
        <slot name="action" v-bind="startAction" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  isControlEditable,
  isReadonlyInputDisabled,
  presentationUrl,
  type UrlPolicy,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useJsonForms, type useJsonFormsControl } from '@jsonforms/vue';
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue';
import {
  hasDefaultSignatureInk,
  isSignatureImage,
  mountSignatureCanvas,
  resolveSignaturePen,
  signatureCanvasSize,
  signatureHeight,
} from './signatureCanvas';

const props = defineProps<{
  control: Pick<
    ReturnType<typeof useJsonFormsControl>['control']['value'],
    'id' | 'path' | 'label' | 'data' | 'enabled' | 'readonly' | 'errors' | 'config' | 'visible'
  >;
  clearable: boolean;
  feedbackId?: string;
  options: Record<string, unknown>;
}>();
defineSlots<{
  action(props: {
    text: string;
    primary?: boolean;
    attrs: {
      id?: string;
      title?: string;
      disabled?: boolean;
      'aria-label'?: string;
      'aria-describedby'?: string;
      'aria-invalid'?: boolean;
      'data-signature-action'?: string;
      onClick(): void;
    };
  }): unknown;
}>();
const emit = defineEmits<{ change: [value: string | undefined] }>();
const form = useJsonForms(true);

const messages = {
  sign: ['Tap to sign', 'Натиснете, за да подпишете'],
  replace: ['Sign again', 'Подпишете отново'],
  surface: ['Signature drawing surface', 'Поле за рисуване на подпис'],
  preview: ['Saved signature', 'Запазен подпис'],
  previewError: ['Signature preview unavailable.', 'Прегледът на подписа е недостъпен.'],
  empty: ['No signature', 'Няма подпис'],
  draftReady: ['Signature draft ready', 'Черновата на подписа е готова'],
  draftEmpty: ['Signature draft is empty', 'Черновата на подписа е празна'],
  saving: ['Saving signature', 'Запазване на подписа'],
  clearDrawing: ['Clear drawing', 'Изчисти рисунката'],
  cancel: ['Cancel', 'Отказ'],
  accept: ['Accept', 'Приеми'],
  remove: ['Remove saved signature', 'Премахни запазения подпис'],
  drawingError: [
    'The drawing surface could not be opened.',
    'Полето за рисуване не може да се отвори.',
  ],
  exportError: ['The signature could not be saved.', 'Подписът не може да бъде запазен.'],
} as const;

function message(key: keyof typeof messages) {
  const locale = form?.i18n?.locale;
  const fallback = messages[key][locale?.split(/[-_]/)[0] === 'bg' ? 1 : 0];
  return form?.i18n?.translate?.(`signature.${key}`, fallback) ?? fallback;
}

const root = useTemplateRef('root');
const frame = useTemplateRef('frame');
const canvas = useTemplateRef('canvas');
const session = shallowRef<{
  path: string;
  value: unknown;
  pen: ReturnType<typeof resolveSignaturePen>;
  size: ReturnType<typeof signatureCanvasSize>;
}>();
const hasInk = ref(false);
const accepting = ref(false);
const feedback = ref<'drawingError' | 'exportError'>();
const failedImage = ref<string>();
const themedImage = ref<string>();
let drawing: ReturnType<typeof mountSignatureCanvas>;

const draftActionDisabled = computed(() => !hasInk.value || accepting.value);
const draftStatus = computed(() =>
  message(accepting.value ? 'saving' : hasInk.value ? 'draftReady' : 'draftEmpty'),
);
const editable = computed(() => props.control.visible && isControlEditable(props.control));
const inspectable = computed(
  () => props.control.visible && props.control.readonly && !isReadonlyInputDisabled(props.control),
);
const previewId = computed(() => `${props.control.id}-signature-preview`);
const policy = computed<UrlPolicy | undefined>(
  () => props.control.config?.jsonformsExtended?.security?.urlPolicy,
);
const hasValue = computed(() => props.control.data != null && props.control.data !== '');
const preview = computed(() =>
  isSignatureImage(props.control.data)
    ? presentationUrl(props.control.data, policy.value, 'image')
    : undefined,
);
const visiblePreview = computed(() => !!preview.value && failedImage.value !== preview.value);
const showPreviewStatus = computed(() => hasValue.value || !editable.value);
const canReplace = computed(() => editable.value && hasValue.value);
const activeAttribute = computed(() => (session.value ? true : undefined));
const invalidAttribute = computed(() => (props.control.errors ? true : undefined));
const inspectionDescription = computed(() => {
  const previewDescription = inspectable.value ? previewId.value : undefined;
  return [props.feedbackId, previewDescription].filter(Boolean).join(' ') || undefined;
});
const startAction = computed(() => {
  const text = message(hasValue.value ? 'replace' : 'sign');
  return {
    text,
    attrs: {
      id: `${props.control.id}-input`,
      'aria-label': text,
      'aria-describedby': props.feedbackId,
      'aria-invalid': invalidAttribute.value,
      'data-signature-action': 'start',
      onClick: start,
    },
  };
});

function focusAction(action: 'start' | 'cancel') {
  const element = root.value?.querySelector<HTMLElement>(`[data-signature-action="${action}"]`);
  (element ?? root.value)?.focus();
}

function ownsFocus() {
  const owner = root.value?.getRootNode() as Document | ShadowRoot | undefined;
  return root.value?.contains(owner?.activeElement ?? null);
}

function restoreStartFocus() {
  const element = root.value;
  if (!element?.isConnected || session.value) return;
  const document = element.ownerDocument;
  const active = document.activeElement;
  if (!document.hasFocus()) return;
  if (active === document.body || ownsFocus()) focusAction('start');
}

function close() {
  const restoreFocus = ownsFocus();
  session.value = undefined;
  accepting.value = false;
  feedback.value = undefined;
  if (restoreFocus) void nextTick(restoreStartFocus);
}

function dismiss(event: KeyboardEvent) {
  if (!session.value || event.defaultPrevented) return;
  event.preventDefault();
  event.stopPropagation();
  close();
}

function start() {
  if (!editable.value || session.value || !frame.value) return;
  hasInk.value = false;
  feedback.value = undefined;
  session.value = {
    path: props.control.path,
    value: props.control.data,
    pen: resolveSignaturePen(props.options),
    size: signatureCanvasSize(frame.value.clientWidth),
  };
}

function canDraw(current = session.value) {
  return (
    !!current &&
    current === session.value &&
    root.value?.isConnected === true &&
    editable.value &&
    current.path === props.control.path &&
    Object.is(current.value, props.control.data)
  );
}

function clear() {
  if (accepting.value || !canDraw()) return;
  if (ownsFocus()) focusAction('cancel');
  drawing?.clear();
  feedback.value = undefined;
}

async function accept() {
  const current = session.value;
  if (draftActionDisabled.value || !canDraw(current) || !drawing) return;
  if (ownsFocus()) focusAction('cancel');
  accepting.value = true;
  feedback.value = undefined;
  let image: string;
  try {
    image = await drawing.exportImage();
  } catch {
    if (canDraw(current)) feedback.value = 'exportError';
    return;
  } finally {
    if (session.value === current) accepting.value = false;
  }
  if (!canDraw(current)) return;
  close();
  emit('change', image);
}

function remove() {
  if (!editable.value || !props.clearable || session.value) return;
  const restoreFocus = ownsFocus();
  emit('change', undefined);
  if (restoreFocus) void nextTick(restoreStartFocus);
}

function imageLoaded(event: Event) {
  const image = event.currentTarget as HTMLImageElement;
  themedImage.value =
    preview.value && image.getAttribute('src') === preview.value && hasDefaultSignatureInk(image)
      ? preview.value
      : undefined;
}

watch(
  [() => props.control.path, () => props.control.data, () => editable.value],
  () => {
    if (session.value && !canDraw()) close();
  },
  { flush: 'sync' },
);

watch(preview, () => {
  failedImage.value = undefined;
  themedImage.value = undefined;
});

watch(
  canvas,
  (surface, _, cleanup) => {
    const current = session.value;
    if (!surface || !current) return;
    const controller = mountSignatureCanvas(
      surface,
      () => !accepting.value && canDraw(current),
      (ink) => {
        hasInk.value = ink;
      },
      current.pen,
    );
    drawing = controller;
    if (!controller) feedback.value = 'drawingError';
    focusAction('cancel');
    cleanup(() => {
      controller?.dispose();
      drawing = undefined;
    });
  },
  { flush: 'post' },
);

watch(
  root,
  (element) => {
    if (
      element?.getClientRects().length &&
      (editable.value || inspectable.value) &&
      props.options.focus === true
    )
      focusAction('start');
  },
  { flush: 'post' },
);
</script>

<style scoped>
.frame {
  display: grid;
  container-type: size;
  place-items: center;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border: 1px dashed var(--signature-border, GrayText);
  border-radius: var(--signature-radius, 0.5rem);
  background: var(--signature-surface, Canvas);
}
.frame[data-active] {
  border-style: solid;
  border-color: var(--signature-active, Highlight);
}
.frame[data-invalid] {
  border-color: var(--signature-invalid, #b91c1c);
}
canvas {
  position: absolute;
  inset: 0;
  margin: auto;
  width: min(100%, calc(100cqh * var(--signature-aspect-ratio)));
  height: auto;
  cursor: crosshair;
  touch-action: none;
}
img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.themed-ink {
  filter: brightness(0) invert(1);
  mix-blend-mode: difference;
}
.feedback {
  padding: 8px;
  text-align: center;
}
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.actions,
.trailing {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.actions {
  margin-block-start: 8px;
}
.trailing {
  margin-inline-start: auto;
}
</style>

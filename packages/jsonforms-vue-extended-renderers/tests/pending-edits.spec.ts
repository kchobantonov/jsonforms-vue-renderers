// @vitest-environment jsdom
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json';
import { mount } from '@vue/test-utils';
import { defineComponent, h, provide, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useDeferredChange,
  observePendingEdits,
  usePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';

describe('pending edits', () => {
  const disposals: (() => void)[] = [];
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    disposals.splice(0).forEach((dispose) => dispose());
    vi.useRealTimers();
  });

  function setup(initial: unknown = 'x', acknowledgeImmediately = true) {
    const target = ref({ path: 'quantity', data: initial, enabled: true, readonly: false });
    const dispatch = vi.fn((path: string, data: unknown) => {
      if (acknowledgeImmediately) target.value = { ...target.value, path, data };
    });
    let pending!: ReturnType<typeof usePendingEdits>;
    let change!: ReturnType<typeof useDeferredChange>;
    let independent!: ReturnType<typeof usePendingEdits>;
    const ownForm = {};
    const nested = {};
    const observed = observePendingEdits(() => ownForm);
    const observedNested = observePendingEdits(() => nested);
    const isolated = defineComponent(() => {
      independent = usePendingEdits();
      return () => null;
    });
    const nestedForm = defineComponent(() => {
      provide('jsonforms', nested);
      return () => h(isolated);
    });
    const editor = defineComponent(() => {
      pending = usePendingEdits();
      change = useDeferredChange(target, dispatch, 300);
      return () => h(nestedForm);
    });
    const host = defineComponent(() => {
      provide('jsonforms', ownForm);
      return () => h(editor);
    });
    const view = mount(host);
    disposals.push(() => view.unmount());
    return {
      target,
      dispatch,
      pending,
      change,
      independent,
      observed,
      observedNested,
      dispose: () => disposals.pop()?.(),
    };
  }

  it('settles debounced-noop-pending-settlement without a data notification', async () => {
    const vector = behavior.find(({ id }) => id === 'debounced-noop-pending-settlement')!;
    const { change, pending, dispatch, target } = setup(vector.input.data);
    change.change?.('quantity', 'xy');
    change.change?.('quantity', 'x');
    expect(pending.pending.value).toBe(true);
    vi.advanceTimersByTime(300);
    expect(pending.pending.value).toBe(vector.expected.completedEditPending);
    expect(target.value.data).toBe(vector.expected.dataAfterNoOp);
    expect(dispatch).not.toHaveBeenCalled();
    change.change?.('quantity', 'xy');
    change.change?.('quantity', 'x');
    expect(await pending.resolve()).toBe(true);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('retains newer queued text when the preceding write is acknowledged', async () => {
    const { change, pending, dispatch, target } = setup('x', false);
    change.change?.('quantity', 'xy');
    vi.advanceTimersByTime(300);
    change.change?.('quantity', 'xyz');
    target.value = { ...target.value, data: 'xy' };
    expect(pending.pending.value).toBe(true);
    expect(await pending.resolve()).toBe(true);
    expect(dispatch.mock.calls).toEqual([
      ['quantity', 'xy'],
      ['quantity', 'xyz'],
    ]);
  });

  it('exposes the displayed text until the normalized value is committed', () => {
    const { change, dispatch } = setup();
    change.change?.('quantity', 'new text', '  new text ');
    expect(change.pendingValue.value).toBe('  new text ');
    expect(dispatch).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(change.pendingValue.value).toBeUndefined();
    expect(dispatch.mock.calls).toEqual([['quantity', 'new text']]);
  });

  it.each(['permission', 'path', 'replacement', 'disposal'])(
    'cancels an edit after %s',
    async (reason) => {
      const { change, pending, target, dispatch, dispose } = setup();
      change.change?.('quantity', 'queued');
      expect(change.pendingValue.value).toBe('queued');
      switch (reason) {
        case 'permission':
          target.value = { ...target.value, readonly: true };
          break;
        case 'path':
          target.value = { ...target.value, path: 'another' };
          break;
        case 'replacement':
          target.value = { ...target.value, data: 'new target at the same path' };
          break;
        case 'disposal':
          dispose();
          break;
      }
      vi.runAllTimers();
      expect(change.pendingValue.value).toBeUndefined();
      expect(await pending.resolve()).toBe(true);
      expect(dispatch).not.toHaveBeenCalled();
    },
  );

  it('settles clear immediately and isolates other forms', async () => {
    const vector = behavior.find(({ id }) => id === 'pending-validity-without-data-change')!;
    const { change, pending, independent, observed, observedNested, dispatch } = setup();
    expect(observed.value).toBe(false);
    change.change?.('quantity', 'queued');
    expect(observed.value).toBe(true);
    expect(observedNested.value).toBe(!vector.expected.independentFormDoesNotInheritPending);
    expect(independent.pending.value).toBe(false);
    expect(await independent.resolve()).toBe(true);
    expect(dispatch).not.toHaveBeenCalled();
    change.change?.('quantity', undefined);
    vi.runAllTimers();
    expect(dispatch.mock.calls).toEqual([['quantity', undefined]]);
    expect(pending.pending.value).toBe(false);
    expect(observed.value).toBe(false);
  });
});

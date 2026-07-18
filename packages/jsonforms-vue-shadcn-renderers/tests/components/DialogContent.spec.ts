import { mount } from '@vue/test-utils';
import { defineComponent, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dialog, DialogContent, DialogTitle } from '../../src/components/ui/dialog';

const DialogHarness = defineComponent({
  components: {
    Dialog,
    DialogContent,
    DialogTitle,
  },
  template: `
    <Dialog :open="true">
      <DialogContent class="custom-dialog-content">
        <DialogTitle>Dialog title</DialogTitle>
      </DialogContent>
    </Dialog>
  `,
});

describe('DialogContent', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('forwards classes to the content primitive without a Vue attribute warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const wrapper = mount(DialogHarness, {
      attachTo: document.body,
    });

    await nextTick();

    expect(wrapper.find('.custom-dialog-content').exists()).toBe(true);
    expect(
      warn.mock.calls
        .flat()
        .map((value) => String(value))
        .join('\n'),
    ).not.toContain('Extraneous non-props attributes');

    wrapper.unmount();
  });
});

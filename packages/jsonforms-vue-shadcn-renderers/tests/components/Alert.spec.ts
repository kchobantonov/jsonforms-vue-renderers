import { mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { describe, expect, it } from 'vitest';
import { Alert, AlertDescription, AlertTitle } from '../../src/components/ui/alert';

const AlertHarness = defineComponent({
  components: {
    Alert,
    AlertDescription,
    AlertTitle,
  },
  template: `
    <Alert variant="destructive" class="custom-alert">
      <AlertTitle>Unable to resolve schema</AlertTitle>
      <AlertDescription>Schema reference not found</AlertDescription>
    </Alert>
  `,
});

describe('Alert', () => {
  it('renders an accessible destructive alert and forwards classes', () => {
    const wrapper = mount(AlertHarness);
    const alert = wrapper.get('[data-slot="alert"]');

    expect(alert.attributes('role')).toBe('alert');
    expect(alert.classes()).toContain('jsonforms-shadcn-alert-destructive');
    expect(alert.classes()).toContain('custom-alert');
    expect(wrapper.get('[data-slot="alert-title"]').text()).toBe('Unable to resolve schema');
    expect(wrapper.get('[data-slot="alert-description"]').text()).toBe(
      'Schema reference not found',
    );
  });
});

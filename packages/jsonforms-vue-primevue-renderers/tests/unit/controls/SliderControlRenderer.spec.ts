import { beforeEach, describe, expect, it } from 'vitest';
import { clearAllIds } from '@jsonforms/core';
import Slider from 'primevue/slider';
import SliderControlRenderer from '../../../src/controls/SliderControlRenderer.vue';
import { entry as sliderControlRendererEntry } from '../../../src/controls/SliderControlRenderer.entry';
import { mountJsonForms } from '../util';

describe('SliderControlRenderer.vue', () => {
  const renderers = [sliderControlRendererEntry];
  const data = 4;
  const schema = {
    type: 'number',
    title: 'My Slider',
    minimum: 1,
    maximum: 5,
    default: 2,
  };
  const uischema = {
    type: 'Control',
    scope: '#',
    options: {
      slider: true,
    },
  };
  let wrapper: ReturnType<typeof mountJsonForms>;

  beforeEach(() => {
    clearAllIds();
    wrapper = mountJsonForms(data, schema, renderers, uischema);
  });

  it('renders the slider with a stacked label', () => {
    const field = wrapper.get('.jsonforms-primevue-stacked-label');

    expect(field.find('label').text()).toBe('My Slider');
    expect(field.findComponent(Slider).exists()).toBe(true);
    expect(wrapper.find('.jsonforms-primevue-float-label').exists()).toBe(
      false,
    );
  });

  it('passes the schema range to the slider', () => {
    const slider = wrapper.getComponent(Slider);

    expect(slider.props('min')).toBe(1);
    expect(slider.props('max')).toBe(5);
    expect(slider.props('modelValue')).toBe(4);
  });

  it('emits a data change', async () => {
    wrapper.getComponent(Slider).vm.$emit('update:modelValue', 2);
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.$data.event.data).toBe(2);
  });
});

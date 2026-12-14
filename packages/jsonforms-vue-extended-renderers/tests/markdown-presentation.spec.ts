// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { h } from 'vue';
import { markdownPresentation, presentationUrl } from '@chobantonov/jsonforms-vue-renderer-common';

const output = (text: string, options: Parameters<typeof markdownPresentation>[1] = {}) => {
  const result = markdownPresentation(text, options);
  const wrapper = mount({ render: () => h('div', result.nodes) });
  return { wrapper, diagnostics: result.diagnostics };
};

it('renders the basic grammar with allowlisted elements and checked destinations', () => {
  const { wrapper, diagnostics } = output(
    '# Literal heading\n\n1. **Bold**\n2. [Blocked](http://example.com) and [Dial](tel:123)\n\n<button>Raw</button>',
    { urlPolicy: { allowedSchemes: ['tel'] } },
  );
  expect(wrapper.text()).toContain('# Literal heading');
  expect(wrapper.find('h1').exists()).toBe(false);
  expect(wrapper.findAll('li')).toHaveLength(2);
  expect(wrapper.get('strong').text()).toBe('Bold');
  expect(wrapper.get('a').attributes()).toMatchObject({
    href: 'tel:123',
    rel: 'noopener noreferrer',
  });
  expect(wrapper.text()).toContain('Blocked');
  expect(wrapper.find('button').exists()).toBe(false);
  expect(wrapper.text()).toContain('<button>Raw</button>');
  expect(diagnostics.map(({ code }) => code)).toEqual(['markdown.urlPolicy']);
});

it('uses the extended grammar and keeps card Markdown non-interactive', () => {
  const { wrapper } = output('# Heading\n\n> A quote\n\n[Title](https://example.com)', {
    profile: 'extended',
    interactive: false,
  });
  expect(wrapper.get('h1').text()).toBe('Heading');
  expect(wrapper.get('blockquote').text()).toBe('A quote');
  expect(wrapper.find('a').exists()).toBe(false);
  expect(wrapper.text()).toContain('Title');
});

it('consults the image and raw HTML gates independently and reconstructs allowed HTML', () => {
  const source =
    '<strong onclick="alert(1)">Rich</strong><script>discard</script>\n\n![Badge](data:image/png;base64,YQ==)';
  const htmlOnly = output(source, { allowHtml: true, urlPolicy: { allowImageDataUrls: true } });
  expect(htmlOnly.wrapper.get('strong').attributes('onclick')).toBeUndefined();
  expect(htmlOnly.wrapper.text()).not.toContain('discard');
  expect(htmlOnly.wrapper.find('img').exists()).toBe(false);

  const imagesOnly = output(source, { allowImages: true, urlPolicy: { allowImageDataUrls: true } });
  expect(imagesOnly.wrapper.find('strong').exists()).toBe(false);
  expect(imagesOnly.wrapper.get('img').attributes('src')).toBe('data:image/png;base64,YQ==');

  const blocked = output(
    '<a href="javascript:alert(1)" onclick="alert(1)">Text</a><img src="data:text/html,test">',
    {
      allowHtml: true,
      allowImages: true,
      urlPolicy: { allowImageDataUrls: true },
    },
  );
  expect(blocked.wrapper.text()).toBe('Text');
  expect(blocked.wrapper.find('a').exists()).toBe(false);
  expect(blocked.wrapper.find('img').exists()).toBe(false);
  expect(blocked.diagnostics).toHaveLength(2);
});

it('rejects ambiguous URL spellings without altering allowed paths', () => {
  expect(
    presentationUrl('java\nscript:alert(1)', { allowedSchemes: ['javascript'] }),
  ).toBeUndefined();
  expect(presentationUrl('\\\\example.com/assets')).toBeUndefined();
  expect(
    presentationUrl('data:image/png;base64,YQ==', { allowImageDataUrls: true }),
  ).toBeUndefined();
  expect(presentationUrl('assets/site logo.png')).toBe('assets/site logo.png');
});

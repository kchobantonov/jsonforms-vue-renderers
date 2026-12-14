import MarkdownIt, { type MarkdownIt as MarkdownParser } from 'markdown-it';
import { h, type VNodeChild } from 'vue';
import { markdownTextParams } from './markdownTextParams';
import { presentationUrl, type UrlPolicy } from './presentationUrls';
import { textParamNodes, type TextParamSubstitution } from './textParamSpans';
import { presentationWarning, type UIDiagnostic } from '../validation/uiDiagnostics';

type MarkdownOptions = {
  profile?: unknown;
  allowImages?: boolean;
  allowHtml?: boolean;
  interactive?: boolean;
  urlPolicy?: UrlPolicy;
  substitutions?: readonly TextParamSubstitution[];
};

type Token = ReturnType<MarkdownParser['parse']>[number];
type Frame = { tag?: string; attrs?: Record<string, string | number>; children: VNodeChild[] };

const basicTags = new Set(['p', 'br', 'strong', 'em', 's', 'code', 'ul', 'ol', 'li', 'span']);
const extendedTags = new Set([
  'pre',
  'blockquote',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'table',
  'tbody',
  'thead',
  'tr',
  'th',
  'td',
]);
const blockedHtml = new Set([
  'script',
  'style',
  'template',
  'iframe',
  'svg',
  'math',
  'object',
  'embed',
  'audio',
  'video',
]);

const parsers = new Map<string, MarkdownParser>();

function markdownParser(extended: boolean, images: boolean, html: boolean) {
  const key = [extended, images, html].join(':');
  const existing = parsers.get(key);
  if (existing) return existing;
  const parser = new MarkdownIt({ html, linkify: false });
  parser.disable([
    'hr',
    ...(images ? [] : ['image']),
    ...(extended ? [] : ['heading', 'lheading', 'blockquote', 'table', 'fence', 'code']),
  ]);
  // The presentation URL policy decides which parsed destinations remain active.
  parser.validateLink = () => true;
  parsers.set(key, parser);
  return parser;
}

function linkAttributes(url: string, options: MarkdownOptions, diagnostics: UIDiagnostic[]) {
  if (options.interactive === false) return undefined;
  const href = presentationUrl(url, options.urlPolicy);
  if (href) return { href, target: '_blank', rel: 'noopener noreferrer' };
  if (url)
    diagnostics.push(
      presentationWarning('markdown.urlPolicy', 'The Markdown link was blocked by the URL policy.'),
    );
}

function image(url: string, alt: string, options: MarkdownOptions, diagnostics: UIDiagnostic[]) {
  if (options.interactive === false || options.allowImages !== true) return alt;
  const src = presentationUrl(url, options.urlPolicy, 'image');
  if (src) return h('img', { src, alt, loading: 'lazy' });
  if (url)
    diagnostics.push(
      presentationWarning(
        'markdown.imageUrlPolicy',
        'The Markdown image was blocked by the URL policy.',
      ),
    );
  return alt;
}

function orderedStart(value?: string | number | null) {
  if (value && /^\d{1,9}$/.test(String(value))) return { start: Number(value) };
}

function allowedTag(tag: string, options: MarkdownOptions) {
  return basicTags.has(tag) || (options.profile === 'extended' && extendedTags.has(tag));
}

function frame(token: Token, options: MarkdownOptions, diagnostics: UIDiagnostic[]): Frame {
  if (token.type === 'link_open') {
    const attrs = linkAttributes(String(token.attrGet('href') ?? ''), options, diagnostics);
    return { tag: attrs && 'a', attrs, children: [] };
  }
  const tag = !token.hidden && allowedTag(token.tag, options) ? token.tag : undefined;
  const attrs = tag === 'ol' ? orderedStart(token.attrGet('start')) : undefined;
  return { tag, attrs, children: [] };
}

function leaf(
  token: Token,
  options: MarkdownOptions,
  diagnostics: UIDiagnostic[],
  annotations?: WeakMap<Token, TextParamSubstitution[]>,
): VNodeChild {
  const content = (text: string) => {
    const spans = annotations?.get(token);
    return spans ? textParamNodes(text, spans) : text;
  };
  switch (token.type) {
    case 'text':
      return content(token.content);
    case 'softbreak':
      return content('\n');
    case 'hardbreak':
      return h('br');
    case 'code_inline':
      return h('code', content(token.content));
    case 'fence':
    case 'code_block':
      return h('pre', [h('code', content(token.content))]);
    case 'image':
      return image(String(token.attrGet('src') ?? ''), token.content, options, diagnostics);
    default:
      return null;
  }
}

function tokenNodes(
  tokens: Token[],
  options: MarkdownOptions,
  diagnostics: UIDiagnostic[],
  annotations?: WeakMap<Token, TextParamSubstitution[]>,
) {
  const result: VNodeChild[] = [];
  const stack: Frame[] = [{ children: result }];
  const push = (node: VNodeChild) => stack[stack.length - 1].children.push(node);
  const close = () => {
    if (stack.length === 1) return;
    const { tag, attrs, children } = stack.pop()!;
    push(tag ? h(tag, attrs ?? null, children) : children);
  };

  for (const token of tokens) {
    if (token.type === 'inline')
      push(tokenNodes(token.children ?? [], options, diagnostics, annotations));
    else if (token.nesting === 1) stack.push(frame(token, options, diagnostics));
    else if (token.nesting === -1) close();
    else push(leaf(token, options, diagnostics, annotations));
  }

  while (stack.length > 1) close();
  return result;
}

// The detached template is inert. Every live node is rebuilt from an allowlist
// with generated attributes, including when the host permits raw HTML.
function htmlNodes(
  fragment: ParentNode,
  options: MarkdownOptions,
  diagnostics: UIDiagnostic[],
): VNodeChild[] {
  return Array.from(fragment.childNodes).map((node) => {
    if (node.nodeType === 3) return node.textContent ?? '';
    if (!(node instanceof Element) || blockedHtml.has(node.localName)) return null;
    const tag = node.localName;
    if (tag === 'img')
      return image(
        node.getAttribute('src') ?? '',
        node.getAttribute('alt') ?? '',
        options,
        diagnostics,
      );
    const children = htmlNodes(node, options, diagnostics);
    if (tag === 'a') {
      const attrs = linkAttributes(node.getAttribute('href') ?? '', options, diagnostics);
      return attrs ? h('a', attrs, children) : children;
    }
    if (!allowedTag(tag, options)) return children;
    return h(
      tag,
      tag === 'ol' ? (orderedStart(node.getAttribute('start')) ?? null) : null,
      children,
    );
  });
}

export function markdownPresentation(text: string, options: MarkdownOptions) {
  const diagnostics: UIDiagnostic[] = [];
  const images = options.interactive !== false && options.allowImages === true;
  const html =
    options.interactive !== false && options.allowHtml === true && typeof document !== 'undefined';
  const parser = markdownParser(options.profile === 'extended', images, html);
  const tokens = parser.parse(text, {});
  const containsHtml = (tokens: Token[]): boolean =>
    tokens.some(
      (token) => token.type.startsWith('html_') || (token.children && containsHtml(token.children)),
    );
  if (html && containsHtml(tokens)) {
    const template = document.createElement('template');
    template.innerHTML = parser.renderer.render(tokens, parser.options, {});
    return { nodes: htmlNodes(template.content, options, diagnostics), diagnostics };
  }
  const annotations = options.substitutions?.length
    ? markdownTextParams(text, tokens, parser, options.substitutions)
    : undefined;
  return { nodes: tokenNodes(tokens, options, diagnostics, annotations), diagnostics };
}

/** Read the text exposed by the same sanitized nodes that the Label displays. */
export function markdownPlainText(source: string, options: MarkdownOptions): string {
  function read(node: VNodeChild): string {
    if (typeof node === 'string') return node;
    if (Array.isArray(node)) return node.map(read).join('');
    if (!node || typeof node !== 'object') return '';
    if (node.type === 'img') return node.props?.alt ?? '';
    if (node.type === 'br') return '\n';
    const text =
      typeof node.children === 'string'
        ? node.children
        : Array.isArray(node.children)
          ? node.children.map(read).join('')
          : '';
    return /^(?:p|li|h[1-6]|pre|td|th)$/.test(String(node.type)) ? text + '\n' : text;
  }
  return markdownPresentation(source, options).nodes.map(read).join('').replace(/\s+/g, ' ').trim();
}

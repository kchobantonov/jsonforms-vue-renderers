import { inject, watch, type Ref } from 'vue';
import {
  presentationUrl,
  type UrlPolicy,
  presentationWarning,
  UIDiagnosticKey,
  type UIDiagnostic,
} from '@chobantonov/jsonforms-vue-renderer-common';

const urlAttributes = [
  'href',
  'src',
  'srcset',
  'poster',
  'background',
  'action',
  'formaction',
  'cite',
  'ping',
  'manifest',
  'profile',
  'longdesc',
  'codebase',
  'classid',
  'xlink:href',
];
const imageSources = new Set(['img', 'image', 'input']);
const imageAttributes = new Set(['srcset', 'poster', 'background']);
const imageReferences = new Set(['image', 'feimage']);
const linkTags = new Set(['a', 'area']);
const observedAttributes = new Set([...urlAttributes, 'data', 'target', 'rel']);
const selector = [
  ...urlAttributes.map((name) => `[${name.replace(':', '\\:')}]`),
  'object[data]',
  'a[target]',
  'area[target]',
].join(',');

function changedAttribute({ attributeName, attributeNamespace }: MutationRecord) {
  if (!attributeName) return '';
  return attributeNamespace === 'http://www.w3.org/1999/xlink'
    ? `xlink:${attributeName}`
    : attributeName;
}

function afterImageDescriptor(value: string, position: number) {
  let depth = 0;
  while (position < value.length) {
    const character = value[position++];
    if (character === '(') depth++;
    if (character === ')') depth = Math.max(0, depth - 1);
    if (character === ',' && depth === 0) break;
  }
  return position;
}

/** Collect the URL tokens in srcset, retaining commas inside data URLs. */
function imageCandidates(value: string) {
  const candidates: string[] = [];
  const token = /[\t\n\f\r ,]*([^\t\n\f\r ,][^\t\n\f\r ]*)/y;
  for (let match = token.exec(value); match; match = token.exec(value)) {
    const url = match[1];
    candidates.push(url.replace(/,+$/, ''));
    if (!url.endsWith(',')) token.lastIndex = afterImageDescriptor(value, token.lastIndex);
  }
  return candidates;
}

function filterAttributes(
  element: Element,
  policy: UrlPolicy | undefined,
  remember: (element: Element, attribute: Attr) => void,
  report: (diagnostic: UIDiagnostic) => void,
) {
  const tag = element.localName.toLowerCase();
  for (const name of tag === 'object' ? [...urlAttributes, 'data'] : urlAttributes) {
    const attribute = element.getAttributeNode(name);
    if (!attribute || allowedAttribute(tag, name, attribute.value, policy)) continue;
    element.removeAttributeNode(attribute);
    if (!attribute.value.trim()) continue;
    remember(element, attribute);
    report(
      presentationWarning('template.urlRefused', `URL attribute ${name} on ${tag} was blocked.`),
    );
  }
}

function ownsElement(container: HTMLElement, element: Element) {
  const boundary = element.closest('[data-jsonforms-anchor], [data-jsonforms-template-slot]');
  return container.contains(element) && (!boundary || !container.contains(boundary));
}

function restoreAllowedAttributes(
  container: HTMLElement,
  suppressed: Map<Element, Map<string, Attr>>,
  policy: UrlPolicy | undefined,
  restore: boolean,
) {
  for (const [element, attributes] of suppressed) {
    if (!ownsElement(container, element)) {
      suppressed.delete(element);
      continue;
    }
    for (const [name, attribute] of attributes) {
      if (element.hasAttribute(name)) {
        attributes.delete(name);
      } else if (restore && allowedAttribute(element.localName, name, attribute.value, policy)) {
        element.setAttributeNodeNS(attribute);
        attributes.delete(name);
      }
    }
    if (!attributes.size) suppressed.delete(element);
  }
}

function secureBlankTarget(element: Element) {
  if (
    !linkTags.has(element.localName) ||
    element.getAttribute('target')?.toLowerCase() !== '_blank'
  )
    return;
  const authored = element.getAttribute('rel');
  const rel = new Set((authored ?? '').toLowerCase().split(/\s+/).filter(Boolean));
  rel.delete('opener');
  rel.add('noopener');
  rel.add('noreferrer');
  const value = [...rel].join(' ');
  if (value !== authored) element.setAttribute('rel', value);
}

function allowedAttribute(tag: string, name: string, value: string, policy?: UrlPolicy) {
  const image =
    imageAttributes.has(name) ||
    (name === 'src' && imageSources.has(tag)) ||
    (imageReferences.has(tag) && (name === 'href' || name === 'xlink:href'));
  const values =
    name === 'srcset'
      ? imageCandidates(value)
      : name === 'ping'
        ? value.split(/[\t\n\f\r ]+/).filter(Boolean)
        : [value];
  return values.every(
    (url) => presentationUrl(url, policy, image ? 'image' : 'link') !== undefined,
  );
}

/** Check DOM owned by the template after its engine writes it. Resource requests can start at insertion. */
export function useTemplateUrlPolicy(
  root: Readonly<Ref<HTMLElement | undefined>>,
  policy: () => UrlPolicy | undefined,
) {
  const report = inject(UIDiagnosticKey, undefined);
  const suppressed = new Map<Element, Map<string, Attr>>();
  let observer: MutationObserver | undefined;

  function remember(element: Element, attribute: Attr) {
    const attributes = suppressed.get(element) ?? new Map<string, Attr>();
    attributes.set(attribute.name, attribute);
    suppressed.set(element, attributes);
  }

  function forgetUpdatedAttributes(mutations: MutationRecord[]) {
    for (const mutation of mutations) {
      suppressed.get(mutation.target as Element)?.delete(changedAttribute(mutation));
    }
  }

  function filterUrls(container: HTMLElement, restore = false) {
    const currentPolicy = policy();
    if (observer) forgetUpdatedAttributes(observer.takeRecords());
    const diagnostics: UIDiagnostic[] = [];
    restoreAllowedAttributes(container, suppressed, currentPolicy, restore);
    for (const element of container.querySelectorAll(selector)) {
      if (!ownsElement(container, element)) continue;
      filterAttributes(element, currentPolicy, remember, (diagnostic) =>
        diagnostics.push(diagnostic),
      );
      secureBlankTarget(element);
    }
    observer?.takeRecords();
    for (const diagnostic of diagnostics) {
      if (report) report(diagnostic);
      else console.warn(diagnostic.code, diagnostic.message);
    }
  }

  watch(
    root,
    (container, _, onCleanup) => {
      if (!container) return;
      observer = new MutationObserver((mutations) => {
        if (
          !mutations.some(
            (mutation) =>
              mutation.type === 'childList' || observedAttributes.has(changedAttribute(mutation)),
          )
        )
          return;
        forgetUpdatedAttributes(mutations);
        filterUrls(container);
      });
      observer.observe(container, {
        childList: true,
        subtree: true,
        // An attribute filter would exclude namespaced SVG xlink changes.
        attributes: true,
      });
      onCleanup(() => {
        observer?.disconnect();
        observer = undefined;
        suppressed.clear();
      });
      filterUrls(container);
    },
    { flush: 'post' },
  );

  watch(
    policy,
    () => {
      if (root.value) filterUrls(root.value, true);
    },
    { deep: true, flush: 'post' },
  );

  // An engine can remove a binding whose DOM attribute is already absent.
  return () => suppressed.clear();
}

export type UrlPolicy = {
  allowedSchemes?: unknown;
  allowRelative?: boolean;
  allowImageDataUrls?: boolean;
};

export function presentationUrl(
  source: unknown,
  policy?: UrlPolicy,
  kind: 'link' | 'image' = 'link',
) {
  if (typeof source !== 'string') return undefined;
  const url = source.trim();
  const candidate = [...url].filter((character) => character.charCodeAt(0) > 32).join('');
  if (!candidate || candidate.replace(/\\/g, '/').startsWith('//')) return undefined;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(candidate)?.[1]?.toLowerCase();
  if (!scheme) return policy?.allowRelative !== false ? url : undefined;
  if (scheme === 'data') {
    return kind === 'image' &&
      policy?.allowImageDataUrls === true &&
      /^data:image\/[a-z0-9.+-]+[;,]/i.test(candidate)
      ? url
      : undefined;
  }
  if (scheme === 'javascript' || scheme === 'vbscript') return undefined;
  const allowed = Array.isArray(policy?.allowedSchemes)
    ? policy.allowedSchemes
    : ['https', 'http', 'mailto'];
  return allowed.some((entry) => typeof entry === 'string' && entry.toLowerCase() === scheme)
    ? url
    : undefined;
}

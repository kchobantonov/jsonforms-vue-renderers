export type UrlPolicy = {
  allowedSchemes?: unknown;
  allowRelative?: boolean;
  allowImageDataUrls?: boolean;
};

function schemeAllowed(scheme: string, policy?: UrlPolicy) {
  if (scheme === 'javascript' || scheme === 'vbscript') return false;
  const allowed = policy?.allowedSchemes;
  return Array.isArray(allowed)
    ? allowed.some((entry) => typeof entry === 'string' && entry.toLowerCase() === scheme)
    : ['https', 'http', 'mailto'].includes(scheme);
}

function imageDataAllowed(candidate: string, kind: 'link' | 'image', policy?: UrlPolicy) {
  return (
    kind === 'image' &&
    policy?.allowImageDataUrls === true &&
    /^data:image\/[a-z0-9.+-]+[;,]/i.test(candidate)
  );
}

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
  const allowed =
    scheme === 'data' ? imageDataAllowed(candidate, kind, policy) : schemeAllowed(scheme, policy);
  return allowed ? url : undefined;
}

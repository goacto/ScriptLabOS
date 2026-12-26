/** Production origin for ScriptLabOS. Trailing slash is required on the canonical href. */
export const CANONICAL_HREF = "https://scriptlabos.goacto.com/";

export const CANONICAL_LINK_MARKUP = `<link rel="canonical" href="${CANONICAL_HREF}">`;

/** Pull every canonical href from an HTML document head. */
export function canonicalHrefsFromHtml(html: string): string[] {
  const hrefs: string[] = [];
  const pattern =
    /<link\b[^>]*\brel=["']canonical["'][^>]*>|<link\b[^>]*\bhref=["'][^"']+["'][^>]*\brel=["']canonical["'][^>]*>/gi;
  const tags = html.match(pattern) ?? [];
  for (const tag of tags) {
    const href = tag.match(/\bhref=["']([^"']+)["']/i);
    if (href?.[1]) hrefs.push(href[1]);
  }
  return hrefs;
}

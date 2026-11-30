const PUBLIC_ORIGIN = "https://quoreichgroup.bf";

/** Builds the per-route head metadata (title, description, Open Graph, Twitter). */
export function pageMeta(title: string, description: string, path: string) {
  const fullTitle = `${title} | QUOREICH GROUP`;
  const canonicalUrl = `${PUBLIC_ORIGIN}${path === "/" ? "" : path}`;
  const socialImage = `${PUBLIC_ORIGIN}/quoreich-logo.png`;
  return [
    { title: fullTitle },
    { name: "description", content: description },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonicalUrl },
    { property: "og:image", content: socialImage },
    { property: "og:image:alt", content: "QUOREICH GROUP — Intelligence Beyond Boundaries" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: fullTitle },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: socialImage },
  ];
}

export function pageLinks(path: string) {
  const canonicalUrl = `https://quoreichgroup.bf${path === "/" ? "" : path}`;
  return [{ rel: "canonical", href: canonicalUrl }];
}

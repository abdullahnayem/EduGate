interface JsonLdProps {
  data: Record<string, unknown> | Record<string, unknown>[];
}

/** Renders schema.org JSON-LD. Only pass data that came from the API. */
export function JsonLd({ data }: JsonLdProps) {
  // Escape "<" so API text can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

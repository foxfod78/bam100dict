import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  "p",
  "br",
  "h1",
  "h2",
  "h3",
  "h4",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "blockquote",
  "ul",
  "ol",
  "li",
  "a",
  "span",
  "hr",
];

const ALLOWED_CLASS_PATTERNS = [
  /^ql-size-(small|large|huge)$/,
  /^ql-align-(center|right|justify)$/,
  /^ql-indent-[1-8]$/,
];

export function sanitizeGuideHtml(dirty: string): string {
  return sanitizeHtml(dirty, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      p: ["class"],
      li: ["class"],
      span: ["class"],
      h1: ["class"],
      h2: ["class"],
      h3: ["class"],
      h4: ["class"],
      blockquote: ["class"],
    },
    allowedClasses: {
      p: ALLOWED_CLASS_PATTERNS,
      li: ALLOWED_CLASS_PATTERNS,
      span: ALLOWED_CLASS_PATTERNS,
      h1: ALLOWED_CLASS_PATTERNS,
      h2: ALLOWED_CLASS_PATTERNS,
      h3: ALLOWED_CLASS_PATTERNS,
      h4: ALLOWED_CLASS_PATTERNS,
      blockquote: ALLOWED_CLASS_PATTERNS,
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href || "";
        const isExternal = /^https?:\/\//i.test(href);
        return {
          tagName,
          attribs: {
            href,
            ...(isExternal ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {}),
          },
        };
      },
    },
  }).trim();
}

export function isHtmlContent(value: string): boolean {
  return /<\/?(p|br|h[1-4]|strong|b|em|i|u|s|blockquote|ul|ol|li|a|span|hr)\b[^>]*>/i.test(
    value
  );
}

export function stripHtmlToText(value: string): string {
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}

export function plainTextToHtml(text: string): string {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, "<br />")}</p>`)
    .join("");
}

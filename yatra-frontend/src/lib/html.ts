import "server-only";
import sanitizeHtml from "sanitize-html";

export function cleanPostHtml(html: string): string {
  const origin = new URL(process.env.API_URL ?? "http://127.0.0.1:8000/api/v1").origin;

  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "h2", "h3", "h4", "strong", "em", "b", "i", "u", "s",
      "a", "ul", "ol", "li", "blockquote", "figure", "figcaption", "img", "hr",
    ],
    allowedAttributes: {
      a: ["href", "title", "rel"],
      img: ["src", "alt", "width", "height", "loading"],
      figure: ["class"],
      ol: ["start"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({ tagName, attribs: { ...attribs, rel: "noopener noreferrer" } }),
      img: (tagName, attribs) => {
        const src = attribs.src ?? "";
        return {
          tagName,
          attribs: { ...attribs, loading: "lazy", src: src.startsWith("/media/") ? `${origin}${src}` : src },
        };
      },
    },
  });
}
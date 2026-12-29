import sanitizeHtml from "sanitize-html";

// Tags that end a line of text. Removing them would run the text on either
// side together ("One.</p><p>Two" would become "One.Two")
const LINE_BREAKING_TAG = /<(?:br|\/(?:p|div|li|h[1-6]|blockquote|tr|td|th|dd|dt))\b[^>]*>/gi;

// sanitize-html decodes every entity, then escapes these three again
const ESCAPED_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&gt;": ">",
  "&lt;": "<",
};

// The text of an HTML string on one line, for showing where HTML can't render
// (MOB-2023). Formatting is dropped and whitespace collapses to single spaces
const htmlToPlainText = ( html: string | null | undefined ): string => {
  if ( !html ) return "";
  const text = sanitizeHtml(
    html.replace( LINE_BREAKING_TAG, "$& " ),
    { allowedTags: [], allowedAttributes: {} },
  );
  return text
    .replace( /&(?:amp|gt|lt);/g, entity => ESCAPED_ENTITIES[entity] )
    .replace( /\s+/g, " " )
    .trim( );
};

export default htmlToPlainText;

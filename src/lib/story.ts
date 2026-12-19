export const ANONYMOUS_NICKNAME = "익명의 밤손님";
export const STORY_VISITOR_COOKIE = "story_visitor_id";

const HTML_TAG_REGEX = /<\/?[a-z][a-z0-9]*(?:\s[^>]*)?>/i;
const PIN_4_REGEX = /^\d{4}$/;

export function containsHtmlTag(text: string): boolean {
  return HTML_TAG_REGEX.test(text);
}

export function isValidGuestPin(pin: unknown): pin is string {
  return typeof pin === "string" && PIN_4_REGEX.test(pin.trim());
}

export function normalizePlainText(text: string): string {
  return text.replace(/\r\n/g, "\n").trim();
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONE = /\+?\d[\d\s().-]{5,}\d/g;

/** Takes email addresses and phone numbers out of text before it leaves for the AI service. */
export function maskContact(text: string): string {
  return text
    .replace(EMAIL, "[email]")
    .replace(PHONE, (found) => (found.replace(/\D/g, "").length >= 7 ? "[phone]" : found));
}

// Small text utilities.

// Pictographic emoji + variation selectors + zero-width joiners.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;

/** Remove emoji so admin-entered copy never breaks the professional look. */
export function stripEmoji(text: string): string {
  return text.replace(EMOJI, "").replace(/\s{2,}/g, " ").trim();
}

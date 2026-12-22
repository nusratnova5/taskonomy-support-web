/** A LIKE pattern that matches the text as typed, so a `%` or `_` in a search is not a wildcard. */
export const contains = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

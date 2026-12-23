/** The first `max` characters, without half an emoji at the end. */
export const clip = (text: string, max: number) => text.slice(0, max).replace(/[\uD800-\uDBFF]$/, "");

/** The database cannot store a NUL character. Nobody types one, but a script can send it. */
export const withoutNul = (text: string) => text.replaceAll("\0", "");

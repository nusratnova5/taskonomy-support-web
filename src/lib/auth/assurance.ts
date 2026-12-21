export type Level = { currentLevel: string | null; nextLevel: string | null };

/** Unknown level counts as not finished. */
export function needsSecondStep({ currentLevel, nextLevel }: Level): boolean {
  return currentLevel === null || (nextLevel === "aal2" && currentLevel !== "aal2");
}

/**
 * Built from values Supabase has verified. The factor list stored in the cookie
 * is editable by the visitor, so it is not used.
 */
export function assuranceLevel(
  factors: { status: string }[] | undefined,
  aal: string | undefined,
): Level {
  const currentLevel = aal ?? null;
  const enrolled = factors?.some((factor) => factor.status === "verified");
  return { currentLevel, nextLevel: enrolled ? "aal2" : currentLevel };
}

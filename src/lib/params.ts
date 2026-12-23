import { withoutNul } from "@/lib/text";

export type Params = Record<string, string | string[] | undefined>;

/** Reads the part of an address after "?". Anything unusable counts as not given. */
export function readParams(params: Params) {
  const text = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? withoutNul(value).trim() : "";
  };
  return {
    text,
    oneOf: <T extends string>(list: readonly T[], name: string) => list.find((item) => item === text(name)),
    number: (name: string) => (/^[1-9]\d{0,8}$/.test(text(name)) ? Number(text(name)) : undefined),
  };
}

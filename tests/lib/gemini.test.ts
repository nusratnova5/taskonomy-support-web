import { afterEach, expect, it, vi } from "vitest";
import { geminiFromEnv, ModelError } from "@/lib/chat/gemini";

const input = {
  system: "Be brief.",
  articles: [{ title: "Sync", href: "/docs/a/b", body: "Press sync." }],
  history: [{ role: "customer" as const, text: "It will not sync" }],
};
const reply = (body: unknown, status = 200) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
const verdict = (value: unknown) => reply({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] });

afterEach(() => vi.unstubAllGlobals());

it("returns the verdict Gemini gives", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => verdict({ reply: "Press sync.", handoff: false })));
  const model = geminiFromEnv({ GEMINI_API_KEY: "k", GEMINI_MODEL: "gemini-test" })!;
  expect(await model.generate(input)).toEqual({ reply: "Press sync.", handoff: false, reason: undefined });
});

it("sends the key as a header, never in the address", async () => {
  const fetchMock = vi.fn(async () => verdict({ reply: "ok", handoff: false }));
  vi.stubGlobal("fetch", fetchMock);
  await geminiFromEnv({ GEMINI_API_KEY: "secret-key", GEMINI_MODEL: "gemini-test" })!.generate(input);
  const [url, options] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toContain("/models/gemini-test:generateContent");
  expect(url).not.toContain("secret-key");
  expect((options.headers as Record<string, string>)["x-goog-api-key"]).toBe("secret-key");
  const sent = JSON.parse(options.body as string);
  expect(sent.systemInstruction.parts[0].text).toBe("Be brief.");
  // Article text is data, so it is not part of the instructions.
  expect(JSON.stringify(sent.systemInstruction)).not.toContain("Press sync.");
  expect(JSON.stringify(sent.contents)).toContain("Press sync.");
});

it.each([
  ["a rate limit", () => reply({ error: "quota" }, 429)],
  ["text that is not JSON", () => reply({ candidates: [{ content: { parts: [{ text: "not json" }] } }] })],
  ["no candidates", () => reply({})],
  ["an empty reply without a handoff", () => verdict({ reply: "  ", handoff: false })],
])("throws ModelError on %s", async (_, make) => {
  vi.stubGlobal("fetch", vi.fn(async () => make()));
  await expect(geminiFromEnv({ GEMINI_API_KEY: "k" })!.generate(input)).rejects.toBeInstanceOf(ModelError);
});

it("throws ModelError when the request fails or times out", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new DOMException("timed out", "TimeoutError"))));
  await expect(geminiFromEnv({ GEMINI_API_KEY: "k" })!.generate(input)).rejects.toBeInstanceOf(ModelError);
});

it("accepts an empty reply when it asks for a handoff", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => verdict({ reply: "", handoff: true, reason: "billing" })));
  expect(await geminiFromEnv({ GEMINI_API_KEY: "k" })!.generate(input)).toMatchObject({ handoff: true, reason: "billing" });
});

it("is off without a key", () => {
  expect(geminiFromEnv({})).toBeNull();
  expect(geminiFromEnv({ GEMINI_API_KEY: "  " })).toBeNull();
});

it("uses a model that new keys can still call when none is chosen", async () => {
  const fetchMock = vi.fn(async () => verdict({ reply: "ok", handoff: false }));
  vi.stubGlobal("fetch", fetchMock);
  await geminiFromEnv({ GEMINI_API_KEY: "k" })!.generate(input);
  // Google closed the 2.5 models to new keys; the "latest" alias keeps working as models are retired.
  expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toContain("/models/gemini-flash-lite-latest:generateContent");
});

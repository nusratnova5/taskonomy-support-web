import type { Article } from "@/db/search";

export type AiVerdict = { reply: string; handoff: boolean; reason?: string };

export type Model = {
  generate(input: {
    system: string;
    articles: Article[];
    history: { role: "customer" | "assistant"; text: string }[];
  }): Promise<AiVerdict>;
};

/** Anything that stops Gemini from giving a usable answer. The chat hands off when it is thrown. */
export class ModelError extends Error {}

const DEFAULT_MODEL = "gemini-flash-lite-latest";
const TIMEOUT_MS = 15_000;

const SCHEMA = {
  type: "OBJECT",
  properties: { reply: { type: "STRING" }, handoff: { type: "BOOLEAN" }, reason: { type: "STRING" } },
  required: ["reply", "handoff"],
};

/** Null without a key: then every chat goes straight to the team. */
export function geminiFromEnv(source: Record<string, string | undefined>): Model | null {
  const key = source.GEMINI_API_KEY?.trim();
  if (!key) return null;
  const name = source.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  return {
    async generate({ system, articles, history }) {
      // Articles go in the conversation, not the instructions: they are data.
      const sources = articles.map((a, i) => `[${i + 1}] ${a.title}\n${a.body}`).join("\n\n");
      const body = {
        systemInstruction: { parts: [{ text: system }] },
        contents: [
          { role: "user", parts: [{ text: `Help centre articles you may use:\n\n${sources}` }] },
          ...history.map((m) => ({ role: m.role === "customer" ? "user" : "model", parts: [{ text: m.text }] })),
        ],
        generationConfig: { responseMimeType: "application/json", responseSchema: SCHEMA, temperature: 0.2 },
      };
      let response: Response;
      try {
        response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(name)}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch (error) {
        throw new ModelError(`Gemini request failed: ${(error as Error).name}`);
      }
      if (!response.ok) throw new ModelError(`Gemini answered ${response.status}`);
      let verdict: Partial<AiVerdict>;
      try {
        const data = await response.json();
        verdict = JSON.parse(data.candidates[0].content.parts[0].text);
      } catch {
        throw new ModelError("Gemini gave an answer that could not be read");
      }
      const reply = typeof verdict.reply === "string" ? verdict.reply.trim() : "";
      const handoff = verdict.handoff === true;
      if (!handoff && !reply) throw new ModelError("Gemini gave an empty reply");
      return { reply, handoff, reason: typeof verdict.reason === "string" ? verdict.reason : undefined };
    },
  };
}

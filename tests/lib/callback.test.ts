import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const exchange = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabase: async () => ({ auth: { exchangeCodeForSession: exchange } }),
}));

const { GET } = await import("@/app/auth/callback/route");
const visit = async (query: string) => {
  const response = await GET(new NextRequest(`http://localhost:3000/auth/callback${query}`));
  return response.headers.get("location");
};

describe("auth callback", () => {
  beforeEach(() => {
    exchange.mockReset().mockResolvedValue({ error: null });
  });
  it("shows a message when there is no code, as after a cancelled sign-in", async () =>
    expect(await visit("?error=access_denied")).toBe("http://localhost:3000/login?error=link"));
  it("shows a message for an expired or used link", async () => {
    exchange.mockResolvedValue({ error: new Error("expired") });
    expect(await visit("?code=old")).toBe("http://localhost:3000/login?error=link");
  });
  it("stays on this site after sign-in", async () =>
    expect(await visit("?code=ok&next=//evil.com")).toBe("http://localhost:3000/tickets"));
});

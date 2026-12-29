import { describe, expect, it } from "vitest";
import { requestedNext, safeNext, signInReason } from "@/lib/auth/redirect";

describe("safeNext", () => {
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/.//evil.com", "javascript:alert(1)", "tickets", "//", "///", "//[", "//a b", "", null])(
    "rejects %j",
    (value) => expect(safeNext(value)).toBe("/tickets"),
  );
  it("keeps a local path", () =>
    expect(safeNext("/tickets/new?topic=a")).toBe("/tickets/new?topic=a"));
});

describe("requestedNext", () => {
  it("is null when no page was asked for", () => {
    expect(requestedNext(null)).toBeNull();
    expect(requestedNext("https://evil.com")).toBeNull();
  });
  it("keeps a local page, even the default one", () => {
    expect(requestedNext("/admin?x=1")).toBe("/admin?x=1");
    expect(requestedNext("/tickets")).toBe("/tickets");
  });
});

describe("why someone is asked to sign in", () => {
  it("says what they were about to do", () => {
    expect(signInReason("/tickets/new?visibility=public")).toBe("Sign in to ask the community.");
    expect(signInReason("/tickets/new")).toBe("Sign in to send us your question.");
    expect(signInReason("/tickets")).toBe("Sign in to see your tickets.");
    expect(signInReason("/tickets/16")).toBe("Sign in to see your tickets.");
    // Replying, liking and opening files all come this way.
    expect(signInReason("/community/20")).toBe("Sign in to continue with this question.");
  });
  it("says nothing when it cannot tell", () => {
    for (const next of [null, "/account", "/team/inbox", "/tickets/newest", "/login/continue"]) expect(signInReason(next)).toBeNull();
  });
});

it("brings someone back to the exact ticket and reply a notification email linked to", () => {
  expect(safeNext("/tickets/28?reply=5")).toBe("/tickets/28?reply=5");
  expect(requestedNext("/tickets/28?reply=5")).toBe("/tickets/28?reply=5");
  expect(safeNext("/tickets/28?reply=5#reply-5")).toBe("/tickets/28?reply=5#reply-5");
  // No other anchor is kept.
  expect(safeNext("/tickets/28#javascript:alert(1)")).toBe("/tickets/28");
});

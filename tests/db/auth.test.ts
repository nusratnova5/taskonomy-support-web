import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { rateEvents, sessions, users } from "@/db/schema";
import { confirmEmail } from "@/lib/auth/confirm";
import { createAuth } from "@/lib/auth/server";
import type { Mail } from "@/lib/mail/send";
import { close, db, empty, setup } from "./helpers";

let sent: Mail[] = [];
const auth = createAuth(db, {
  secret: "test-secret-that-is-long-enough-0123456789",
  siteUrl: "http://localhost:3000",
  send: async (mail) => void sent.push(mail),
});

beforeAll(setup);
beforeEach(async () => {
  await empty();
  sent = [];
});
afterAll(close);

const PASSWORD = "correct-horse";
const signUp = (email = "ann@x.com", password = PASSWORD) => auth.api.signUpEmail({ body: { name: "Ann", email, password } });
const signIn = (email = "ann@x.com", password = PASSWORD) => auth.api.signInEmail({ body: { email, password } });
/** Mail is sent without waiting, so wait for it here. */
const mail = async (count = 1) => {
  await vi.waitFor(() => expect(sent.length).toBeGreaterThanOrEqual(count));
  return sent[count - 1];
};
const token = (m: Mail) => decodeURIComponent(/token=([^\s&]+)/.exec(m.text)![1]);
const confirmed = async () => {
  await signUp();
  expect(await confirmEmail(auth, db, token(await mail()), PASSWORD)).toBe("ok");
  sent = [];
};
const resetToken = async (email = "ann@x.com") => {
  sent = [];
  await auth.api.requestPasswordReset({ body: { email } });
  return token(await mail());
};

describe("sign-up", () => {
  it("signs up without a session", async () => {
    expect((await signUp()).token).toBeNull();
    const message = await mail();
    expect(message.to).toBe("ann@x.com");
    expect(message.text).toContain("http://localhost:3000/verify-email?token=");
    expect(await db.select().from(sessions)).toHaveLength(0);
  });
  it("answers the same for a taken address", async () => {
    const first = await signUp();
    await mail();
    const second = await signUp();
    expect(Object.keys(second.user).sort()).toEqual(Object.keys(first.user).sort());
    expect(second.token).toBeNull();
    const message = await mail(2);
    expect(message.text).toContain("already");
    expect(message.text).not.toContain("verify-email");
  });
  it("rejects a 5 character password", async () => {
    await expect(signUp("ann@x.com", "12345")).rejects.toThrow();
  });
  it("refuses a name too long to show, and drops characters that cannot be saved", async () => {
    const named = (name: string) => auth.api.signUpEmail({ body: { name, email: "ann@x.com", password: PASSWORD } });
    await expect(named("x".repeat(101))).rejects.toThrow("The name is too long.");
    expect(await db.select().from(users)).toHaveLength(0);
    await named(" A\0nn ");
    expect((await db.select().from(users))[0].name).toBe("Ann");
  });
  it("refuses a name made only of spaces", async () => {
    await expect(auth.api.signUpEmail({ body: { name: "   ", email: "ann@x.com", password: PASSWORD } })).rejects.toThrow("Fill in the name.");
    expect(await db.select().from(users)).toHaveLength(0);
  });
  it("treats capitals and spaces as the same address", async () => {
    await signUp(" Ann@X.com ");
    expect((await db.select().from(users))[0].email).toBe("ann@x.com");
  });
});

describe("confirming", () => {
  it("refuses sign-in before confirmation", async () => {
    await signUp();
    await expect(signIn()).rejects.toThrow();
    expect(await db.select().from(sessions)).toHaveLength(0);
  });
  it("needs the password", async () => {
    await signUp();
    const link = token(await mail());
    expect(await confirmEmail(auth, db, link, "someone-elses")).toBe("bad-password");
    expect((await db.select().from(users))[0].emailVerified).toBe(false);
    expect(await confirmEmail(auth, db, link, PASSWORD)).toBe("ok");
    expect((await signIn()).token).toBeTruthy();
  });
  it("rejects a made-up link", async () => {
    expect(await confirmEmail(auth, db, "nonsense", PASSWORD)).toBe("bad-link");
  });
});

describe("password reset", () => {
  it("proves the mailbox and replaces a password set by someone else", async () => {
    await signUp("ann@x.com", "set-by-a-stranger");
    await mail();
    const link = await resetToken();
    await auth.api.resetPassword({ body: { token: link, newPassword: "owner-password" } });
    expect((await db.select().from(users))[0].emailVerified).toBe(true);
    await expect(signIn("ann@x.com", "set-by-a-stranger")).rejects.toThrow();
    expect((await signIn("ann@x.com", "owner-password")).token).toBeTruthy();
    await expect(auth.api.resetPassword({ body: { token: link, newPassword: "another-password" } })).rejects.toThrow();
  });
  it("signs out other sessions", async () => {
    await confirmed();
    await signIn();
    const link = await resetToken();
    await auth.api.resetPassword({ body: { token: link, newPassword: "new-password-1" } });
    expect(await db.select().from(sessions)).toHaveLength(0);
  });
  it("sends nothing for an unknown address", async () => {
    await auth.api.requestPasswordReset({ body: { email: "nobody@x.com" } });
    expect(sent).toEqual([]);
  });
});

describe("limits", () => {
  it("limits sign-in attempts per address", async () => {
    for (let i = 0; i < 10; i++) await expect(signIn("ann@x.com", "wrong-password")).rejects.toMatchObject({ status: "UNAUTHORIZED" });
    await expect(signIn("ann@x.com", "wrong-password")).rejects.toMatchObject({ status: "TOO_MANY_REQUESTS" });
  });
  it("does not let a stranger's wrong guesses keep the owner out", async () => {
    await confirmed();
    const from = (address: string, password: string) =>
      auth.api.signInEmail({ body: { email: "ann@x.com", password }, headers: new Headers({ "x-real-ip": address }) });
    for (let i = 0; i < 10; i++) await expect(from("1.1.1.1", "wrong-password")).rejects.toMatchObject({ status: "UNAUTHORIZED" });
    await expect(from("1.1.1.1", "wrong-password")).rejects.toMatchObject({ status: "TOO_MANY_REQUESTS" });
    expect((await from("2.2.2.2", PASSWORD)).token).toBeTruthy();
  });
  it("still limits guesses that come from many places at once", async () => {
    await db.insert(rateEvents).values(Array.from({ length: 50 }, () => ({ key: "signin:ann@x.com" })));
    await expect(signIn("ann@x.com", "wrong-password")).rejects.toMatchObject({ status: "TOO_MANY_REQUESTS" });
  });
  it("still sends a reset after someone else used up the other mail", async () => {
    await signUp("ann@x.com", "set-by-a-stranger");
    for (let i = 0; i < 4; i++) await expect(signIn("ann@x.com", "set-by-a-stranger")).rejects.toThrow();
    await mail(3);
    sent = [];
    await auth.api.requestPasswordReset({ body: { email: "ann@x.com" } });
    expect((await mail()).subject).toBe("Reset your password");
  });
  it("limits mail per address", async () => {
    await confirmed();
    for (let i = 0; i < 6; i++) await auth.api.requestPasswordReset({ body: { email: "ann@x.com" } });
    await mail();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(sent).toHaveLength(3);
  });
});

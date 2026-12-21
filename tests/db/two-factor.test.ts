import { createHmac } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { sessions, users } from "@/db/schema";
import { createAuth } from "@/lib/auth/server";
import { close, db, empty, setup } from "./helpers";

const auth = createAuth(db, { secret: "test-secret-that-is-long-enough-0123456789", siteUrl: "http://localhost:3000", send: async () => {} });

beforeAll(setup);
beforeEach(empty);
afterAll(close);

const credentials = { email: "ann@x.com", password: "correct-horse" };

/** RFC 6238 with the defaults an authenticator app uses. */
function code(totpURI: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...new URL(totpURI).searchParams.get("secret")!].map((c) => alphabet.indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", key).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** The cookies a browser would send back. */
const jar = (headers: Headers) =>
  new Headers({ cookie: headers.getSetCookie().map((c) => c.split(";")[0]).join("; "), origin: "http://localhost:3000" });

const signIn = () => auth.api.signInEmail({ body: credentials, returnHeaders: true });

async function enrolled() {
  await auth.api.signUpEmail({ body: { name: "Ann", ...credentials } });
  await db.update(users).set({ emailVerified: true });
  const session = jar((await signIn()).headers);
  const setUp = await auth.api.enableTwoFactor({ body: { password: credentials.password }, headers: session });
  if (!("totpURI" in setUp)) throw new Error("no key returned");
  const confirmed = await auth.api.verifyTOTP({ body: { code: code(setUp.totpURI) }, headers: session, returnHeaders: true });
  return { ...setUp, session: jar(confirmed.headers) };
}

it("asks for the second step and opens no session", async () => {
  await enrolled();
  await db.delete(sessions);
  const { response } = await signIn();
  expect(response).toMatchObject({ twoFactorRedirect: true });
  expect(await db.select().from(sessions)).toHaveLength(0);
});

it("accepts a backup code once", async () => {
  const { backupCodes } = await enrolled();
  await db.delete(sessions);
  const first = jar((await signIn()).headers);
  await auth.api.verifyBackupCode({ body: { code: backupCodes[0] }, headers: first });
  expect(await db.select().from(sessions)).toHaveLength(1);
  const second = jar((await signIn()).headers);
  await expect(auth.api.verifyBackupCode({ body: { code: backupCodes[0] }, headers: second })).rejects.toThrow();
});

it("needs the password to turn it off", async () => {
  const { session } = await enrolled();
  await expect(auth.api.disableTwoFactor({ body: { password: "wrong-password" }, headers: session })).rejects.toThrow();
  expect((await db.select().from(users))[0].twoFactorEnabled).toBe(true);
  await auth.api.disableTwoFactor({ body: { password: credentials.password }, headers: session });
  expect((await db.select().from(users))[0].twoFactorEnabled).toBe(false);
});

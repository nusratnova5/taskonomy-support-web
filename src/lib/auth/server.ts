/** Accounts, passwords and sessions, kept in the support database. */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { after } from "next/server";
import { twoFactor } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { getDb, type Database } from "@/db/client";
import { isBlocked } from "@/db/customers";
import { normalizeEmail } from "@/db/email";
import { hit } from "@/db/rate-limit";
import { accounts, rateLimits, sessions, twoFactors, users, verifications } from "@/db/schema";
import { readEnv } from "@/lib/env";
import { HOUR } from "@/lib/dates";
import { confirmMail, existingMail, resetMail } from "@/lib/mail/account";
import { sendMail, type Mail } from "@/lib/mail/send";
import { withoutNul } from "@/lib/text";
import { addressIn } from "@/lib/visitor";
import { MIN_PASSWORD } from "./password";

const MAX_NAME = 100;
const DAY_SECONDS = 86_400;

type Options = { secret: string; siteUrl: string; send: (mail: Mail) => Promise<void> };

export function createAuth(db: Database, { secret, siteUrl, send }: Options) {
  const site = siteUrl.replace(/\/$/, "");
  // Not awaited: how long sending takes would tell whether the address has an account.
  // Reset has its own allowance, so the other mail cannot be used up to stop someone recovering.
  const deliver = async (mail: Mail, kind: "reset" | "account" = "account") => {
    const work = () =>
      hit(db, `mail:${kind}:${mail.to}`, 3, HOUR)
        .then((allowed) => (allowed ? send(mail) : undefined))
        .catch((error) => console.error(`Email failed: ${mail.subject}`, error));
    // `after` keeps the server running until the mail is out; a plain background promise is frozen once the response is sent, and the mail server times out.
    try {
      after(work);
    } catch {
      // Not inside a request (a script or a test): nothing will freeze it.
      void work();
    }
  };
  const page = (path: string, token: string) => `${site}${path}?token=${encodeURIComponent(token)}`;

  return betterAuth({
    appName: "Taskonomy Support",
    secret,
    baseURL: site,
    // Also accept localhost while developing, since the site URL may be a network address.
    trustedOrigins: process.env.NODE_ENV === "production" ? [] : ["http://localhost:3000"],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        twoFactor: twoFactors,
        rateLimit: rateLimits,
      },
    }),
    // Not settable from a sign-up request; only the team's block button changes it.
    user: { additionalFields: { blockedAt: { type: "date", required: false, input: false } } },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 3600,
      sendResetPassword: ({ user, token }) => deliver(resetMail(user.email, page("/reset-password", token)), "reset"),
      onExistingUserSignUp: ({ user }) => deliver(existingMail(user.email, site)),
      // The reset link went to the mailbox, so the address is proven.
      onPasswordReset: async ({ user }) => {
        await db.update(users).set({ emailVerified: true }).where(eq(users.id, user.id));
      },
    },
    emailVerification: {
      sendVerificationEmail: ({ user, token }) => deliver(confirmMail(user.email, page("/verify-email", token))),
      sendOnSignIn: true,
      autoSignInAfterVerification: false,
    },
    session: { expiresIn: 7 * DAY_SECONDS, updateAge: DAY_SECONDS },
    rateLimit: { enabled: true, storage: "database" },
    advanced: {
      database: { generateId: "uuid" },
      // Set by our own proxy; see deploy/Caddyfile.
      ipAddress: { ipAddressHeaders: ["x-real-ip"] },
    },
    // Confirming goes through our page, which also asks for the password.
    disabledPaths: ["/verify-email"],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const body: Record<string, unknown> = { ...ctx.body };
        if (typeof body.name === "string") {
          body.name = withoutNul(body.name).trim();
          if (!body.name) throw new APIError("BAD_REQUEST", { message: "Fill in the name." });
          if ((body.name as string).length > MAX_NAME) throw new APIError("BAD_REQUEST", { message: "The name is too long." });
        }
        if (typeof body.email !== "string") return { context: { body } };
        const address = normalizeEmail(body.email);
        if (ctx.path === "/sign-in/email") {
          // Per visitor first, so one person's wrong guesses do not keep the owner out. The second
          // limit is for guesses sent from many places at once.
          const allowed =
            (await hit(db, `signin:${address}:${addressIn(ctx.headers)}`, 10, HOUR / 4)) && (await hit(db, `signin:${address}`, 50, HOUR / 4));
          if (!allowed) throw new APIError("TOO_MANY_REQUESTS", { message: "Too many attempts. Please try again later." });
        }
        // Said plainly: the person is known to us, and the contact form still works for an appeal.
        if (ctx.path === "/sign-in/email" && (await isBlocked(db, address))) {
          throw new APIError("FORBIDDEN", { message: "This account has been blocked. Please contact us if you think this is a mistake." });
        }
        return { context: { body: { ...body, email: address } } };
      }),
    },
    // nextCookies has to be last.
    plugins: [twoFactor({ issuer: "Taskonomy Support" }), nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let instance: Auth | undefined;

/** Built on first use, so `npm run build` needs no database or settings. */
export function getAuth(): Auth {
  if (!instance) {
    const { authSecret, siteUrl } = readEnv(process.env);
    instance = createAuth(getDb(), { secret: authSecret, siteUrl, send: sendMail });
  }
  return instance;
}

import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import type { Inline } from "./images";

/** `text` is always there; `html` is the designed version, shown by mail apps that can. */
export type Mail = { to: string; subject: string; text: string; html?: string; /** Pictures the html shows by `cid:`. */ images?: Inline[] };

type Env = Record<string, string | undefined>;
type Smtp = { transport: string | { host: string; port: number; secure: boolean; auth: { user: string; pass: string } }; from: string | { name: string; address: string } };

/**
 * Where mail goes out. Either SMTP_HOST + SMTP_PASSWORD (with optional SMTP_PORT, SMTP_SECURE, SMTP_USER), or one SMTP_URL.
 * The sender is MAIL_FROM, shown as MAIL_FROM_NAME (default "Taskonomy Support") unless MAIL_FROM already has a name. Port 465 means SSL unless SMTP_SECURE says otherwise. SMTP_USER defaults to the sender address.
 */
export function smtpConfig(env: Env = process.env): Smtp | null {
  const address = env.MAIL_FROM?.trim();
  if (!address) return null;
  const name = env.MAIL_FROM_NAME?.trim() || "Taskonomy Support";
  const from = address.includes("<") ? address : { name, address };
  if (env.SMTP_HOST && env.SMTP_PASSWORD) {
    const port = Number(env.SMTP_PORT) || 465;
    const secure = env.SMTP_SECURE ? env.SMTP_SECURE !== "false" : port === 465;
    return { from, transport: { host: env.SMTP_HOST, port, secure, auth: { user: env.SMTP_USER || (typeof from === "string" ? from : from.address).replace(/^.*<|>$/g, ""), pass: env.SMTP_PASSWORD } } };
  }
  return env.SMTP_URL ? { from, transport: env.SMTP_URL } : null;
}

/** Without a complete setting no email goes out, so pages must not promise one. */
export const canEmail = (env: Env = process.env) => smtpConfig(env) !== null;

/** How long to wait on the mail server before giving up, in milliseconds. */
const TIMEOUTS = { connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 };
const RETRY_AFTER = 3000;

let cached: { key: string; transporter: Transporter } | undefined;
function transporter(smtp: Smtp) {
  const key = JSON.stringify(smtp);
  if (cached?.key !== key) {
    const transport = typeof smtp.transport === "string" ? nodemailer.createTransport(`${smtp.transport}${smtp.transport.includes("?") ? "&" : "?"}${new URLSearchParams(Object.entries(TIMEOUTS).map(([k, v]) => [k, String(v)]))}`) : nodemailer.createTransport({ ...smtp.transport, ...TIMEOUTS });
    cached = { key, transporter: transport };
  }
  return cached.transporter;
}

/** A network problem, a timeout or a "try again later" (4xx) is worth one more try. A wrong password or a refused address is not. */
export function isTemporary(error: unknown): boolean {
  const { code, responseCode } = (error ?? {}) as { code?: string; responseCode?: number };
  if (typeof responseCode === "number") return responseCode >= 400 && responseCode < 500;
  return ["ECONNECTION", "ETIMEDOUT", "ESOCKET", "ECONNRESET", "ECONNREFUSED", "EDNS", "EAI_AGAIN", "ENOTFOUND"].includes(code ?? "");
}

/** What went wrong, in words that are safe to store: no passwords, no mail text. */
export const describeError = (error: unknown) => (error instanceof Error ? `${(error as { code?: string }).code ?? error.name}: ${error.message}` : String(error));

/** Tries once more after a short wait when the failure was temporary. */
export async function withRetry(attempt: () => Promise<void>, wait: (ms: number) => Promise<void> = (ms) => new Promise((done) => setTimeout(done, ms))) {
  try {
    await attempt();
    return { ok: true as const, attempts: 1 };
  } catch (first) {
    if (!isTemporary(first)) return { ok: false as const, attempts: 1, error: first };
    await wait(RETRY_AFTER);
    try {
      await attempt();
      return { ok: true as const, attempts: 2 };
    } catch (second) {
      return { ok: false as const, attempts: 2, error: second };
    }
  }
}

/** Written to the log best-effort: a database problem must never stop an email. */
async function record(mail: Mail, ok: boolean, attempts: number, error?: string) {
  try {
    const [{ getDb }, { logEmail }] = await Promise.all([import("@/db/client"), import("@/db/email-log")]);
    await logEmail(getDb(), { to: mail.to, subject: mail.subject, ok, attempts, error });
  } catch (logError) {
    console.error("Could not record the email in the log", logError instanceof Error ? logError.message : logError);
  }
}

/** Never throws: a mail problem must not lose a ticket. The password is never logged. */
export async function deliver(mail: Mail): Promise<boolean> {
  const smtp = smtpConfig();
  if (!smtp) {
    // The text can hold a private link, so it is only printed on a developer's machine.
    const log = process.env.NODE_ENV === "production" ? console.error : console.warn;
    log(`Email not sent (SMTP settings or MAIL_FROM missing): ${mail.subject}`);
    if (process.env.NODE_ENV === "development") console.warn(mail.text);
    return false;
  }
  const { images, ...rest } = mail;
  const result = await withRetry(async () => {
    await transporter(smtp).sendMail({
      from: smtp.from,
      ...rest,
      attachments: images?.map((i) => ({ filename: i.name, content: i.bytes, contentType: i.contentType, cid: i.cid, contentDisposition: "inline" as const })),
    });
  });
  if (result.ok) {
    await record(mail, true, result.attempts);
    return true;
  }
  const reason = describeError(result.error);
  console.error(`Email failed after ${result.attempts} ${result.attempts === 1 ? "try" : "tries"}: ${mail.subject} (to ${mail.to})`, reason);
  await record(mail, false, result.attempts, reason);
  return false;
}

export const sendMail = async (mail: Mail): Promise<void> => {
  await deliver(mail);
};

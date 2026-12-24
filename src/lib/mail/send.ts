import nodemailer from "nodemailer";

export type Mail = { to: string; subject: string; text: string };

/** Without both settings no email goes out, so pages must not promise one. */
export const canEmail = (env: Record<string, string | undefined> = process.env) => Boolean(env.SMTP_URL && env.MAIL_FROM);

/** Never throws: a mail problem must not lose a ticket. */
export async function sendMail(mail: Mail): Promise<void> {
  const { SMTP_URL, MAIL_FROM, NODE_ENV } = process.env;
  try {
    if (!SMTP_URL || !MAIL_FROM) {
      // The text can hold a private link, so it is only printed on a developer's machine.
      const log = NODE_ENV === "production" ? console.error : console.warn;
      log(`Email not sent (SMTP_URL or MAIL_FROM missing): ${mail.subject}`);
      if (NODE_ENV === "development") console.warn(mail.text);
      return;
    }
    await nodemailer.createTransport(SMTP_URL).sendMail({ from: MAIL_FROM, ...mail });
  } catch (error) {
    console.error(`Email failed: ${mail.subject}`, error);
  }
}

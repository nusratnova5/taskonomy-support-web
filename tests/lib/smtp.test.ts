import { expect, it } from "vitest";
import { canEmail, smtpConfig } from "@/lib/mail/send";

const hostinger = { SMTP_HOST: "smtp.hostinger.com", SMTP_PORT: "465", SMTP_PASSWORD: "pw", MAIL_FROM: "help@taskonomy.app" };

it("uses SSL on port 465, signing in as the sender", () => {
  expect(smtpConfig(hostinger)).toEqual({
    from: { name: "Taskonomy Support", address: "help@taskonomy.app" },
    transport: { host: "smtp.hostinger.com", port: 465, secure: true, auth: { user: "help@taskonomy.app", pass: "pw" } },
  });
});

it("takes the sign-in name from a 'Name <address>' sender, or SMTP_USER", () => {
  expect(smtpConfig({ ...hostinger, MAIL_FROM: "Taskonomy <help@taskonomy.app>" })?.transport).toMatchObject({ auth: { user: "help@taskonomy.app" } });
  expect(smtpConfig({ ...hostinger, SMTP_USER: "other@x.com" })?.transport).toMatchObject({ auth: { user: "other@x.com" } });
});

it("uses STARTTLS on other ports unless told otherwise, and still accepts one SMTP_URL", () => {
  expect(smtpConfig({ ...hostinger, SMTP_PORT: "587" })?.transport).toMatchObject({ port: 587, secure: false });
  expect(smtpConfig({ ...hostinger, SMTP_PORT: "587", SMTP_SECURE: "true" })?.transport).toMatchObject({ secure: true });
  expect(smtpConfig({ SMTP_URL: "smtp://u:p@h:587", MAIL_FROM: "a@x.com" })).toEqual({ from: { name: "Taskonomy Support", address: "a@x.com" }, transport: "smtp://u:p@h:587" });
});

it("sends nothing without a complete setting", () => {
  expect([{}, { MAIL_FROM: "a@x.com" }, { ...hostinger, SMTP_PASSWORD: "" }, { ...hostinger, MAIL_FROM: "" }].map((e) => canEmail(e))).toEqual([false, false, false, false]);
  expect(canEmail(hostinger)).toBe(true);
});

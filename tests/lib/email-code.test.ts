import { describe, expect, it } from "vitest";
import { emailCodeError } from "@/lib/auth/email-code";

describe("emailCodeError", () => {
  it.each(["otp_disabled", "user_not_found", "signup_disabled"])(
    "does not reveal that there is no account (%s)",
    (code) => expect(emailCodeError({ code, message: "no" })).toBeNull(),
  );
  it("shows other problems", () =>
    expect(emailCodeError({ code: "over_email_send_rate_limit", message: "Wait" })).toBe("Wait"));
  it("is quiet on success", () => expect(emailCodeError(null)).toBeNull());
});

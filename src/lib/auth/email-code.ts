/** These would tell a stranger whether an address has an account. */
const HIDDEN = new Set(["otp_disabled", "user_not_found", "signup_disabled"]);

export function emailCodeError(error: { code?: string; message: string } | null): string | null {
  if (!error || HIDDEN.has(error.code ?? "")) return null;
  return error.message;
}

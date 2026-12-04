const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_REGEX = /(?:\+?\d[\d\s\-().]{7,}\d)/g;
const SECRET_TOKEN_REGEX = /\b(?:sk|pk|vck|ghp|xox[baprs])_[A-Za-z0-9_-]{12,}\b/g;

export const redactPii = (input: string): string =>
  input
    .replace(EMAIL_REGEX, "[redacted-email]")
    .replace(SECRET_TOKEN_REGEX, "[redacted-token]")
    .replace(PHONE_REGEX, "[redacted-phone]");

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { redactPii } from "./redact-pii";

describe("redactPii", () => {
  it("redacts email addresses, phone numbers, and prefixed API tokens", () => {
    const raw =
      "Contact jane.doe@acme.io or +1 (415) 555-0199 with token sk_test_1234567890abcdef";
    const cleaned = redactPii(raw);
    assert.equal(
      cleaned,
      "Contact [redacted-email] or [redacted-phone] with token [redacted-token]",
    );
  });

  it("preserves normal product and pricing questions untouched", () => {
    const raw = "Do you offer a referral program for 40 seats at $199/mo?";
    assert.equal(redactPii(raw), raw);
  });
});

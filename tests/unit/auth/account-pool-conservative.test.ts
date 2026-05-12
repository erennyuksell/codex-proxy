import "@helpers/account-pool-setup.js";

import { describe, expect, it, vi, beforeEach } from "vitest";
import { createMemoryPersistence } from "@helpers/account-pool-factory.js";
import { createMockConfig } from "@helpers/config.js";
import { createValidJwt } from "@helpers/jwt.js";
import { getConfig } from "@src/config.js";
import { AccountPool } from "@src/auth/account-pool.js";

function makePool(): AccountPool {
  return new AccountPool({
    persistence: createMemoryPersistence(),
    rotationStrategy: "least_used",
    initialToken: null,
    rateLimitBackoffSeconds: 60,
  });
}

describe("AccountPool conservative single-account mode", () => {
  beforeEach(() => {
    vi.mocked(getConfig).mockReturnValue(createMockConfig({
      safety: {
        conservative_mode: true,
        single_account_mode: true,
      },
    }));
  });

  it("rejects adding a second enabled account and rolls it back", () => {
    const pool = makePool();
    pool.addAccount(createValidJwt({ accountId: "acct-a", email: "a@test.com" }));

    expect(() => {
      pool.addAccount(createValidJwt({ accountId: "acct-b", email: "b@test.com" }));
    }).toThrow(/single-account mode/);

    expect(pool.getAccounts()).toHaveLength(1);
    expect(pool.getAccounts()[0].email).toBe("a@test.com");
  });

  it("forces runtime rotation changes back to sticky", () => {
    const pool = makePool();
    pool.setRotationStrategy("round_robin");

    pool.addAccount(createValidJwt({ accountId: "acct-a", email: "a@test.com" }));
    const acquired = pool.acquire();

    expect(acquired?.accountId).toBe("acct-a");
  });
});

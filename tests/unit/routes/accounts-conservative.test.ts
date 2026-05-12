import "@helpers/account-pool-setup.js";

import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryPersistence } from "@helpers/account-pool-factory.js";
import { createMockConfig } from "@helpers/config.js";
import { createValidJwt } from "@helpers/jwt.js";
import { getConfig } from "@src/config.js";
import { AccountPool } from "@src/auth/account-pool.js";
import { createAccountRoutes } from "@src/routes/accounts.js";

vi.mock("@src/auth/oauth-pkce.js", () => ({
  startOAuthFlow: vi.fn(),
  refreshAccessToken: vi.fn(),
}));

const scheduler = {
  scheduleOne: vi.fn(),
  clearOne: vi.fn(),
  isRefreshing: vi.fn(() => false),
};

describe("account routes conservative mode", () => {
  let pool: AccountPool;
  let app: Hono;

  beforeEach(() => {
    vi.mocked(getConfig).mockReturnValue(createMockConfig({
      safety: {
        conservative_mode: true,
        disable_live_usage_fetches: true,
      },
    }));
    pool = new AccountPool({
      persistence: createMemoryPersistence(),
      rotationStrategy: "least_used",
      initialToken: null,
      rateLimitBackoffSeconds: 60,
    });
    const routes = createAccountRoutes(pool, scheduler as never);
    app = new Hono();
    app.route("/", routes);
  });

  it("returns cached quota metadata without a live usage fetch", async () => {
    const id = pool.addAccount(createValidJwt({ accountId: "acct-a", email: "a@test.com" }));

    const res = await app.request(`/auth/accounts/${id}/quota`);

    expect(res.status).toBe(200);
    const body = await res.json() as {
      quota: unknown;
      raw: unknown;
      live: boolean;
      disabled: boolean;
    };
    expect(body.quota).toBeNull();
    expect(body.raw).toBeNull();
    expect(body.live).toBe(false);
    expect(body.disabled).toBe(true);
  });
});

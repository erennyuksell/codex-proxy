import type { AccountEntry } from "../auth/types.js";
import type { AppConfig } from "../config-schema.js";

export interface SafetyConfig {
  conservative_mode: boolean;
  single_account_mode: boolean;
  disable_live_usage_fetches: boolean;
  require_proxy_api_key: boolean;
  local_only: boolean;
  allow_proxy_auto_assignment: boolean;
  allow_proxy_auto_detect: boolean;
  allow_env_proxy: boolean;
}

const DEFAULT_SAFETY: SafetyConfig = {
  conservative_mode: false,
  single_account_mode: false,
  disable_live_usage_fetches: false,
  require_proxy_api_key: false,
  local_only: false,
  allow_proxy_auto_assignment: true,
  allow_proxy_auto_detect: true,
  allow_env_proxy: true,
};

export function getSafetyConfig(config: Partial<AppConfig>): SafetyConfig {
  return {
    ...DEFAULT_SAFETY,
    ...(config as { safety?: Partial<SafetyConfig> }).safety,
  };
}

export function liveUsageFetchesDisabled(config: Partial<AppConfig>): boolean {
  const safety = getSafetyConfig(config);
  return safety.conservative_mode || safety.disable_live_usage_fetches;
}

export function proxyAutoAssignmentAllowed(config: Partial<AppConfig>): boolean {
  const safety = getSafetyConfig(config);
  return !safety.conservative_mode && safety.allow_proxy_auto_assignment;
}

export function proxyAutoDetectAllowed(config: Partial<AppConfig>): boolean {
  const safety = getSafetyConfig(config);
  return !safety.conservative_mode && safety.allow_proxy_auto_detect;
}

export function validateServerSafety(config: Partial<AppConfig>, host: string): void {
  const safety = getSafetyConfig(config);
  if (safety.local_only || safety.conservative_mode) {
    const localHosts = new Set(["127.0.0.1", "localhost", "::1"]);
    if (!localHosts.has(host)) {
      throw new Error(
        `Conservative mode requires a local-only server host; got "${host}". ` +
        "Use server.host: 127.0.0.1 or disable safety.local_only explicitly.",
      );
    }
  }

  if (safety.require_proxy_api_key || safety.conservative_mode) {
    const key = config.server?.proxy_api_key?.trim();
    if (!key || key === "pwd") {
      throw new Error(
        "Conservative mode requires a non-default server.proxy_api_key. " +
        "Set a strong key in data/local.yaml.",
      );
    }
  }
}

export function assertSingleEnabledAccount(
  config: Partial<AppConfig>,
  entries: AccountEntry[],
): void {
  const safety = getSafetyConfig(config);
  if (!safety.single_account_mode && !safety.conservative_mode) return;

  const enabled = entries.filter((entry) => entry.status !== "disabled");
  if (enabled.length <= 1) return;

  const labels = enabled
    .map((entry) => entry.email ?? entry.accountId ?? entry.id)
    .join(", ");
  throw new Error(
    `Conservative single-account mode allows only one enabled account; found ${enabled.length}: ${labels}. ` +
    "Disable or delete extra accounts before starting/adding another account.",
  );
}

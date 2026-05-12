# Local Conservative Fork

This fork is configured for a single local ChatGPT account behind a local IDE
client. It is not an official OpenAI integration and does not change the
account, subscription, or Terms of Use risk of using ChatGPT credentials outside
OpenAI's official clients.

## Defaults changed in this fork

- `server.host` defaults to `127.0.0.1`.
- `auth.rotation_strategy` defaults to `sticky`.
- `data/local.yaml` is generated with a random `server.proxy_api_key`.
- `safety.conservative_mode` is enabled in `config/default.yaml`.
- `safety.single_account_mode` rejects more than one enabled account.
- `safety.disable_live_usage_fetches` disables active `/codex/usage` calls from
  account import, quota refresh endpoints, and admin connection tests.
- `safety.allow_proxy_auto_assignment` disables round-robin proxy assignment.
- `safety.allow_proxy_auto_detect` disables local proxy port auto-detection.
- `safety.allow_env_proxy` ignores `HTTPS_PROXY` unless explicitly re-enabled.

## Recommended local setup

Keep `data/local.yaml` minimal:

```yaml
server:
  host: "127.0.0.1"
  port: 8080
  proxy_api_key: "replace-with-a-long-random-value"
```

Do not expose this service to a LAN, VPS, tunnel, or public Docker port. If you
previously used the upstream default `pwd` key, replace it before starting.

## Still intentionally unsupported

- Account sharing is not made compliant by this fork.
- Multi-account rotation is intentionally blocked.
- Proxy `auto` assignment is intentionally blocked.
- Live quota checks are intentionally disabled by default; cached/passive quota
  data can still appear from normal model responses.

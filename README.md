# omp-manual-account

English · [简体中文](README.zh-CN.md)

Choose one OAuth login per provider in each [Oh My Pi (omp)](https://omp.sh/) session. The picker shows remaining quota and time until reset (for example, `1d 2h 3m`). Each time you open it, the countdown is recalculated and rounded up to the next minute. No automatic switch to another login.

Community extension for omp **19.8.15**. Supports identifiable OAuth logins such as Codex, Anthropic, GitHub Copilot and Gemini CLI. No build step or runtime dependencies.

## Install

```sh
omp plugin install github:Nigh/omp-manual-account
```

Restart omp. If you previously installed the standalone `~/.omp/agent/extensions/manual-codex.js`, move it **outside** the extensions directory first. Do not load both copies.

## Choose an account

1. Sign in with `/login` in omp. Use `omp usage accounts` in a terminal to list saved identity keys.
2. Choose with the arrow keys and Enter. Esc or **Not now** blocks requests until you choose. The picker asks omp for usage reports. Missing or ambiguous data and timeouts (4 seconds) never prevent selection. A dash means no known value or upcoming reset.
3. Run `/oauth-account` while idle to change the current provider's account or after switching providers. Cancel to keep the current choice. New, resumed and branched sessions ask again.

### Explicit selection and scripts

```sh
omp --oauth-account user@example.com
omp --oauth-account 'email:user@example.com|org:org-example' -p 'Review my changes'
```

Pass an exact email or full identity key for the initial model's provider. Use a full key for shared emails. Invalid selectors block requests. `/codex-account` and `--codex-account` target Codex specifically. Other providers without OAuth logins keep their normal API key routing.

## Language

The interface supports English, Simplified Chinese and Traditional Chinese. Set `OMP_MANUAL_ACCOUNT_LANG` to override the system locale:

```sh
OMP_MANUAL_ACCOUNT_LANG=zh-CN omp
```

```powershell
$env:OMP_MANUAL_ACCOUNT_LANG = 'en'; omp
```

Priority: `OMP_MANUAL_ACCOUNT_LANG`, `LC_ALL`, `LC_MESSAGES`, `LANG`, then the runtime locale. `zh-Hant`, `zh-TW`, `zh-HK` and `zh-MO` select Traditional Chinese; other Chinese locales default to Simplified Chinese. Unsupported languages fall back to English.

## Scope and privacy

[Native session pinning](https://github.com/can1357/oh-my-pi/blob/main/docs/auth-broker-gateway.md#how-sessions-choose-and-keep-an-account) can fall back to another login. This extension restricts the session’s OAuth pool to one identity before pinning it. It also wraps omp’s internal `keys.get` and `keys.getWithCredential` methods to restrict auxiliary session IDs. These APIs may change between omp releases. Use `/oauth-account`, not `/session pin` or `/session unpin`, to change the allowed account.

This is a routing preference, **not an access-control boundary**. It does not remove stored credentials, disable omp’s quota checks or affect processes that run without the extension. The extension does not store tokens or send telemetry. The picker and confirmation show account details; redact them before sharing screenshots or logs.

## Development

```sh
npm test
omp --no-extensions -e ./src/index.js
```

Run tests with Node.js 20 or newer. Cancel the picker, choose with `/oauth-account`, then run `/new` and verify that no account is preselected.

Uninstall with `omp plugin uninstall omp-manual-account`, then restart omp.

[MIT License](LICENSE) · [Report an issue](https://github.com/Nigh/omp-manual-account/issues)

# omp-manual-account

English · [简体中文](README.zh-CN.md)

Choose one OpenAI Codex login for each [Oh My Pi (omp)](https://omp.sh/) session. If that account hits a limit, stop or wait instead of spending another account’s quota.

This is a community extension, not an official OpenAI or omp plugin. It targets **`openai-codex` OAuth** on omp **19.8.15**. No build step or runtime dependencies.

## Install

```sh
omp plugin install github:Nigh/omp-manual-account
```

Restart omp. If you previously installed the standalone `~/.omp/agent/extensions/manual-codex.js`, move it **outside** the extensions directory first. Do not load both copies.

## Choose an account

1. Sign in with `/login` in omp. Use `omp usage accounts` in a terminal to list saved identity keys.
2. Start omp with a Codex model. Select an account with the arrow keys and Enter. **Not now** or Esc leaves Codex requests blocked, even with just one login.
3. Check the status line for the credential number. Run `/codex-account` while idle to change accounts. Cancelling this switch keeps the current choice.

New, resumed and branched sessions ask again. If you start with another provider, run `/codex-account` before switching to Codex. Other providers are unchanged.

### Explicit selection and scripts

```sh
omp --codex-account user@example.com
omp --codex-account 'email:user@example.com|org:org-example' -p 'Review my changes'
```

Inside omp, `/codex-account user@example.com` also works. Emails must match exactly, ignoring case. If several workspaces share an email, pass the full identity key from `omp usage accounts`. Quote keys in your shell because `|` starts a pipeline. Only logins with an email appear in the picker.

The flag applies to the initial session only. Without a UI, pass it explicitly. An unknown or ambiguous selector blocks Codex requests, including when replacing a previous choice. Fix the selector or open `/codex-account` again.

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

[Native session pinning](https://github.com/can1357/oh-my-pi/blob/main/docs/auth-broker-gateway.md#how-sessions-choose-and-keep-an-account) can fall back to another login. This extension restricts the session’s OAuth pool to one identity before pinning it. It also wraps omp’s internal `keys.get` and `keys.getWithCredential` methods to restrict auxiliary session IDs. These APIs may change between omp releases. Use `/codex-account`, not `/session pin` or `/session unpin`, to change the allowed account.

This is a routing preference, **not an access-control boundary**. It does not remove stored credentials, disable omp’s quota checks or affect processes that run without the extension. The extension does not store tokens or send telemetry. The picker and confirmation show account details; redact them before sharing screenshots or logs.

## Development

```sh
npm test
omp --no-extensions -e ./src/index.js
```

Run tests with Node.js 20 or newer. For a manual check, cancel the initial picker, choose an account with `/codex-account`, then run `/new` and verify that no account is preselected.

Uninstall with `omp plugin uninstall omp-manual-account`, then restart omp.

[MIT License](LICENSE) · [Report an issue](https://github.com/Nigh/omp-manual-account/issues)

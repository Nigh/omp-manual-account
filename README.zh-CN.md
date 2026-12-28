# omp-manual-account

[English](README.md) · 简体中文

在 [Oh My Pi（omp）](https://omp.sh/) 的每次会话中，按提供商手动指定唯一的 OAuth 账户，不自动换号。选择器显示剩余额度和重置倒计时，例如「1天2小时3分钟后重置」。每次打开时重新计算，不足一分钟按一分钟显示。

社区插件，面向 omp **19.8.15**。支持 omp 能识别身份的 OAuth 登录，包括 Codex、Anthropic、GitHub Copilot 和 Gemini CLI。无需构建，无运行时依赖。

## 安装

```sh
omp plugin install github:Nigh/omp-manual-account
```

重启 omp 后生效。若已安装独立脚本 `~/.omp/agent/extensions/manual-codex.js`，请先将它移到扩展目录外，避免重复加载。

## 选择账户

1. 在 omp 中用 `/login` 登录。在终端执行 `omp usage accounts` 可查看已保存的账户身份键。
2. 用方向键选择，按回车确认。选择「暂不选择」或按 Esc 会阻止请求。选择器从 omp 获取额度，缺少数据、无法确认归属或超时（4 秒）时仍可手选。「—」表示数值或下次重置时间未知。
3. 在主会话空闲时用 `/oauth-account` 更换当前提供商的账户，取消换号则保留原选择。切换提供商后也用此命令选账户。新建、恢复和分支会话时需重新选择。

### 直接指定与脚本调用

```sh
omp --oauth-account user@example.com
omp --oauth-account 'email:user@example.com|org:org-example' -p '检查我的改动'
```

启动参数仅适用于初始模型的提供商。使用完整邮箱或身份键。多个账户共用邮箱时须指定完整身份键。无效输入会阻止请求。`/codex-account` 和 `--codex-account` 专用于 Codex。其他未登录 OAuth 的提供商仍按原方式使用 API 密钥。

## 语言

支持英语、简体中文和繁体中文。可设置 `OMP_MANUAL_ACCOUNT_LANG` 覆盖系统语言：

```sh
OMP_MANUAL_ACCOUNT_LANG=zh-TW omp
```

```powershell
$env:OMP_MANUAL_ACCOUNT_LANG = 'zh-CN'; omp
```

语言优先级：`OMP_MANUAL_ACCOUNT_LANG`、`LC_ALL`、`LC_MESSAGES`、`LANG`、运行时区域设置。`zh-Hant`、`zh-TW`、`zh-HK`、`zh-MO` 使用繁体中文，其他中文区域默认使用简体中文。不支持的语言回退到英语。

## 适用范围与隐私

[omp 原生固定账户功能](https://github.com/can1357/oh-my-pi/blob/main/docs/auth-broker-gateway.md#how-sessions-choose-and-keep-an-account)在指定账户不可用时仍可能换号。插件先将会话的 OAuth 账户池限制为一个身份，再固定该账户。插件还会包装 omp 内部的 `keys.get` 和 `keys.getWithCredential`，限制辅助请求使用的会话 ID。omp 升级后这些接口可能变化。请用 `/oauth-account` 换号，不要用 `/session pin` 或 `/session unpin` 更改允许的账户。

这是账户路由限制，**不属于安全隔离机制**。插件不删除凭据，不关闭 omp 的额度检查，也不控制未加载插件的进程。插件不存储令牌，不发送遥测数据。选择器和确认提示会显示账户信息，分享截图或日志前请脱敏。

## 开发与卸载

```sh
npm test
omp --no-extensions -e ./src/index.js
```

测试需要 Node.js 20 或更高版本。手动验证：取消首次选择，用 `/oauth-account` 选择账户，再执行 `/new`，确认新会话不预选账户。

执行 `omp plugin uninstall omp-manual-account` 后重启 omp 即可卸载。

[MIT 许可证](LICENSE) · [反馈问题](https://github.com/Nigh/omp-manual-account/issues)

# omp-manual-account

[English](README.md) · 简体中文

为每次 [Oh My Pi（omp）](https://omp.sh/) 会话手动指定一个 OpenAI Codex 账户。账户额度耗尽时，等待或停止请求，不自动借用其他账户的额度。

这是社区插件，非 OpenAI 或 omp 官方产品。适用于 omp **19.8.15** 的 **`openai-codex` OAuth** 登录。无需构建，无运行时依赖。

## 安装

```sh
omp plugin install github:Nigh/omp-manual-account
```

重启 omp 后生效。若已安装独立脚本 `~/.omp/agent/extensions/manual-codex.js`，请先将它移到扩展目录外，避免重复加载。

## 选择账户

1. 在 omp 中用 `/login` 登录。在终端执行 `omp usage accounts` 可查看已保存的账户身份键。
2. 使用 Codex 模型启动 omp。用方向键选中账户，按回车确认。选择「暂不选择」或按 Esc 会阻止 Codex 请求，即使只有一个账户也不会自动选中。
3. 在状态栏查看账户编号。主会话空闲时输入 `/codex-account` 可换号，取消换号则保留当前账户。

新建、恢复或分支会话时需重新选择。若启动时使用其他提供商，请先运行 `/codex-account` 再切换到 Codex。插件不改变其他提供商的行为。

### 直接指定与脚本调用

```sh
omp --codex-account user@example.com
omp --codex-account 'email:user@example.com|org:org-example' -p '检查我的改动'
```

会话中也可输入 `/codex-account user@example.com`。邮箱须完整匹配，不区分大小写。多个工作区共用同一个邮箱时，请使用 `omp usage accounts` 列出的完整身份键。终端中请加引号，避免把 `|` 解析为管道。选择器只列出有邮箱的账户。

启动参数仅适用于初始会话。无交互界面时须显式传入。指定的账户不存在或匹配多个账户时，插件会阻止 Codex 请求，不会继续用之前的账户。请修正参数或重新运行 `/codex-account`。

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

[omp 原生固定账户功能](https://github.com/can1357/oh-my-pi/blob/main/docs/auth-broker-gateway.md#how-sessions-choose-and-keep-an-account)在指定账户不可用时仍可能换号。插件先将会话的 OAuth 账户池限制为一个身份，再固定该账户。插件还会包装 omp 内部的 `keys.get` 和 `keys.getWithCredential`，限制辅助请求使用的会话 ID。omp 升级后这些接口可能变化。请用 `/codex-account` 换号，不要用 `/session pin` 或 `/session unpin` 更改允许的账户。

这是账户路由限制，**不属于安全隔离机制**。插件不删除凭据，不关闭 omp 的额度检查，也不控制未加载插件的进程。插件不存储令牌，不发送遥测数据。选择器和确认提示会显示账户信息，分享截图或日志前请脱敏。

## 开发与卸载

```sh
npm test
omp --no-extensions -e ./src/index.js
```

测试需要 Node.js 20 或更高版本。手动验证：取消首次选择，用 `/codex-account` 选择账户，再执行 `/new`，确认新会话不预选账户。

执行 `omp plugin uninstall omp-manual-account` 后重启 omp 即可卸载。

[MIT 许可证](LICENSE) · [反馈问题](https://github.com/Nigh/omp-manual-account/issues)

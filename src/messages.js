const english = {
  flag: 'OAuth email or full identity key for this session',
  command: 'Choose one OAuth account for this session',
  title: 'Choose an OAuth account',
  left: 'Left:',
  countdown: (d, h, m) => `Resets in ${d ? `${d}d ` : ''}${d || h ? `${h}h ` : ''}${m}m`,
  noReset: 'Resets —',
  unavailable: 'Quota unavailable',
  skip: 'Not now',
  cancel: 'Keep current account',
  personal: 'Personal',
  status: 'Not selected · /oauth-account',
  required: 'No OAuth account selected. Run /oauth-account or pass --oauth-account.',
  empty: 'No identifiable OAuth login. Select a model and use /login first.',
  missing: 'Account unavailable. Run /oauth-account to choose again.',
  ambiguous: 'Multiple matches. Choose with /oauth-account or pass the full identity key.',
  denied: 'This task does not allow the selected OAuth account.',
  busy: 'Switch accounts only when the main session is idle.',
  selected: label => `Using only ${label}. Switch with /oauth-account.`,
};

const simplified = {
  flag: '指定本次会话的 OAuth 邮箱或完整身份键',
  command: '选择本次会话唯一可用的 OAuth 账户',
  title: '请选择 OAuth 账户',
  left: '剩余',
  countdown: (d, h, m) => `${d ? `${d}天` : ''}${d || h ? `${h}小时` : ''}${m}分钟后重置`,
  noReset: '重置 —',
  unavailable: '暂无额度数据',
  skip: '暂不选择',
  cancel: '保留当前账户',
  personal: '个人',
  status: '未选择 · /oauth-account',
  required: '未指定 OAuth 账户。请运行 /oauth-account，或启动时传入 --oauth-account。',
  empty: '没有可识别的 OAuth 账户。请先选择模型并用 /login 登录。',
  missing: '指定账户不可用。请运行 /oauth-account 重新选择。',
  ambiguous: '匹配多个账户。请运行 /oauth-account 选择，或传入完整身份键。',
  denied: '当前任务不允许使用指定的 OAuth 账户。',
  busy: '请在主会话空闲时更换账户。',
  selected: label => `本次会话仅使用 ${label}。输入 /oauth-account 可更换。`,
};

const traditional = {
  flag: '指定本次工作階段的 OAuth 電子郵件地址或完整身分識別碼',
  command: '選擇本次工作階段唯一可用的 OAuth 帳戶',
  title: '請選擇 OAuth 帳戶',
  left: '剩餘',
  countdown: (d, h, m) => `${d ? `${d}天` : ''}${d || h ? `${h}小時` : ''}${m}分鐘後重設`,
  noReset: '重設 —',
  unavailable: '暫無額度資料',
  skip: '暫不選擇',
  cancel: '保留目前帳戶',
  personal: '個人',
  status: '尚未選擇 · /oauth-account',
  required: '尚未指定 OAuth 帳戶。請執行 /oauth-account 或啟動時傳入 --oauth-account。',
  empty: '沒有可識別的 OAuth 帳戶。請先選擇模型並用 /login 登入。',
  missing: '指定帳戶無法使用。請執行 /oauth-account 重新選擇。',
  ambiguous: '符合多個帳戶。請執行 /oauth-account 選擇，或傳入完整身分識別碼。',
  denied: '目前的工作不允許使用指定的 OAuth 帳戶。',
  busy: '請在主工作階段閒置時切換帳戶。',
  selected: label => `本次工作階段僅使用 ${label}。輸入 /oauth-account 可切換。`,
};

export function messages(env = process.env) {
  const locale = env.OMP_MANUAL_ACCOUNT_LANG || env.LC_ALL || env.LC_MESSAGES || env.LANG
    || Intl.DateTimeFormat().resolvedOptions().locale;
  const tag = locale.split(/[.@]/)[0].replaceAll('_', '-').toLowerCase();
  if (tag !== 'zh' && !tag.startsWith('zh-')) return english;
  if (tag.includes('-hans')) return simplified;
  return /-(hant|tw|hk|mo)(-|$)/.test(tag) ? traditional : simplified;
}

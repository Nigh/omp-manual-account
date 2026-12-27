const english = {
  flag: 'Codex email or full identity key for this session',
  command: 'Choose the only Codex account this session may use',
  title: 'Choose a Codex account for this session',
  skip: 'Not now',
  cancel: 'Keep current account',
  personal: 'Personal',
  status: 'Codex not selected · /codex-account',
  required: 'No Codex account selected. Run /codex-account or start omp with --codex-account EMAIL.',
  empty: 'No Codex accounts with an email found. Use /login, then /codex-account.',
  missing: 'Unknown or unavailable Codex account. Run /codex-account to choose again.',
  ambiguous: 'Multiple Codex accounts match. Pick one with /codex-account or pass the full identity key.',
  denied: 'This task does not allow the selected Codex account.',
  busy: 'Switch accounts only when the main session is idle.',
  selected: label => `Using only ${label}. Switch with /codex-account.`,
};

const simplified = {
  flag: '指定本次会话的 Codex 邮箱或完整身份键',
  command: '选择本次会话唯一可用的 Codex 账户',
  title: '请选择本次会话的 Codex 账户',
  skip: '暂不选择',
  cancel: '保留当前账户',
  personal: '个人',
  status: 'Codex 未选择 · /codex-account',
  required: '未指定 Codex 账户。请运行 /codex-account，或启动时传入 --codex-account 邮箱。',
  empty: '未找到带邮箱的 Codex 账户。请先用 /login 登录，再运行 /codex-account。',
  missing: '指定的 Codex 账户不存在或不可用。请运行 /codex-account 重新选择。',
  ambiguous: '多个 Codex 账户使用此邮箱。请运行 /codex-account 选择，或传入完整身份键。',
  denied: '当前任务不允许使用指定的 Codex 账户。',
  busy: '请在主会话空闲时更换账户。',
  selected: label => `本次会话仅使用 ${label}。输入 /codex-account 可更换。`,
};

const traditional = {
  flag: '指定本次工作階段的 Codex 電子郵件地址或完整身分識別碼',
  command: '選擇本次工作階段唯一可用的 Codex 帳戶',
  title: '請選擇本次工作階段的 Codex 帳戶',
  skip: '暫不選擇',
  cancel: '保留目前帳戶',
  personal: '個人',
  status: '尚未選擇 Codex 帳戶 · /codex-account',
  required: '尚未指定 Codex 帳戶。請執行 /codex-account，或啟動時傳入 --codex-account 電子郵件地址。',
  empty: '找不到含電子郵件地址的 Codex 帳戶。請先用 /login 登入，再執行 /codex-account。',
  missing: '指定的 Codex 帳戶不存在或無法使用。請執行 /codex-account 重新選擇。',
  ambiguous: '多個 Codex 帳戶共用此地址。請執行 /codex-account 選擇，或傳入完整身分識別碼。',
  denied: '目前的工作不允許使用指定的 Codex 帳戶。',
  busy: '請在主工作階段閒置時切換帳戶。',
  selected: label => `本次工作階段僅使用 ${label}。輸入 /codex-account 可切換。`,
};

export function messages(env = process.env) {
  const locale = env.OMP_MANUAL_ACCOUNT_LANG || env.LC_ALL || env.LC_MESSAGES || env.LANG
    || Intl.DateTimeFormat().resolvedOptions().locale;
  const tag = locale.split(/[.@]/)[0].replaceAll('_', '-').toLowerCase();
  if (tag !== 'zh' && !tag.startsWith('zh-')) return english;
  if (tag.includes('-hans')) return simplified;
  return /-(hant|tw|hk|mo)(-|$)/.test(tag) ? traditional : simplified;
}

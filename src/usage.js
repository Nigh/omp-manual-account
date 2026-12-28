function matches(account, meta) {
  if (meta.credentialId != null) return String(meta.credentialId) === String(account.credentialId);
  let matched = false;
  for (const field of ['email', 'accountId', 'projectId', 'orgId']) {
    if (!meta[field] || !account[field]) continue;
    const equal = field === 'email' ? account.email.toLowerCase() === String(meta.email).toLowerCase() : account[field] === meta[field];
    if (!equal) return false;
    if (field !== 'orgId') matched = true;
  }
  return matched;
}

function remaining(a) {
  const fraction = a.remainingFraction ?? (Number.isFinite(a.usedFraction) ? 1 - a.usedFraction : undefined);
  if (Number.isFinite(fraction)) return `${Math.max(0, +(fraction * 100).toFixed(1))}%`;
  const left = a.remaining ?? (a.limit - a.used);
  if (Number.isFinite(left)) return `${Math.max(0, left)}${a.unit === 'percent' ? '%' : ` ${a.unit || ''}`}`;
  if (a.unit === 'percent' && Number.isFinite(a.used)) return `${Math.max(0, 100 - a.used)}%`;
  return '—';
}

export async function usageDescriptions(auth, provider, accounts, t) {
  const rows = accounts.map(() => []);
  const signal = AbortSignal.timeout(4000);
  let reports;
  try {
    reports = await Promise.race([
      auth.usage.reports({ signal }),
      new Promise(resolve => signal.addEventListener('abort', () => resolve([]), { once: true })),
    ]);
  } catch {
    return accounts.map(() => t.unavailable);
  }
  const now = Date.now();
  for (const report of reports || []) {
    if (report.provider !== provider) continue;
    for (const limit of report.limits) {
      const meta = { ...limit.scope, ...report.metadata };
      const owners = accounts.filter(a => matches(a, meta));
      if (owners.length !== 1) continue;
      const reset = limit.window?.resetsAt;
      const minutes = Number.isFinite(reset) ? Math.ceil((reset - now) / 60000) : 0;
      const countdown = minutes > 0
        ? t.countdown(Math.floor(minutes / 1440), Math.floor(minutes / 60) % 24, minutes % 60)
        : t.noReset;
      rows[accounts.indexOf(owners[0])].push(`${limit.label || limit.window?.label || limit.id} ${remaining(limit.amount)} · ${countdown}`);
    }
  }
  return rows.map(row => row.length ? `${t.left} ${row.join(' | ')}` : t.unavailable);
}

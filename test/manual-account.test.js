import assert from 'node:assert/strict';
import test from 'node:test';
import manualAccount from '../src/index.js';
import { messages } from '../src/messages.js';
import { usageDescriptions } from '../src/usage.js';

test('locale precedence, script variants and English fallback', () => {
  const en = messages({ LANG: 'en_US.UTF-8' });
  const cn = messages({ LANG: 'zh_CN.UTF-8' });
  const tw = messages({ LANG: 'zh-Hant' });
  assert.equal(messages({ OMP_MANUAL_ACCOUNT_LANG: 'zh-Hans', LC_ALL: 'en' }), cn);
  assert.equal(messages({ LC_ALL: 'zh_HK.UTF-8', LC_MESSAGES: 'en' }), tw);
  assert.equal(messages({ LC_MESSAGES: 'zh-TW', LANG: 'zh' }), tw);
  assert.equal(messages({ LANG: 'de_DE' }), en);
  assert.match(cn.required, /账户/);
  assert.match(tw.required, /帳戶/);
  assert.match(en.required, /No OAuth account/);
  for (const locale of [cn, tw]) assert.deepEqual(Object.keys(locale).sort(), Object.keys(en).sort());
});

// Exercise the extension through its host callbacks without touching real logins.
function session(requested, accounts, select, provider = 'openai-codex') {
  const events = {};
  const pools = new Map();
  const auth = {
    oauth: { accounts: service => service === provider ? accounts : [] },
    usage: { reports: async () => [] },
    sessions: {
      restrict: (_, id, allowed) => pools.set(id, allowed),
      unrestrict: (_, id) => pools.delete(id),
      permits: (_, id, credentialId) => !pools.has(id) || pools.get(id).includes(accounts.find(a => a.credentialId === credentialId).key),
      pin: (provider, id, credentialId) => auth.sessions.permits(provider, id, credentialId),
    },
    keys: {
      get: (service, id) => service === provider ? pools.get(id) : service,
      getWithCredential: (_, id) => pools.get(id),
    },
  };
  let command;
  manualAccount({
    on: (event, handler) => { events[event] = handler; },
    registerFlag() {}, getFlag: name => name === 'oauth-account' ? requested : undefined,
    registerCommand: (name, options) => { if (name === 'oauth-account') command = options.handler; },
  });
  const ctx = {
    agent: { kind: 'main' }, model: { provider }, modelRegistry: { authStorage: auth },
    sessionManager: { getSessionId: () => 'main' }, isIdle: () => true, hasUI: !!select,
    ui: { select, notify() {}, setStatus() {} },
  };
  return {
    start: (type = 'session_start') => events[type]({ type }, ctx),
    choose: args => command(args, ctx),
    allowed: id => auth.keys.get(provider, id),
    auth,
  };
}

const personal = { credentialId: 1, email: 'me@example.com', key: 'email:me@example.com' };
const team = { ...personal, credentialId: 2, orgId: 'work', key: 'email:me@example.com|org:work' };

test('no implicit choice on cancel, missing flag, empty pool or ambiguous email', async () => {
  for (const s of [session(undefined, [personal], () => undefined), session(undefined, [personal]),
    session(personal.email, []), session(personal.email, [personal, team])]) {
    await s.start();
    await assert.rejects(s.allowed(), /oauth-account/);
    assert.equal(await s.auth.keys.get('other'), 'other');
  }
});

test('one workspace only, including auxiliary requests; invalid switch and new session fail closed', async () => {
  const s = session(team.key, [personal, team]);
  await s.start();
  assert.deepEqual(await s.allowed(), [team.key]);
  assert.deepEqual(await s.auth.keys.getWithCredential('openai-codex', 'title'), [team.key]);
  await s.choose(personal.key);
  assert.deepEqual(await s.allowed('title'), [personal.key]);
  await s.choose('unknown@example.com');
  await assert.rejects(s.allowed('title'), /oauth-account/);
  await s.choose(team.key);
  await s.start('session_switch');
  await assert.rejects(s.allowed(), /oauth-account/);
});

test('manual selection, cancellation during a switch, and a conflicting child pool', async () => {
  let calls = 0;
  const s = session(undefined, [personal, team], (_, items) => calls++ === 0 ? items[2].label : undefined);
  await s.start();
  await s.choose('');
  assert.deepEqual(await s.allowed(), [team.key]);
  s.auth.sessions.restrict('openai-codex', 'child', [personal.key]);
  await assert.rejects(s.allowed('child'), /OAuth/);
  s.auth.sessions.restrict('openai-codex', 'restricted', [team.key]);
  assert.deepEqual(await s.allowed('restricted'), [team.key]);
  await s.choose(personal.key);
  await assert.rejects(s.allowed('restricted'), /OAuth/);
  await s.choose(team.key);
  assert.deepEqual(await s.allowed('restricted'), [team.key]);
});

test('organization, account and project identities', async () => {
  for (const [provider, account] of [
    ['anthropic', team],
    ['github-copilot', { accountId: '123', key: 'account:123' }],
    ['google-gemini-cli', { projectId: 'project', key: 'project:project' }],
  ]) {
    const s = session(account.key, [{ ...account, credentialId: 1 }], undefined, provider);
    await s.start();
    assert.deepEqual(await s.allowed(), [account.key]);
  }
});

test('quota belongs to one login; ambiguous reports and outages do not leak estimates', async () => {
  const t = messages({ LANG: 'en' });
  const limits = [{ label: '5h', amount: { usedFraction: 0.75 }, window: { resetsAt: Date.now() + 3600000 } },
    { label: '7d', amount: { remainingFraction: 0 } }];
  const reports = [{ provider: 'anthropic', metadata: { credentialId: 2 }, limits },
    { provider: 'anthropic', metadata: { email: personal.email }, limits }];
  const usage = { reports: async () => reports };
  const show = () => usageDescriptions({ usage }, 'anthropic', [personal, team], t);
  const [first, second] = await show();
  assert.equal(first, t.unavailable);
  assert.equal(second, 'Left: 5h 25% · Resets in 1h 0m | 7d 0% · Resets —');
  usage.reports = async () => { throw new Error('offline'); };
  assert.deepEqual(await show(), [t.unavailable, t.unavailable]);
});

test('reset countdown rounds up partial minutes and carries across hours and days', async ctx => {
  const now = 1700000000000;
  ctx.mock.method(Date, 'now', () => now);
  const limit = { label: '7d', amount: { remainingFraction: 0.5 }, window: {} };
  const usage = { reports: async () => [{ provider: 'anthropic', metadata: { credentialId: 1 }, limits: [limit] }] };
  for (const [lang, ms, expected] of [
    ['zh-CN', (1440 + 123) * 60000, '1天2小时3分钟后重置'],
    ['zh-TW', 86400000 - 1, '1天0小時0分鐘後重設'],
    ['en', 3600000 - 1, 'Resets in 1h 0m'],
    ['en', 1, 'Resets in 1m'],
    ['en', 0, 'Resets —'],
    ['en', -1, 'Resets —'],
  ]) {
    limit.window.resetsAt = now + ms;
    const [row] = await usageDescriptions({ usage }, 'anthropic', [personal], messages({ LANG: lang }));
    assert.equal(row.split(' · ')[1], expected);
  }
});

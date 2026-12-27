import assert from 'node:assert/strict';
import test from 'node:test';
import manualAccount from '../src/index.js';
import { messages } from '../src/messages.js';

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
  assert.match(en.required, /No Codex account/);
  for (const locale of [cn, tw]) assert.deepEqual(Object.keys(locale).sort(), Object.keys(en).sort());
});

// Exercise the extension through its host callbacks without touching real logins.
function session(requested, accounts, select) {
  const events = {};
  const pools = new Map();
  const auth = {
    oauth: { accounts: () => accounts },
    sessions: {
      restrict: (_, id, allowed) => pools.set(id, allowed),
      unrestrict: (_, id) => pools.delete(id),
      permits: (_, id, credentialId) => !pools.has(id) || pools.get(id).includes(accounts.find(a => a.credentialId === credentialId).key),
      pin: (provider, id, credentialId) => auth.sessions.permits(provider, id, credentialId),
    },
    keys: {
      get: (provider, id) => provider === 'openai-codex' ? pools.get(id) : provider,
      getWithCredential: (_, id) => pools.get(id),
    },
  };
  let command;
  manualAccount({
    on: (event, handler) => { events[event] = handler; },
    registerFlag() {}, getFlag: () => requested,
    registerCommand: (_, options) => { command = options.handler; },
  });
  const ctx = {
    agent: { kind: 'main' }, model: { provider: 'openai-codex' }, modelRegistry: { authStorage: auth },
    sessionManager: { getSessionId: () => 'main' }, isIdle: () => true, hasUI: !!select,
    ui: { select, notify() {}, setStatus() {} },
  };
  return {
    start: (type = 'session_start') => events[type]({ type }, ctx),
    choose: args => command(args, ctx),
    allowed: id => auth.keys.get('openai-codex', id),
    auth,
  };
}

const personal = { credentialId: 1, email: 'me@example.com', key: 'email:me@example.com' };
const team = { ...personal, credentialId: 2, orgId: 'work', key: 'email:me@example.com|org:work' };

test('no implicit choice on cancel, missing flag, empty pool or ambiguous email', async () => {
  for (const s of [session(undefined, [personal], () => undefined), session(undefined, [personal]),
    session(personal.email, []), session(personal.email, [personal, team])]) {
    await s.start();
    await assert.rejects(s.allowed(), /codex-account/);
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
  await assert.rejects(s.allowed('title'), /codex-account/);
  await s.choose(team.key);
  await s.start('session_switch');
  await assert.rejects(s.allowed(), /codex-account/);
});

test('manual selection, cancellation during a switch, and a conflicting child pool', async () => {
  let calls = 0;
  const s = session(undefined, [personal, team], (_, items) => calls++ === 0 ? items[2] : undefined);
  await s.start();
  await s.choose('');
  assert.deepEqual(await s.allowed(), [team.key]);
  s.auth.sessions.restrict('openai-codex', 'child', [personal.key]);
  await assert.rejects(s.allowed('child'), /Codex/);
  s.auth.sessions.restrict('openai-codex', 'restricted', [team.key]);
  assert.deepEqual(await s.allowed('restricted'), [team.key]);
  await s.choose(personal.key);
  await assert.rejects(s.allowed('restricted'), /Codex/);
  await s.choose(team.key);
  assert.deepEqual(await s.allowed('restricted'), [team.key]);
});

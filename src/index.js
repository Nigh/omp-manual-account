import { messages } from './messages.js';
import { usageDescriptions } from './usage.js';

const codex = 'openai-codex';
const command = 'oauth-account';

function identity(provider, a) {
  const scoped = provider === codex || provider === 'anthropic';
  const email = a.email?.trim().toLowerCase();
  const account = a.accountId?.trim();
  const project = a.projectId?.trim();
  const org = a.orgId?.trim();
  if (!scoped && account) return `account:${account}`;
  const base = email ? `email:${email}` : account ? `account:${account}` : project ? `project:${project}` : '';
  return scoped && org ? (base ? `${base}|org:${org}` : `org:${org}`) : base;
}

export default function manualAccount(pi) {
  const t = messages();
  const states = new Map();
  let primary, restore;
  pi.registerFlag(command, { type: 'string', description: t.flag });
  pi.registerFlag('codex-account', { type: 'string', description: t.flag.replaceAll('OAuth', 'Codex') });

  function state(auth, provider) {
    if (!states.has(provider)) {
      const lease = auth.sessions.restrict(provider, primary, []);
      states.set(provider, { leases: new Map([[primary, lease]]), pools: new Map() });
    }
    return states.get(provider);
  }

  // Titles, /clear and workers can resolve credentials under other session IDs.
  function guard(auth) {
    const { keys, sessions, oauth } = auth;
    const originals = { get: keys.get, getWithCredential: keys.getWithCredential };
    for (const [name, resolve] of Object.entries(originals)) {
      keys[name] = async function (provider, id, options) {
        if (states.has(provider) || provider === codex || oauth.accounts(provider).length) {
          const { selected, leases, pools } = state(auth, provider);
          if (!selected) throw new Error(`${provider}: ${t.required}`);
          id ||= primary;
          if (!sessions.permits(provider, id, selected.credentialId)) throw new Error(`${provider}: ${t.denied}`);
          if (!leases.has(id)) {
            const accounts = oauth.accounts(provider, id);
            const allowed = accounts.filter(a => sessions.permits(provider, id, a.credentialId));
            if (allowed.length !== accounts.length) pools.set(id, new Set(allowed.map(a => a.credentialId)));
            leases.set(id, sessions.restrict(provider, id, [identity(provider, selected)]));
          }
        }
        return resolve.call(this, provider, id, options);
      };
    }
    return () => {
      Object.assign(keys, originals);
      for (const [provider, { leases }] of states) {
        for (const [id, lease] of leases) sessions.unrestrict(provider, id, lease);
      }
      states.clear();
    };
  }

  async function choose(ctx, provider, requested) {
    const auth = ctx.modelRegistry.authStorage;
    const id = primary;
    const accounts = auth.oauth.accounts(provider, id).filter(a => identity(provider, a));
    if (provider !== codex && !accounts.length && !states.has(provider) && !auth.oauth.accounts(provider).length) {
      return ctx.ui.notify(`${provider}: ${t.empty}`, 'warning');
    }
    const current = state(auth, provider);
    const label = a => `${a.email || a.accountId || a.projectId || a.orgId} · ${a.orgName || a.orgId || t.personal} (#${a.credentialId})`;
    let choice, error;
    if (!accounts.length) error = t.empty;
    else if (requested !== undefined) {
      const value = requested.trim();
      const matches = accounts.filter(a => identity(provider, a) === value || a.email?.trim().toLowerCase() === value.toLowerCase());
      if (matches.length === 1) choice = matches[0];
      else error = matches.length ? t.ambiguous : t.missing;
    } else if (ctx.hasUI) {
      const descriptions = await usageDescriptions(auth, provider, accounts, t);
      if (states.get(provider) !== current) return;
      const options = accounts.map((a, i) => ({ label: label(a), description: descriptions[i] }));
      const result = await ctx.ui.select(`${t.title} · ${provider}`, [current.selected ? t.cancel : t.skip, ...options]);
      choice = accounts[options.findIndex(item => item.label === result)];
      if (!choice && current.selected) return;
    }
    if (states.get(provider) !== current) return;
    const { sessions } = auth;
    const { leases, pools } = current;
    current.selected = undefined;
    const allowed = choice ? [identity(provider, choice)] : [];
    leases.set(id, sessions.restrict(provider, id, allowed));
    if (choice && !sessions.pin(provider, id, choice.credentialId)) {
      leases.set(id, sessions.restrict(provider, id, []));
      error = t.missing;
      choice = undefined;
    }
    for (const sid of leases.keys()) {
      if (sid === id) continue;
      const pool = pools.get(sid);
      const permitted = choice && (!pool || pool.has(choice.credentialId));
      leases.set(sid, sessions.restrict(provider, sid, permitted ? allowed : []));
    }
    current.selected = choice;
    const status = choice ? `#${choice.credentialId} · ${choice.orgName || choice.email || choice.accountId || choice.projectId || choice.orgId}` : t.status;
    ctx.ui.setStatus(`${command}:${provider}`, `${provider} ${status}`);
    ctx.ui.notify(`${provider}: ${choice ? t.selected(label(choice)) : error || t.required}`, choice ? 'info' : 'warning');
  }

  async function start(event, ctx) {
    if (ctx.agent.kind !== 'main') return;
    for (const provider of states.keys()) ctx.ui.setStatus(`${command}:${provider}`, undefined);
    restore?.();
    const auth = ctx.modelRegistry.authStorage;
    primary = ctx.sessionManager.getSessionId();
    restore = guard(auth);
    const provider = ctx.model?.provider;
    const initial = event.type === 'session_start';
    const requested = initial ? pi.getFlag(command) : undefined;
    const legacy = initial ? pi.getFlag('codex-account') : undefined;
    if (legacy !== undefined && (provider !== codex || requested === undefined)) await choose(ctx, codex, legacy);
    if (!provider || (provider === codex && legacy !== undefined && requested === undefined)) return;
    if (provider === codex || requested !== undefined || auth.oauth.accounts(provider).length) await choose(ctx, provider, requested);
  }

  pi.on('session_start', start);
  pi.on('session_switch', start);
  pi.on('session_branch', start);
  pi.on('session_shutdown', () => restore?.());
  for (const name of [command, 'codex-account']) {
    pi.registerCommand(name, {
      description: name === command ? t.command : t.command.replaceAll('OAuth', 'Codex'),
      handler: (args, ctx) => {
        if (ctx.agent.kind !== 'main' || !ctx.isIdle()) return ctx.ui.notify(t.busy, 'warning');
        const provider = name === command ? ctx.model?.provider : codex;
        if (!provider) return ctx.ui.notify(t.empty, 'warning');
        return choose(ctx, provider, args.trim() || undefined);
      },
    });
  }
}

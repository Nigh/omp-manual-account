import { messages } from './messages.js';

const provider = 'openai-codex';
const command = 'codex-account';

function identity(account) {
  const email = account.email.trim().toLowerCase();
  const org = account.orgId?.trim();
  return `email:${email}${org ? `|org:${org}` : ''}`;
}

export default function manualAccount(pi) {
  const t = messages();
  pi.registerFlag(command, { type: 'string', description: t.flag });
  let primary, selected, restore;
  const leases = new Map();
  const childPools = new Map();

  // Titles, /clear and worker requests can use IDs other than the main session's.
  function guard({ keys, sessions, oauth }) {
    const originals = { get: keys.get, getWithCredential: keys.getWithCredential };
    for (const [name, resolve] of Object.entries(originals)) {
      keys[name] = async function (service, id, options) {
        if (service === provider) {
          if (!selected) throw new Error(t.required);
          id ||= primary;
          if (!sessions.permits(provider, id, selected.credentialId)) throw new Error(t.denied);
          if (!leases.has(id)) {
            // Remember a task's narrower pool before replacing its lease.
            const accounts = oauth.accounts(provider, id);
            const permitted = accounts.filter(a => sessions.permits(provider, id, a.credentialId));
            if (permitted.length !== accounts.length) {
              childPools.set(id, new Set(permitted.map(a => a.credentialId)));
            }
            leases.set(id, sessions.restrict(provider, id, [identity(selected)]));
          }
        }
        return resolve.call(this, service, id, options);
      };
    }
    return () => {
      Object.assign(keys, originals);
      for (const [id, lease] of leases) sessions.unrestrict(provider, id, lease);
      leases.clear();
      childPools.clear();
    };
  }

  async function choose(ctx, requested) {
    const { oauth, sessions } = ctx.modelRegistry.authStorage;
    const id = ctx.sessionManager.getSessionId();
    const accounts = oauth.accounts(provider, id).filter(a => a.email?.trim());
    const label = a => `${a.email} · ${a.orgName || a.orgId || t.personal} (#${a.credentialId})`;
    let choice, error;
    if (!accounts.length) {
      error = t.empty;
    } else if (requested !== undefined) {
      const value = requested.trim();
      const matches = accounts.filter(a => identity(a) === value || a.email.trim().toLowerCase() === value.toLowerCase());
      if (matches.length === 1) choice = matches[0];
      else error = matches.length ? t.ambiguous : t.missing;
    } else if (ctx.hasUI) {
      const labels = accounts.map(label);
      const result = await ctx.ui.select(t.title, [selected ? t.cancel : t.skip, ...labels]);
      choice = accounts[labels.indexOf(result)];
      if (!choice && selected) return;
    }
    if (id !== primary) return;

    // A bad explicit selector must not leave the previous account usable.
    selected = undefined;
    ctx.ui.setStatus(command, t.status);
    const allowed = choice ? [identity(choice)] : [];
    leases.set(id, sessions.restrict(provider, id, allowed));
    if (choice && !sessions.pin(provider, id, choice.credentialId)) {
      leases.set(id, sessions.restrict(provider, id, []));
      error = t.missing;
      choice = undefined;
    }
    for (const sid of leases.keys()) {
      if (sid === id) continue;
      const pool = childPools.get(sid);
      const permitted = choice && (!pool || pool.has(choice.credentialId));
      leases.set(sid, sessions.restrict(provider, sid, permitted ? allowed : []));
    }
    if (!choice) return ctx.ui.notify(error || t.required, 'warning');
    selected = choice;
    ctx.ui.setStatus(command, `Codex #${choice.credentialId} · ${choice.orgName || choice.email}`);
    ctx.ui.notify(t.selected(label(choice)), 'info');
  }

  function start(event, ctx) {
    if (ctx.agent.kind !== 'main') return;
    restore?.();
    const auth = ctx.modelRegistry.authStorage;
    selected = undefined;
    primary = ctx.sessionManager.getSessionId();
    restore = guard(auth);
    leases.set(primary, auth.sessions.restrict(provider, primary, []));
    ctx.ui.setStatus(command, undefined);
    const requested = event.type === 'session_start' ? pi.getFlag(command) : undefined;
    if (ctx.model?.provider === provider || requested !== undefined) return choose(ctx, requested);
  }

  pi.on('session_start', start);
  pi.on('session_switch', start);
  pi.on('session_branch', start);
  pi.on('session_shutdown', () => restore?.());
  pi.registerCommand(command, {
    description: t.command,
    handler: (args, ctx) => {
      if (ctx.agent.kind !== 'main' || !ctx.isIdle()) return ctx.ui.notify(t.busy, 'warning');
      return choose(ctx, args.trim() || undefined);
    },
  });
}

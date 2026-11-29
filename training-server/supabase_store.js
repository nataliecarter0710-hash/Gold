const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");
const url = process.env.SUPABASE_URL || "";
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || "";
const sb = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
const DEMO_BALANCE = 1500;
const TIER_RANK = { SUPER_ADMIN: 5, ADMIN: 4, SUPERMASTER: 3, MASTER: 2, USER: 1, DEMO: 0 };

function hashPass(pw) {
  return "sha256:" + crypto.createHash("sha256").update(String(pw || "")).digest("hex");
}

function isDemoAccount(actor) {
  if (!actor) return true;
  const id = String(actor.id || actor.account_key || "").toLowerCase();
  const role = String(actor.role || "").toUpperCase();
  return id === "demo_user" || role === "DEMO";
}

function canCreateTier(actorRole, targetRole) {
  const a = TIER_RANK[String(actorRole || "").toUpperCase()] || 0;
  const t = TIER_RANK[String(targetRole || "").toUpperCase()] || 0;
  return a >= 2 && t >= 1 && a > t;
}

function readBalance(row) {
  if (!row) return NaN;
  const raw = row.points_balance !== undefined ? row.points_balance : row.virtual_points_balance;
  return Number(raw);
}

async function resolveHierarchyAccount(actor) {
  if (!sb || isDemoAccount(actor)) return null;
  const lookupKey = actor.dbId || actor.id || actor.account_key || actor.username;
  if (!lookupKey) return null;
  const { data, error } = await sb.from("training_accounts").select("*").limit(200);
  if (error) { console.error("[sbStore:resolveAcc]", error.message); return null; }
  if (!Array.isArray(data) || !data.length) return null;
  return data.find(r => r.id === lookupKey || r.account_key === lookupKey || r.username === lookupKey) || null;
}

async function recordLedger(entry) {
  if (!sb || !entry || !entry.account_id) return;
  try {
    const { error } = await sb.from("training_ledger").insert({
      account_id: entry.account_id,
      counterparty_id: entry.counterparty_id || null,
      entry_type: entry.entry_type,
      amount: Number(entry.amount) || 0,
      balance_before: Number(entry.balance_before) || 0,
      balance_after: Number(entry.balance_after) || 0,
      reference_id: entry.reference_id || null,
      note: entry.note || null
    });
    if (error) console.error("[sbStore:ledger]", error.message);
  } catch (err) { console.error("[sbStore:ledger]", err.message); }
}

async function hydrateAccounts(state) {
  if (!sb || !state || !state.accounts) return;
  try {
    state.accounts.demo_user = Object.assign({
      id: "demo_user", name: "Demo Guest", username: "trainer1", role: "DEMO", balance: DEMO_BALANCE, status: "ACTIVE", delegatedPowers: {}
    }, state.accounts.demo_user || {}, { balance: DEMO_BALANCE, role: "DEMO" });
    const { data, error } = await sb.from("training_accounts").select("*").limit(200);
    if (error) { console.error("[sbStore:hydrateAccounts]", error.message); return; }
    if (Array.isArray(data)) {
      for (const r of data) {
        const key = r.account_key || r.username || r.id;
        if (!key || key === "demo_user") continue;
        const bal = readBalance(r);
        state.accounts[key] = Object.assign({
          id: key, dbId: r.id, parentId: r.parent_id || null, name: r.username || key, username: r.username || key,
          role: r.role || "USER", status: r.status || "ACTIVE", delegatedPowers: r.delegated_powers || {},
          balance: Number.isFinite(bal) ? bal : 0
        }, state.accounts[key] || {}, {
          id: key, dbId: r.id, parentId: r.parent_id || null, role: r.role || "USER",
          status: r.status || "ACTIVE", delegatedPowers: r.delegated_powers || {},
          balance: Number.isFinite(bal) ? bal : 0
        });
      }
    }
  } catch (err) { console.error("[sbStore:hydrateAccounts]", err.message); }
}

async function syncStateFromSupabase(state) {
  if (!sb || !state) return;
  await hydrateAccounts(state);
  try {
    const curId = state.currentUserId || "demo_user";
    const curAcc = state.accounts && state.accounts[curId];
    if (isDemoAccount(curAcc || { id: curId })) {
      if (curAcc) curAcc.balance = DEMO_BALANCE;
      state.balance = DEMO_BALANCE;
      return;
    }
    const acc = await resolveHierarchyAccount(curAcc || { id: curId });
    const bal = readBalance(acc);
    if (acc && Number.isFinite(bal)) {
      if (curAcc) curAcc.balance = bal;
      state.balance = bal;
    }
  } catch (err) { console.error("[sbStore:syncState]", err.message); }
}

async function persistBet(bet, newBalance, actor) {
  if (!sb || isDemoAccount(actor || { id: bet && bet.userId })) return;
  try {
    const acc = await resolveHierarchyAccount(actor || { id: bet && bet.userId });
    if (!acc) return;
    const before = readBalance(acc);
    const stake = Number((bet && (bet.stake ?? bet.amount)) || 0);
    const status = (bet && bet.status) || "PLACED";
    const { error: iErr } = await sb.from("training_bets").insert({
      account_id: acc.id,
      game_id: (bet && bet.gameId) || "teen_patti_2020",
      game_name: (bet && (bet.gameName || bet.gameId)) || "Game",
      selection: (bet && bet.selection) || "-",
      stake,
      status
    });
    if (iErr) console.error("[sbStore:persistBet:insert]", iErr.message);
    if (Number.isFinite(Number(newBalance))) {
      const after = Number(newBalance);
      const { error: uErr } = await sb.from("training_accounts").update({ points_balance: after }).eq("id", acc.id);
      if (uErr) console.error("[sbStore:persistBet:acc]", uErr.message);
      await recordLedger({
        account_id: acc.id,
        entry_type: status === "UNDONE" ? "BET_UNDO" : "BET_PLACED",
        amount: after - before,
        balance_before: before,
        balance_after: after,
        note: (bet && bet.gameName ? bet.gameName + " - " : "") + (bet && bet.selection ? bet.selection : "")
      });
    }
  } catch (err) { console.error("[sbStore:persistBet]", err.message); }
}

async function persistSettle(settlements, newBalance, actor) {
  if (!sb || isDemoAccount(actor)) return;
  try {
    const acc = await resolveHierarchyAccount(actor);
    const before = readBalance(acc);
    if (Array.isArray(settlements)) {
      for (const s of settlements) {
        if (s && s.id && (s.status === "WON" || s.status === "LOST")) {
          const { error: sErr } = await sb.from("training_bets").update({ status: s.status }).eq("id", s.id);
          if (sErr) console.error("[sbStore:persistSettle:bet]", sErr.message);
        }
      }
    }
    if (acc && Number.isFinite(Number(newBalance))) {
      const after = Number(newBalance);
      const { error: aErr } = await sb.from("training_accounts").update({ points_balance: after }).eq("id", acc.id);
      if (aErr) console.error("[sbStore:persistSettle:acc]", aErr.message);
      if (after !== before) {
        await recordLedger({
          account_id: acc.id,
          entry_type: "BET_SETTLED",
          amount: after - before,
          balance_before: before,
          balance_after: after,
          note: "Round settlement"
        });
      }
    }
  } catch (err) { console.error("[sbStore:persistSettle]", err.message); }
}

module.exports = {
  sb, enabled: Boolean(sb), DEMO_BALANCE, TIER_RANK, hashPass, isDemoAccount,
  canCreateTier, resolveHierarchyAccount, recordLedger, hydrateAccounts,
  syncStateFromSupabase, persistBet, persistSettle
};

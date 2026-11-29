const { createClient } = require("@supabase/supabase-js");
const url = process.env.SUPABASE_URL || "";
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || "";
const sb = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

async function resolveDemoAccount() {
  if (!sb) return null;
  const { data, error } = await sb.from("training_accounts").select("*").limit(5);
  if (error) { console.error("[sbStore:resolveAcc]", error.message); return null; }
  if (!Array.isArray(data) || !data.length) return null;
  return data.find(r => r.account_key === "demo_user" || r.username === "trainer1" || r.id === "demo_user") || data[0];
}

async function syncStateFromSupabase(state) {
  if (!sb) return;
  try {
    const acc = await resolveDemoAccount();
    if (acc && Number.isFinite(Number(acc.virtual_points_balance))) {
      const target = (state.accounts && (state.accounts.demo_user || state.accounts.u_player_1 || Object.values(state.accounts)[0])) || state;
      if (target && target.balance !== undefined) target.balance = Number(acc.virtual_points_balance);
      if (state.balance !== undefined) state.balance = Number(acc.virtual_points_balance);
    }
    const { data: bets, error: bErr } = await sb.from("training_bets").select("*").order("created_at", { ascending: false }).limit(20);
    if (bErr) console.error("[sbStore:syncState:bets]", bErr.message);
    if (Array.isArray(bets) && bets.length) {
      state.bets = bets.reverse().map(b => ({
        id: b.id, gameId: b.game_id, gameName: b.game_name || b.game_id, selection: b.selection,
        stake: Number(b.stake ?? b.stake_points ?? 0), window: "AUTO", status: b.status
      }));
    }
  } catch (err) { console.error("[sbStore:syncState]", err.message); }
}

async function persistBet(bet, newBalance) {
  if (!sb) return;
  try {
    const acc = await resolveDemoAccount();
    if (!acc) return;
    const row = {
      account_id: acc.id,
      game_id: bet.gameId || "teen_patti_2020",
      game_name: bet.gameName || bet.gameId || "Game",
      selection: bet.selection || "-",
      stake: Number(bet.stake ?? bet.amount) || 0,
      status: bet.status || "PLACED"
    };
    const { error: iErr } = await sb.from("training_bets").insert(row);
    if (iErr) console.error("[sbStore:persistBet:insert]", iErr.message);
    if (Number.isFinite(Number(newBalance))) {
      const { error: uErr } = await sb.from("training_accounts").update({ virtual_points_balance: Number(newBalance) }).eq("id", acc.id);
      if (uErr) console.error("[sbStore:persistBet:acc]", uErr.message);
    }
  } catch (err) { console.error("[sbStore:persistBet]", err.message); }
}

async function persistSettle(settlements, newBalance) {
  if (!sb) return;
  try {
    const acc = await resolveDemoAccount();
    if (Array.isArray(settlements)) {
      for (const s of settlements) {
        if (s && s.id && (s.status === "WON" || s.status === "LOST")) {
          const { error: sErr } = await sb.from("training_bets").update({ status: s.status }).eq("id", s.id);
          if (sErr) console.error("[sbStore:persistSettle:bet]", sErr.message);
        }
      }
    }
    if (acc && Number.isFinite(Number(newBalance))) {
      const { error: aErr } = await sb.from("training_accounts").update({ virtual_points_balance: Number(newBalance) }).eq("id", acc.id);
      if (aErr) console.error("[sbStore:persistSettle:acc]", aErr.message);
    }
  } catch (err) { console.error("[sbStore:persistSettle]", err.message); }
}

module.exports = { enabled: Boolean(sb), syncStateFromSupabase, persistBet, persistSettle };

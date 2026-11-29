const sbStore = require("./supabase_store");
const { sb, DEMO_BALANCE, TIER_RANK, hashPass, isDemoAccount, canCreateTier, resolveHierarchyAccount, recordLedger, hydrateAccounts } = sbStore;

const TP20_RANKS = { "2":2, "3":3, "4":4, "5":5, "6":6, "7":7, "8":8, "9":9, "10":10, "J":11, "Q":12, "K":13, "A":14 };
const TP20_SUITS = ["♠", "♥", "♦", "♣"];
function parseCardStr(c) {
  const suit = c.slice(-1);
  const rankStr = c.slice(0, -1);
  return { raw: c, suit, rankStr, val: TP20_RANKS[rankStr] || 2 };
}
function buildShuffledDeck52() {
  const deck = [];
  for (const r of Object.keys(TP20_RANKS)) {
    for (const u of TP20_SUITS) deck.push(r + u);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
function evaluateTeenPatti3(cards3) {
  const parsed = cards3.map(parseCardStr);
  const valsDesc = parsed.map(x => x.val).sort((a, b) => b - a);
  const isFlush = parsed.every(x => x.suit === parsed[0].suit);
  const isTrail = parsed[0].val === parsed[1].val && parsed[1].val === parsed[2].val;
  const isA23 = valsDesc[0] === 14 && valsDesc[1] === 3 && valsDesc[2] === 2;
  const isNormalSeq = (valsDesc[0] - valsDesc[1] === 1) && (valsDesc[1] - valsDesc[2] === 1);
  const isSeq = isA23 || isNormalSeq;
  const seqHigh = isA23 ? 3 : valsDesc[0];
  if (isTrail) return { label: "Trail", scoreKey: [6, valsDesc[0]] };
  if (isSeq && isFlush) return { label: "Pure Sequence", scoreKey: [5, seqHigh] };
  if (isSeq) return { label: "Sequence", scoreKey: [4, seqHigh] };
  if (isFlush) return { label: "Color", scoreKey: [3, ...valsDesc] };
  const counts = {};
  for (const v of valsDesc) counts[v] = (counts[v] || 0) + 1;
  const pairVal = Object.keys(counts).map(Number).find(k => counts[k] === 2);
  if (pairVal) {
    const kicker = valsDesc.find(v => v !== pairVal) || 0;
    return { label: "Pair", scoreKey: [2, pairVal, kicker] };
  }
  return { label: "High Card", scoreKey: [1, ...valsDesc] };
}
function compareTeenPattiHands(hA, hB) {
  const len = Math.max(hA.scoreKey.length, hB.scoreKey.length);
  for (let i = 0; i < len; i++) {
    const a = hA.scoreKey[i] || 0;
    const b = hB.scoreKey[i] || 0;
    if (a > b) return "PLAYER_A";
    if (b > a) return "PLAYER_B";
  }
  return "TIE";
}
function dealTeenPatti2020Round() {
  const deck = buildShuffledDeck52();
  const order = [
    { slot: "PLAYER_A", card: deck[0] },
    { slot: "PLAYER_B", card: deck[1] },
    { slot: "PLAYER_A", card: deck[2] },
    { slot: "PLAYER_B", card: deck[3] },
    { slot: "PLAYER_A", card: deck[4] },
    { slot: "PLAYER_B", card: deck[5] }
  ];
  const playerA = [deck[0], deck[2], deck[4]];
  const playerB = [deck[1], deck[3], deck[5]];
  const handA = evaluateTeenPatti3(playerA);
  const handB = evaluateTeenPatti3(playerB);
  const winner = compareTeenPattiHands(handA, handB);
  return { playerA, playerB, order, handA, handB, winner };
}

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const DEFAULT_LIMITS = {
  minBet: 1000,
  maxBet: 100000,
  windows: [
    { id: "MORNING", label: "Morning (06:00 - 11:59)", startHour: 6, endHour: 12, minBet: 500, maxBet: 100000 },
    { id: "AFTERNOON", label: "Afternoon (12:00 - 17:59)", startHour: 12, endHour: 18, minBet: 1000, maxBet: 250000 },
    { id: "PRIME", label: "Prime Evening (18:00 - 23:59)", startHour: 18, endHour: 24, minBet: 1000, maxBet: 1000000 },
    { id: "LATE_NIGHT", label: "Late Night (00:00 - 05:59)", startHour: 0, endHour: 6, minBet: 100, maxBet: 5000000 }
  ]
};

const GAMES = [
  { id: "teen_patti_20_20", name: "Teen Patti 20-20", category: "Card", enabled: true, maintenance: false },
  { id: "andar_bahar", name: "Andar Bahar", category: "Card", enabled: true, maintenance: false },
  { id: "roulette", name: "Roulette", category: "Table", enabled: true, maintenance: false },
  { id: "dragon_tiger", name: "Dragon Tiger", category: "Card", enabled: true, maintenance: false },
  { id: "baccarat", name: "Baccarat", category: "Card", enabled: true, maintenance: false },
  { id: "king_20", name: "King 20", category: "Card", enabled: true, maintenance: false },
  { id: "poker_t20", name: "Poker T20", category: "Card", enabled: true, maintenance: false },
  { id: "lucky_7", name: "Lucky 7", category: "Card", enabled: true, maintenance: false },
  { id: "seven_up_down", name: "Seven Up Seven Down", category: "Dice", enabled: true, maintenance: false },
  { id: "sic_bo", name: "Sic Bo", category: "Dice", enabled: true, maintenance: false },
  { id: "casino_war", name: "Casino War", category: "Card", enabled: true, maintenance: false },
  { id: "amar_akbar_anthony", name: "Amar Akbar Anthony", category: "Card", enabled: true, maintenance: false },
  { id: "muflis_teen_patti", name: "Muflis Teen Patti", category: "Card", enabled: true, maintenance: false },
  { id: "32_cards", name: "32 Cards", category: "Card", enabled: true, maintenance: false },
  { id: "blackjack", name: "Blackjack", category: "Card", enabled: true, maintenance: false },
  { id: "three_card_poker", name: "3 Card Poker", category: "Card", enabled: true, maintenance: false },
  { id: "mini_flush", name: "Mini Flush", category: "Card", enabled: true, maintenance: false },
  { id: "hi_lo", name: "Hi-Lo", category: "Card", enabled: true, maintenance: false },
  { id: "jhandi_munda", name: "Jhandi Munda", category: "Dice", enabled: true, maintenance: false },
  { id: "craps", name: "Craps", category: "Dice", enabled: true, maintenance: false },
  { id: "lightning_roulette", name: "Lightning Roulette", category: "Wheel", enabled: true, maintenance: false },
  { id: "crazy_time", name: "Crazy Time", category: "Wheel", enabled: true, maintenance: false },
  { id: "money_wheel", name: "Money Wheel", category: "Wheel", enabled: true, maintenance: false },
  { id: "dream_catcher", name: "Dream Catcher", category: "Wheel", enabled: true, maintenance: false }
];

const state = {
  globalMaintenance: false,
  currentUserId: "u_player_1",
  accounts: {
    u_player_1: { id: "u_player_1", name: "Demo Player", role: "USER", tenant: "GOLDBET9", status: "ACTIVE", balance: 5000000, limit: 5000000 },
    u_agent_1: { id: "u_agent_1", name: "Demo Agent", role: "AGENT", tenant: "GOLDBET9", status: "ACTIVE", balance: 10000000, limit: 10000000 },
    u_subadmin_1: { id: "u_subadmin_1", name: "Demo Sub Admin", role: "SUB_ADMIN", tenant: "GOLDBET9", status: "ACTIVE", balance: 25000000, limit: 25000000 },
    u_super_1: { id: "u_super_1", name: "Super Admin", role: "SUPER_ADMIN", tenant: "GOLDBET9", status: "ACTIVE", balance: 100000000, limit: 100000000 }
  },
  games: GAMES.map((g) => ({ ...g })),
  betLimits: Object.fromEntries(
    GAMES.map((g) => [
      g.id,
      {
        minBet: DEFAULT_LIMITS.minBet,
        maxBet: DEFAULT_LIMITS.maxBet,
        activeWindowOverride: "AUTO",
        windows: DEFAULT_LIMITS.windows.map((w) => ({ ...w }))
      }
    ])
  ),
  whiteLabel: {
    brandName: "Goldbet9 Training",
    portalTitle: "Goldbet99 & RP24 Sandbox",
    accentHex: "#f59e0b",
    supportTag: "@goldbet9_support_sim",
    domainLabel: "goldbet9-training-recovery.local"
  },
  globalHouseProfitPct: 8,
  perGamePct: {},
  forcedNextWinner: {},
  activeRounds: {},
  bets: [],
  auditLog: []
};

function logAudit(actorId, action, detail) {
  state.auditLog.unshift({
    id: "aud_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    ts: new Date().toISOString(),
    actorId,
    action,
    detail
  });
  if (state.auditLog.length > 100) state.auditLog.length = 100;
}

function resolveAccount(req) {
  const requestedId = (req.body && req.body.actorId) || req.query.actorId || state.currentUserId;
  return state.accounts[requestedId] || state.accounts[state.currentUserId];
}

function getGame(gameId) {
  return state.games.find((g) => g.id === gameId) || state.games[0];
}


const GAME_SELECTIONS = {
  teen_patti_20_20: ["PLAYER_A", "PLAYER_B", "PAIR_PLUS"],
  andar_bahar: ["ANDAR", "BAHAR"],
  roulette: ["RED", "BLACK", "ODD", "EVEN", "ZERO"],
  dragon_tiger: ["DRAGON", "TIGER", "TIE"],
  baccarat: ["PLAYER", "BANKER", "TIE"],
  king_20: ["KING_A", "KING_B", "TIE"],
  poker_t20: ["PLAYER_A", "PLAYER_B"],
  lucky_7: ["LOW", "HIGH", "SEVEN"],
  seven_up_down: ["DOWN", "UP", "SEVEN"],
  sic_bo: ["SMALL", "BIG", "TRIPLE"],
  casino_war: ["PLAYER", "DEALER", "TIE"],
  amar_akbar_anthony: ["AMAR", "AKBAR", "ANTHONY"],
  muflis_teen_patti: ["PLAYER_A", "PLAYER_B"],
  "32_cards": ["P8", "P9", "P10", "P11"],
  blackjack: ["PLAYER", "DEALER", "BLACKJACK"],
  three_card_poker: ["PLAYER", "DEALER"],
  mini_flush: ["PLAYER", "DEALER"],
  hi_lo: ["HIGHER", "LOWER", "EQUAL"],
  jhandi_munda: ["CROWN", "FLAG", "HEART", "SPADE", "DIAMOND", "CLUB"],
  craps: ["PASS", "DONT_PASS", "FIELD"],
  lightning_roulette: ["RED", "BLACK", "LIGHTNING_HIT"],
  crazy_time: ["1X", "2X", "5X", "10X", "BONUS"],
  money_wheel: ["1X", "2X", "5X", "10X", "20X"],
  dream_catcher: ["1X", "2X", "5X", "10X", "20X", "40X"]
};
function getGameSelections(gameId) {
  return GAME_SELECTIONS[gameId] || ["A", "B", "TIE"];
}

function getOrCreateRound(gameId) {
  if (!state.activeRounds[gameId]) {
    state.activeRounds[gameId] = {
      roundId: "RND_" + gameId.toUpperCase() + "_" + Math.floor(1000 + Math.random() * 9000),
      status: "OPEN",
      selections: getGameSelections(gameId)
    };
  }
  return state.activeRounds[gameId];
}

function getEffectiveGameLimits(gameId, windowOverride) {
  const cfg = state.betLimits[gameId] || {
    minBet: DEFAULT_LIMITS.minBet,
    maxBet: DEFAULT_LIMITS.maxBet,
    activeWindowOverride: "AUTO",
    windows: DEFAULT_LIMITS.windows
  };
  const mode = windowOverride || cfg.activeWindowOverride || "AUTO";
  let matchedWindow = null;

  if (mode !== "AUTO") {
    matchedWindow = (cfg.windows || []).find((w) => w.id === mode) || null;
  } else {
    const hour = new Date().getHours();
    matchedWindow =
      (cfg.windows || []).find((w) => {
        if (w.startHour < w.endHour) return hour >= w.startHour && hour < w.endHour;
        return hour >= w.startHour || hour < w.endHour;
      }) || null;
  }

  const minBet = matchedWindow ? Number(matchedWindow.minBet) : Number(cfg.minBet);
  const maxBet = matchedWindow ? Number(matchedWindow.maxBet) : Number(cfg.maxBet);

  return {
    gameId,
    mode,
    windowLabel: matchedWindow ? matchedWindow.label : "Default Base Window",
    minBet: Number.isFinite(minBet) && minBet > 0 ? minBet : 100,
    maxBet: Number.isFinite(maxBet) && maxBet >= minBet ? maxBet : 1000000
  };
}

function buildPublicState(windowOverride) {
  const limitsByGame = {};
  for (const g of state.games) {
    limitsByGame[g.id] = {
      ...state.betLimits[g.id],
      effective: getEffectiveGameLimits(g.id, windowOverride)
    };
  }
  return {
    globalMaintenance: Boolean(state.globalMaintenance),
    currentUserId: state.currentUserId,
    accounts: Object.values(state.accounts),
    games: state.games,
    betLimits: state.betLimits,
    effectiveLimits: limitsByGame,
    whiteLabel: state.whiteLabel,
    globalHouseProfitPct: state.globalHouseProfitPct,
    perGamePct: state.perGamePct,
    forcedNextWinner: state.forcedNextWinner,
    activeRounds: state.activeRounds,
    bets: state.bets.slice(0, 40),
    auditLog: state.auditLog.slice(0, 40)
  };
}

app.get("/api/state", (req, res) => {
  const win = typeof req.query.windowOverride === "string" ? req.query.windowOverride : undefined;
  res.json(buildPublicState(win));
});

app.post("/api/session/switch", (req, res) => {
  const { userId } = req.body || {};
  if (!userId || !state.accounts[userId]) {
    return res.status(404).json({ ok: false, detail: "Account not found" });
  }
  state.currentUserId = userId;
  logAudit(userId, "SESSION_SWITCH", "Switched active role to " + state.accounts[userId].role);
  res.json({ ok: true, state: buildPublicState() });
});

app.post("/api/bet", async (req, res) => {
  if (state.globalMaintenance) {
    return res.status(403).json({ ok: false, detail: "Global maintenance is active." });
  }
  const actor = resolveAccount(req);
  const { gameId, selection, amount, windowOverride } = req.body || {};
  const game = getGame(gameId);
  if (!game || !game.enabled || game.maintenance) {
    return res.status(400).json({ ok: false, detail: "Selected game is currently inactive." });
  }

  const stake = Number(amount);
  if (!Number.isFinite(stake) || stake <= 0) {
    return res.status(400).json({ ok: false, detail: "Enter a valid positive stake amount." });
  }

  if (stake > actor.balance) {
    return res.status(400).json({
      ok: false,
      detail: "Insufficient virtual balance (" + actor.balance.toLocaleString("en-IN") + " PTS available)."
    });
  }

  const limits = getEffectiveGameLimits(game.id, windowOverride);
  if (stake < limits.minBet) {
    return res.status(400).json({
      ok: false,
      detail: "Minimum bet for " + game.name + " (" + limits.windowLabel + ") is " + limits.minBet.toLocaleString("en-IN") + " PTS."
    });
  }

  if (stake > limits.maxBet) {
    return res.status(400).json({
      ok: false,
      detail: "Maximum bet for " + game.name + " (" + limits.windowLabel + ") is " + limits.maxBet.toLocaleString("en-IN") + " PTS."
    });
  }

  const round = getOrCreateRound(game.id);
  actor.balance = Number((actor.balance - stake).toFixed(2));

  const betRecord = {
    id: "bet_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    ts: new Date().toISOString(),
    userId: actor.id,
    userName: actor.name,
    gameId: game.id,
    gameName: game.name,
    roundId: round.roundId,
    selection: String(selection || "A"),
    amount: stake,
    windowLabel: limits.windowLabel,
    status: "PLACED"
  };

  state.bets.unshift(betRecord);
  if (state.bets.length > 200) state.bets.length = 200;
  logAudit(actor.id, "BET_PLACED", game.name + " [" + limits.windowLabel + "] stake=" + stake + " on " + betRecord.selection);

  res.json({ ok: true, bet: betRecord, balance: actor.balance, limits, state: buildPublicState(windowOverride) });
});

app.post("/api/bet/undo", async (req, res) => {
  const actor = resolveAccount(req);
  const idx = state.bets.findIndex((b) => b.userId === actor.id && b.status === "PLACED");
  if (idx === -1) {
    return res.status(400).json({ ok: false, detail: "No active placed bet to undo for " + actor.name + "." });
  }
  const [removed] = state.bets.splice(idx, 1);
  actor.balance = Number((actor.balance + Number(removed.amount)).toFixed(2));
  logAudit(actor.id, "BET_UNDO", "Refunded " + removed.amount + " PTS for " + removed.gameName);
  await sbStore.persistBet(Object.assign({}, removed, { status: "UNDONE", stake: -Math.abs(Number(removed.amount || 0)) }), actor.balance, actor);
  res.json({ ok: true, refunded: removed.amount, balance: actor.balance, state: buildPublicState() });
});

app.post("/api/admin/limits", (req, res) => {
  const actor = resolveAccount(req);
  if (actor.role !== "SUPER_ADMIN" && actor.role !== "SUB_ADMIN") {
    return res.status(403).json({ ok: false, detail: "Super Admin or Sub Admin privileges required." });
  }

  const { gameId, minBet, maxBet, activeWindowOverride, windows } = req.body || {};
  const game = getGame(gameId);
  if (!game) {
    return res.status(404).json({ ok: false, detail: "Game not found." });
  }

  const cfg = state.betLimits[game.id];
  const nextMin = Number(minBet);
  const nextMax = Number(maxBet);

  if (!Number.isFinite(nextMin) || nextMin <= 0 || !Number.isFinite(nextMax) || nextMax < nextMin) {
    return res.status(400).json({ ok: false, detail: "Provide valid Min Bet (> 0) and Max Bet (>= Min Bet)." });
  }

  cfg.minBet = nextMin;
  cfg.maxBet = nextMax;

  if (typeof activeWindowOverride === "string" && activeWindowOverride.trim()) {
    cfg.activeWindowOverride = activeWindowOverride.trim();
  }

  if (Array.isArray(windows)) {
    cfg.windows = windows.map((w) => {
      const wMin = Number(w.minBet);
      const wMax = Number(w.maxBet);
      return {
        id: String(w.id || "CUSTOM"),
        label: String(w.label || w.id || "Custom Window"),
        startHour: Number.isFinite(Number(w.startHour)) ? Number(w.startHour) : 0,
        endHour: Number.isFinite(Number(w.endHour)) ? Number(w.endHour) : 24,
        minBet: Number.isFinite(wMin) && wMin > 0 ? wMin : nextMin,
        maxBet: Number.isFinite(wMax) && wMax >= (Number.isFinite(wMin) && wMin > 0 ? wMin : nextMin) ? wMax : nextMax
      };
    });
  }

  logAudit(
    actor.id,
    "MIN_MAX_LIMITS_UPDATED",
    game.name + " -> base min=" + cfg.minBet + ", max=" + cfg.maxBet + ", mode=" + cfg.activeWindowOverride
  );
  res.json({ ok: true, limits: cfg, effective: getEffectiveGameLimits(game.id), state: buildPublicState() });
});

app.post("/api/admin/whitelabel", (req, res) => {
  const actor = resolveAccount(req);
  if (actor.role !== "SUPER_ADMIN") {
    return res.status(403).json({ ok: false, detail: "Super Admin privileges required for white-label settings." });
  }
  const { brandName, portalTitle, accentHex, supportTag, domainLabel } = req.body || {};
  state.whiteLabel = {
    brandName: typeof brandName === "string" && brandName.trim() ? brandName.trim() : state.whiteLabel.brandName,
    portalTitle: typeof portalTitle === "string" && portalTitle.trim() ? portalTitle.trim() : state.whiteLabel.portalTitle,
    accentHex: typeof accentHex === "string" && accentHex.trim() ? accentHex.trim() : state.whiteLabel.accentHex,
    supportTag: typeof supportTag === "string" && supportTag.trim() ? supportTag.trim() : state.whiteLabel.supportTag,
    domainLabel: typeof domainLabel === "string" && domainLabel.trim() ? domainLabel.trim() : state.whiteLabel.domainLabel
  };
  logAudit(actor.id, "WHITELABEL_UPDATED", state.whiteLabel.brandName + " (" + state.whiteLabel.domainLabel + ")");
  res.json({ ok: true, whiteLabel: state.whiteLabel, state: buildPublicState() });
});

app.post("/api/admin/games", (req, res) => {
  const actor = resolveAccount(req);
  if (actor.role === "USER") {
    return res.status(403).json({ ok: false, detail: "Admin privileges required." });
  }
  const { gameId, enabled } = req.body || {};
  const game = getGame(gameId);
  if (!game) return res.status(404).json({ ok: false, detail: "Game not found." });
  game.enabled = Boolean(enabled);
  logAudit(actor.id, "GAME_TOGGLE", game.name + " enabled=" + game.enabled);
  res.json({ ok: true, game, state: buildPublicState() });
});

app.post("/api/admin/users", (req, res) => {
  const actor = resolveAccount(req);
  if (actor.role === "USER") {
    return res.status(403).json({ ok: false, detail: "Admin privileges required." });
  }
  const { id, adjustBalance, setBalance, status } = req.body || {};
  const target = state.accounts[id];
  if (!target) return res.status(404).json({ ok: false, detail: "Account not found." });

  if (Number.isFinite(Number(setBalance)) && Number(setBalance) >= 0) {
    target.balance = Number(setBalance);
  } else if (Number.isFinite(Number(adjustBalance)) && Number(adjustBalance) !== 0) {
    target.balance = Math.max(0, Number((target.balance + Number(adjustBalance)).toFixed(2)));
  }
  if (status === "ACTIVE" || status === "SUSPENDED") {
    target.status = status;
  }
  logAudit(actor.id, "USER_BALANCE_UPDATE", target.id + " balance=" + target.balance);
  res.json({ ok: true, user: target, state: buildPublicState() });
});

app.post("/api/settle", async (req, res) => {
  const { settlements = [], balance } = req.body || {};
  const actor = typeof resolveAccount === "function" ? resolveAccount(req) : null;
  if (actor && Number.isFinite(Number(balance)) && Number(balance) >= 0) {
    actor.balance = Number(balance);
  }
  if (Array.isArray(state.bets) && settlements.length) {
    const map = new Map(settlements.map((x, idx) => [x.id ?? idx, x.status]));
    state.bets = state.bets.map((b, idx) => {
      const st = map.get(b.id) ?? map.get(idx);
      return st ? Object.assign({}, b, { status: st }) : b;
    });
  }
  await sbStore.persistSettle(settlements, actor ? actor.balance : balance, actor);
  res.json({ ok: true, state: typeof buildPublicState === "function" ? buildPublicState() : { balance: actor ? actor.balance : balance, bets: state.bets || [] } });
});
app.post("/api/admin/mint-coins",(req,res)=>{const a=Number(req.body&&req.body.amount);if(!Number.isFinite(a)||a<=0)return res.status(400).json({detail:"Invalid amount"});res.json({ok:true,minted:a});});
app.post("/api/admin/bet-limits",(req,res)=>res.json({ok:true,limits:req.body||{}}));
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, "0.0.0.0", async () => {
  if (typeof sbStore.hydrateAccounts === "function") await sbStore.hydrateAccounts(state);
  await hydrateAccounts(state);
  await sbStore.syncStateFromSupabase(state);
  console.log("Goldbet9 Training Server running at http://127.0.0.1:" + PORT);
});




app.post("/api/auth/login", async (req, res) => {
  const { username, accountKey, password } = req.body || {};
  const loginId = String(username || accountKey || "").trim();
  if (!loginId) return res.status(400).json({ ok: false, detail: "Username required." });
  if (loginId === "demo_user" || loginId === "trainer1") {
    state.currentUserId = "demo_user";
    if (state.accounts.demo_user) state.accounts.demo_user.balance = DEMO_BALANCE;
    return res.json({ ok: true, account: state.accounts.demo_user, state: buildPublicState() });
  }
  await hydrateAccounts(state);
  const k = Object.keys(state.accounts).find(x => { const a = state.accounts[x]; return a && (a.id === loginId || a.username === loginId || a.dbId === loginId); });
  const acc = k ? state.accounts[k] : null;
  if (!acc) return res.status(404).json({ ok: false, detail: "Account not found." });
  if (sb && acc.dbId && password) {
    const { data: row } = await sb.from("training_accounts").select("password_hash").eq("id", acc.dbId).maybeSingle();
    if (row && row.password_hash && row.password_hash.startsWith("sha256:") && row.password_hash !== hashPass(password)) return res.status(401).json({ ok: false, detail: "Invalid password." });
  }
  if (sb && acc.dbId) await sb.from("training_accounts").update({ last_login_at: new Date().toISOString() }).eq("id", acc.dbId);
  state.currentUserId = acc.id;
  logAudit(acc.id, "LOGIN", "Logged into " + acc.role + " " + (acc.username || acc.id));
  res.json({ ok: true, account: acc, state: buildPublicState() });
});

app.post("/api/hierarchy/mint", async (req, res) => {
  const actor = resolveAccount(req);
  if (!actor || String(actor.role).toUpperCase() !== "SUPER_ADMIN") return res.status(403).json({ ok: false, detail: "SUPER_ADMIN only." });
  const amount = Number(req.body && req.body.amount);
  const target = state.accounts[(req.body && req.body.targetId) || actor.id] || actor;
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ ok: false, detail: "Invalid mint amount." });
  const before = Number(target.balance || 0);
  const after = Number((before + amount).toFixed(2));
  target.balance = after;
  if (sb && target.dbId && !isDemoAccount(target)) {
    await sb.from("training_accounts").update({ points_balance: after }).eq("id", target.dbId);
    await recordLedger({ account_id: target.dbId, entry_type: "MINT", amount, balance_before: before, balance_after: after, note: "Super Admin mint" });
  }
  logAudit(actor.id, "MINT_POINTS", "Minted " + amount + " to " + target.id);
  res.json({ ok: true, balance: after, state: buildPublicState() });
});

app.post("/api/hierarchy/create", async (req, res) => {
  const actor = resolveAccount(req);
  if (!actor || isDemoAccount(actor)) return res.status(403).json({ ok: false, detail: "Hierarchy account required." });
  const { username, password, role, initialBalance } = req.body || {};
  const cleanUser = String(username || "").trim();
  const targetRole = String(role || "USER").toUpperCase();
  const alloc = Number(initialBalance || 0);
  if (!cleanUser) return res.status(400).json({ ok: false, detail: "Username required." });
  if (!canCreateTier(actor.role, targetRole)) return res.status(403).json({ ok: false, detail: actor.role + " cannot create " + targetRole + "." });
  if (!Number.isFinite(alloc) || alloc < 0) return res.status(400).json({ ok: false, detail: "Allocation cannot be negative." });
  const isSuper = String(actor.role).toUpperCase() === "SUPER_ADMIN";
  if (!isSuper && alloc > Number(actor.balance || 0)) return res.status(400).json({ ok: false, detail: "Insufficient parent balance." });
  const actorBefore = Number(actor.balance || 0);
  if (!isSuper && alloc > 0) actor.balance = Number((actorBefore - alloc).toFixed(2));
  const acctKey = cleanUser.toLowerCase().replace(/[^a-z0-9_]/g, "_");
  let dbId = null;
  if (sb) {
    const { data: createdRow, error } = await sb.from("training_accounts").insert({ account_key: acctKey, username: cleanUser, role: targetRole, parent_id: actor.dbId || null, password_hash: hashPass(password || "123456"), points_balance: alloc, status: "ACTIVE", delegated_powers: {} }).select("*").single();
    if (error) return res.status(400).json({ ok: false, detail: error.message });
    dbId = createdRow && createdRow.id;
    if (!isSuper && alloc > 0 && actor.dbId) {
      await sb.from("training_accounts").update({ points_balance: actor.balance }).eq("id", actor.dbId);
      await recordLedger({ account_id: actor.dbId, counterparty_id: dbId || null, entry_type: "WITHDRAW", amount: -alloc, balance_before: actorBefore, balance_after: actor.balance, note: "Allocated to " + cleanUser });
    }
    if (dbId && alloc > 0) await recordLedger({ account_id: dbId, counterparty_id: actor.dbId || null, entry_type: "DEPOSIT", amount: alloc, balance_before: 0, balance_after: alloc, note: "From " + (actor.username || actor.id) });
  }
  state.accounts[acctKey] = { id: acctKey, dbId, parentId: actor.id, name: cleanUser, username: cleanUser, role: targetRole, status: "ACTIVE", delegatedPowers: {}, balance: alloc };
  logAudit(actor.id, "HIERARCHY_CREATE", "Created " + targetRole + " " + cleanUser);
  res.json({ ok: true, account: state.accounts[acctKey], state: buildPublicState() });
});

app.post("/api/hierarchy/transfer", async (req, res) => {
  const actor = resolveAccount(req);
  if (!actor || isDemoAccount(actor)) {
    return res.status(403).json({ ok: false, detail: "Hierarchy account required." });
  }
  const { targetId, action, amount } = req.body || {};
  const amt = Number(amount);
  const mode = String(action || "DEPOSIT").toUpperCase();
  const target = state.accounts[targetId];
  if (!target || isDemoAccount(target)) {
    return res.status(404).json({ ok: false, detail: "Account not found." });
  }
  if (!Number.isFinite(amt) || amt <= 0) {
    return res.status(400).json({ ok: false, detail: "Invalid amount." });
  }
  const isSuper = String(actor.role).toUpperCase() === "SUPER_ADMIN";
  const actorBefore = Number(actor.balance || 0);
  const targetBefore = Number(target.balance || 0);
  if (mode === "DEPOSIT") {
    if (!isSuper && amt > actorBefore) {
      return res.status(400).json({ ok: false, detail: "Exceeds available balance." });
    }
    if (!isSuper) actor.balance = Number((actorBefore - amt).toFixed(2));
    target.balance = Number((targetBefore + amt).toFixed(2));
  } else if (mode === "WITHDRAW") {
    if (amt > targetBefore) {
      return res.status(400).json({ ok: false, detail: "Exceeds downline balance." });
    }
    target.balance = Number((targetBefore - amt).toFixed(2));
    if (!isSuper) actor.balance = Number((actorBefore + amt).toFixed(2));
  } else {
    return res.status(400).json({ ok: false, detail: "Invalid action." });
  }
  if (sb && target.dbId) {
    const tType = mode === "DEPOSIT" ? "DEPOSIT" : "WITHDRAW";
    const tAmt = mode === "DEPOSIT" ? amt : -amt;
    await sb.from("training_accounts").update({ points_balance: target.balance }).eq("id", target.dbId);
    await recordLedger({
      account_id: target.dbId, counterparty_id: actor.dbId || null,
      entry_type: tType, amount: tAmt,
      balance_before: targetBefore, balance_after: target.balance,
      note: mode + " by " + (actor.username || actor.id)
    });
  }
  if (sb && !isSuper && actor.dbId) {
    const aType = mode === "DEPOSIT" ? "WITHDRAW" : "DEPOSIT";
    const aAmt = mode === "DEPOSIT" ? -amt : amt;
    await sb.from("training_accounts").update({ points_balance: actor.balance }).eq("id", actor.dbId);
    await recordLedger({
      account_id: actor.dbId, counterparty_id: target.dbId || null,
      entry_type: aType, amount: aAmt,
      balance_before: actorBefore, balance_after: actor.balance,
      note: mode + " on " + (target.username || target.id)
    });
  }
  logAudit(actor.id, mode, mode + " " + amt + " on " + target.id);
  res.json({ ok: true, balance: actor.balance, targetBalance: target.balance, state: buildPublicState() });
});

app.post("/api/hierarchy/password", async (req, res) => {
  const actor = resolveAccount(req);
  if (!actor || isDemoAccount(actor)) {
    return res.status(403).json({ ok: false, detail: "Demo ID cannot change password." });
  }
  const { targetId, newPassword } = req.body || {};
  const pw = String(newPassword || "");
  if (pw.length < 4) {
    return res.status(400).json({ ok: false, detail: "Password must be at least 4 chars." });
  }
  const target = (targetId && state.accounts[targetId]) || actor;
  if (isDemoAccount(target)) {
    return res.status(400).json({ ok: false, detail: "Cannot set password on Demo ID." });
  }
  const canEdit = target.id === actor.id
    || String(actor.role).toUpperCase() === "SUPER_ADMIN"
    || target.parentId === actor.id;
  if (!canEdit) {
    return res.status(403).json({ ok: false, detail: "Not permitted." });
  }
  if (sb && target.dbId) {
    const { error } = await sb.from("training_accounts")
      .update({ password_hash: hashPass(pw) })
      .eq("id", target.dbId);
    if (error) return res.status(400).json({ ok: false, detail: error.message });
  }
  logAudit(actor.id, "PASSWORD_CHANGED", "Updated password for " + target.id);
  res.json({ ok: true, detail: "Password updated for " + (target.username || target.id) });
});

app.post("/api/hierarchy/powers", async (req, res) => {
  const actor = resolveAccount(req);
  if (!actor || String(actor.role).toUpperCase() !== "SUPER_ADMIN") {
    return res.status(403).json({ ok: false, detail: "SUPER_ADMIN only." });
  }
  const { targetId, powers } = req.body || {};
  const target = state.accounts[targetId];
  if (!target || isDemoAccount(target)) {
    return res.status(404).json({ ok: false, detail: "Account not found." });
  }
  const nextPowers = {};
  for (const k of ["site_controls", "game_controls", "house_engine", "branding_postings"]) {
    nextPowers[k] = Boolean(powers && powers[k]);
  }
  target.delegatedPowers = nextPowers;
  if (sb && target.dbId) {
    await sb.from("training_accounts").update({ delegated_powers: nextPowers }).eq("id", target.dbId);
  }
  logAudit(actor.id, "DELEGATED_POWERS", "Updated powers for " + target.id);
  res.json({ ok: true, delegatedPowers: nextPowers, state: buildPublicState() });
});

app.get("/api/hierarchy/reports", async (req, res) => {
  const actor = resolveAccount(req);
  if (!actor || isDemoAccount(actor)) {
    return res.json({ ok: true, ledger: [], bets: [] });
  }
  const target = state.accounts[String(req.query.accountId || actor.id)] || actor;
  if (!sb || !target.dbId) {
    return res.json({ ok: true, ledger: [], bets: (state.bets || []).filter(b => b.userId === target.id) });
  }
  const { data: ledger } = await sb.from("training_ledger")
    .select("*")
    .eq("account_id", target.dbId)
    .order("created_at", { ascending: false })
    .limit(30);
  const { data: bets } = await sb.from("training_bets")
    .select("*")
    .eq("account_id", target.dbId)
    .order("created_at", { ascending: false })
    .limit(30);
  res.json({ ok: true, account: target, ledger: ledger || [], bets: bets || [] });
});

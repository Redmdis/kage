// RONIN Trenches — лента новых токенов pump.fun в три колонки. Только публичные данные, ключей нет.
//   GET /api                       — три списка: new / soon / done + курс SOL
//   GET /api?enrich=m:curve:assoc,… — значки по держателям (RugCheck), до 6 токенов за запрос
const PUMP = "https://frontend-api-v3.pump.fun";
const UA = { "User-Agent": "Mozilla/5.0", Accept: "application/json" };
const RPC = "https://api.mainnet-beta.solana.com";
const INIT_REAL_TOKENS = 793100000 * 1e6; // реальный резерв токенов кривой на старте; кривая «заполнена», когда он дошёл до нуля
const MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const num = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
const json = (o, status = 200, extra = {}) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });

async function getJSON(url, opts = {}, ms = 9000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { headers: UA, signal: ctl.signal, ...opts });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

const norm = (c) => ({
  mint: c.mint, symbol: c.symbol || "?", name: c.name || "",
  image: typeof c.image_uri === "string" && /^https:\/\//.test(c.image_uri) ? c.image_uri : null,
  createdAt: num(c.created_timestamp), lastTrade: num(c.last_trade_timestamp),
  mcap: num(c.usd_market_cap) ?? num(c.market_cap_usd),
  ath: num(c.ath_market_cap), creator: c.creator || null,
  curve: c.bonding_curve || null, assoc: c.associated_bonding_curve || null,
  twitter: /^https?:\/\//.test(c.twitter || "") ? c.twitter : null,
  website: /^https?:\/\//.test(c.website || "") ? c.website : null,
  telegram: /^https?:\/\//.test(c.telegram || "") ? c.telegram : null,
  complete: !!c.complete, program: c.program || "pump", liq: num(c.canonical_pool_liquidity_usd),
  quote: num(c.market_cap_quote),
});

// доля проданных токенов кривой — одним запросом к блокчейну на 100 токенов
async function progressOf(coins) {
  const out = {};
  const list = coins.filter((c) => c.curve && !c.complete);
  for (let i = 0; i < list.length; i += 100) {
    const chunk = list.slice(i, i + 100);
    try {
      const r = await getJSON(RPC, { method: "POST", headers: { ...UA, "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getMultipleAccounts", params: [chunk.map((c) => c.curve), { encoding: "base64" }] }) }, 9000);
      chunk.forEach((c, k) => {
        const acc = r.result?.value?.[k];
        if (!acc) return;
        const b = Buffer.from(acc.data[0], "base64");
        if (b.length < 49) return;
        const rt = Number(b.readBigUInt64LE(24));
        out[c.mint] = Math.max(0, Math.min(100, Math.round((1 - rt / INIT_REAL_TOKENS) * 1000) / 10));
      });
    } catch { /* RPC занят: прогресс просто не покажем */ }
  }
  return out;
}

// объём и сделки за всё время жизни токена: DexScreener знает токены старше ~25 секунд, пачками по 30
const dexCache = new Map();
async function dexStats(mints) {
  const now = Date.now();
  const need = mints.filter((m) => { const h = dexCache.get(m); return !h || now - h.t > 6000; });
  const chunks = [];
  for (let i = 0; i < need.length; i += 30) chunks.push(need.slice(i, i + 30));
  await Promise.allSettled(chunks.map(async (ch) => {
    const pairs = await getJSON(`https://api.dexscreener.com/tokens/v1/solana/${ch.join(",")}`, {}, 8000);
    const by = new Map();
    for (const p of Array.isArray(pairs) ? pairs : []) {
      const m = p.baseToken?.address;
      if (!m) continue;
      const a = by.get(m) || { vol: 0, buys: 0, sells: 0, liq: -1, price: null, mcap: null, chg: null, chg5: null, chg1: null, paid: false, boost: 0, name: null, symbol: null, img: null };
      if (p.info) a.paid = true; // профиль токена на DexScreener оплачивают создатели
      a.boost = Math.max(a.boost, num(p.boosts?.active) || 0);
      a.vol += num(p.volume?.h24) || 0;
      a.buys += num(p.txns?.h24?.buys) || 0;
      a.sells += num(p.txns?.h24?.sells) || 0;
      // цена, капитализация и название — по самому ликвидному пулу токена
      const liq = num(p.liquidity?.usd) ?? 0;
      if (liq > a.liq) {
        a.liq = liq; a.price = num(p.priceUsd); a.mcap = num(p.marketCap) ?? num(p.fdv); a.chg = num(p.priceChange?.h24);
        a.chg5 = num(p.priceChange?.m5); a.chg1 = num(p.priceChange?.h1);
        a.name = p.baseToken?.name || null; a.symbol = p.baseToken?.symbol || null;
        a.img = typeof p.info?.imageUrl === "string" && /^https:\/\//.test(p.info.imageUrl) ? p.info.imageUrl : null;
      }
      by.set(m, a);
    }
    for (const m of ch) dexCache.set(m, { t: Date.now(), v: by.get(m) || null });
  }));
  if (dexCache.size > 1500) dexCache.delete(dexCache.keys().next().value);
  return (m) => dexCache.get(m)?.v || null;
}

// Источник списков — GeckoTerminal (pump.fun закрыл /coins в 12.2026: 404, сайт за Cloudflare).
// Бесплатный лимит GeckoTerminal маленький (~10 запросов/мин), поэтому: редкие запросы, зазор между ними,
// накопление свежих токенов между опросами, а при отказе — прошлый результат вместо ошибки.
const GT = "https://api.geckoterminal.com/api/v2/networks/solana";
let listCache = { t: 0, data: null };
const part = {};
const errs = {};
const pool = new Map();
let nextSlot = 0; // между запросами к GeckoTerminal не меньше 1,2 с
async function gate() {
  const wait = Math.max(0, nextSlot - Date.now());
  if (wait > 4000) throw new Error("очередь запросов"); // не держим функцию дольше её лимита ~10 с
  nextSlot = Math.max(Date.now(), nextSlot) + 1200;
  if (wait) await new Promise((r) => setTimeout(r, wait));
}
// пул GeckoTerminal -> объект в формате pump.fun, который понимает norm()
function gtCoins(resp) {
  const inc = new Map((resp?.included || []).map((t) => [t.id, t.attributes || {}]));
  return (resp?.data || []).map((p) => {
    const a = p.attributes || {}, dex = p.relationships?.dex?.data?.id || "";
    const tid = p.relationships?.base_token?.data?.id || "";
    const t = inc.get(tid) || {};
    const mint = t.address || tid.replace(/^solana_/, "");
    const usd = num(a.base_token_price_usd), nat = num(a.base_token_price_native_currency);
    const mcap = num(a.market_cap_usd) ?? num(a.fdv_usd);
    const solQuote = / \/ SOL$/.test(a.name || "");
    return {
      dex, mint, symbol: t.symbol, name: t.name, image_uri: t.image_url,
      created_timestamp: Date.parse(a.pool_created_at) || null, usd_market_cap: mcap,
      bonding_curve: dex === "pump-fun" ? a.address : null, complete: dex !== "pump-fun",
      market_cap_quote: solQuote && usd > 0 && nat > 0 && mcap ? (mcap * nat) / usd : null,
      program: dex === "pump-fun" ? "pump" : "pumpswap",
    };
  }).filter((c) => c.mint && (c.dex === "pump-fun" || c.dex === "pumpswap"));
}
async function cached(key, ttl, path) {
  const p = part[key];
  if (p && Date.now() - p.t < ttl) return p.v;
  try {
    await gate();
    const v = gtCoins(await getJSON(`${GT}/${path}`));
    part[key] = { t: Date.now(), v };
    delete errs[key];
    return v;
  } catch (e) {
    const back = 20000; // после отказа (чаще 429) ждём 20 с, пока показываем прошлое
    errs[key] = String(e.message || e);
    if (p) { p.t = Date.now() - ttl + back; return p.v; }
    part[key] = { t: Date.now() - ttl + back, v: [] };
    return [];
  }
}
// копилки: новые токены кривой и свежие миграции на PumpSwap (GeckoTerminal отдаёт по 20 пулов за запрос)
const freshAcc = new Map(), doneAcc = new Map();
function accumulate(acc, coins, keep, maxAgeMs) {
  const now = Date.now();
  for (const c of coins) acc.set(c.mint, { ...(acc.get(c.mint) || {}), ...c });
  for (const [m, c] of acc) if (!c.created_timestamp || now - c.created_timestamp > maxAgeMs) acc.delete(m);
  return [...acc.values()].sort((x, y) => y.created_timestamp - x.created_timestamp).slice(0, keep);
}
async function lists() {
  if (listCache.data && Date.now() - listCache.t < 2500) return listCache.data;
  const newest = await cached("fresh", 12000, "new_pools?include=base_token&page=1");
  const [top, traded, swaps] = await Promise.all([
    cached("top", 45000, "dexes/pump-fun/pools?sort=h24_tx_count_desc&include=base_token"),
    cached("traded", 45000, "dexes/pump-fun/pools?sort=h24_volume_usd_desc&include=base_token"),
    cached("done", 60000, "dexes/pumpswap/pools?sort=h24_tx_count_desc&include=base_token"),
  ]);
  if (!newest.length && !freshAcc.size && errs.fresh) throw new Error(errs.fresh);
  // мигрировавшие с pump.fun: адрес токена кончается на «pump», пул PumpSwap не старше суток
  const migrated = [...newest, ...swaps].filter((c) => c.dex === "pumpswap" && /pump$/.test(c.mint));
  const fresh = accumulate(freshAcc, newest.filter((c) => c.dex === "pump-fun"), 40, 30 * 60 * 1000);
  const done = accumulate(doneAcc, migrated, 40, 24 * 3600 * 1000);
  const newC = fresh.map(norm);
  // кандидаты в «Скоро»: запоминаем на 20 минут, чтобы токен не выпадал из колонки, когда уходит из «недавних сделок»
  const now = Date.now();
  for (const c of [...newC, ...[...top, ...traded].map(norm)]) {
    const old = pool.get(c.mint);
    pool.set(c.mint, { c, t: now, seenAt: old?.seenAt ?? now, p: old?.p ?? null });
  }
  const prog = await progressOf([...pool.values()].map((o) => o.c));
  for (const [m, o] of pool) {
    if (prog[m] != null) o.p = prog[m];
    const stale = now - o.t > 20 * 60 * 1000 || (o.p != null && o.p < 15 && now - o.seenAt > 120000) || o.p >= 100;
    if (stale) pool.delete(m);
  }
  if (pool.size > 200) for (const m of [...pool.keys()].slice(0, pool.size - 200)) pool.delete(m);
  const withP = (c) => ({ ...c, progress: c.complete ? 100 : prog[c.mint] ?? pool.get(c.mint)?.p ?? null });
  const soon = [...pool.values()].map((o) => withP(o.c)).filter((c) => c.progress != null && c.progress >= 30 && c.progress < 100).sort((a, b) => b.progress - a.progress).slice(0, 40);
  // курс SOL: по свежим токенам, у которых «котировка в SOL» вменяемая
  const ratios = newC.filter((c) => c.quote > 0 && c.quote < 1000 && c.mcap > 0).map((c) => c.mcap / c.quote).sort((a, b) => a - b);
  const solUsd = ratios.length ? Math.round(ratios[Math.floor(ratios.length / 2)] * 100) / 100 : null;
  const doneC = done.map(norm).map(withP);
  const newP = newC.map(withP);
  const stat = await dexStats([...new Set([...newP, ...soon, ...doneC].map((c) => c.mint))]);
  const withS = (c) => { const s = stat(c.mint); return s ? { ...c, vol: Math.round(s.vol * 100) / 100, buys: s.buys, sells: s.sells, chg5: s.chg5, chg1: s.chg1, paid: s.paid, boost: s.boost } : c; };
  const data = { time: Date.now(), diag: { ...errs }, solUsd, new: newP.map(withS), soon: soon.map(withS), done: doneC.map(withS) };
  listCache = { t: Date.now(), data };
  return data;
}

// ---------- значки по держателям ----------
// отчёт RugCheck кэшируем на 90 с: им пользуются и значки на карточках, и страница токена
const rcCache = new Map();
async function rcReport(mint) {
  const h = rcCache.get(mint);
  if (h && Date.now() - h.t < 90000) return h.v;
  const v = await getJSON(`https://api.rugcheck.xyz/v1/tokens/${mint}/report`, {}, 9000);
  rcCache.set(mint, { t: Date.now(), v });
  if (rcCache.size > 300) rcCache.delete(rcCache.keys().next().value);
  return v;
}
// страница токена: держатели, создатель, риски, ликвидность
async function tokenData(mint) {
  const rc = await rcReport(mint);
  const pools = new Set();
  for (const m of rc.markets || []) for (const k of [m.pubkey, m.liquidityA, m.liquidityB, m.liquidityAAccount, m.liquidityBAccount]) if (k) pools.add(k);
  const known = rc.knownAccounts || {};
  for (const k of Object.keys(known)) pools.add(k);
  const supply = num(rc.token?.supply);
  const r1 = (x) => Math.round(x * 100) / 100;
  const holders = (rc.topHolders || []).slice(0, 25).map((h) => {
    const pool = pools.has(h.address) || pools.has(h.owner);
    return { owner: h.owner || h.address, pct: r1(num(h.pct) || 0), amount: num(h.uiAmount), insider: !!h.insider, pool, label: known[h.owner]?.name || known[h.address]?.name || null };
  });
  const ct = Array.isArray(rc.creatorTokens) ? rc.creatorTokens : [];
  return {
    mint, symbol: rc.tokenMeta?.symbol || null, name: rc.tokenMeta?.name || null,
    creator: rc.creator || null,
    creatorPct: supply > 0 && num(rc.creatorBalance) != null ? r1((num(rc.creatorBalance) / supply) * 100) : null,
    creatorTokens: ct.length,
    creatorRecent: ct.slice(0, 5).map((t) => ({ mint: t.mint, mcap: num(t.marketCap), at: t.createdAt || null })),
    holders, totalHolders: num(rc.totalHolders), insidersDetected: num(rc.graphInsidersDetected),
    liquidity: num(rc.totalMarketLiquidity), launchpad: rc.launchpad?.name || rc.deployPlatform || null,
    risks: (rc.risks || []).map((r) => ({ name: String(r.name || "").slice(0, 80), level: r.level, desc: String(r.description || "").slice(0, 160) })).slice(0, 8),
    mintAuth: !!rc.token?.mintAuthority, freezeAuth: !!rc.token?.freezeAuthority, rugged: !!rc.rugged,
    score: num(rc.score_normalised),
  };
}
const enrichCache = new Map();
async function enrichOne(mint, curve, assoc) {
  const hit = enrichCache.get(mint);
  if (hit && Date.now() - hit.t < 120000) return hit.v;
  let v = null;
  try {
    const rc = await rcReport(mint);
    const pools = new Set([curve, assoc].filter(Boolean));
    for (const m of rc.markets || []) for (const k of [m.pubkey, m.liquidityA, m.liquidityB]) if (k) pools.add(k);
    for (const k of Object.keys(rc.knownAccounts || {})) pools.add(k);
    const holders = (rc.topHolders || []).filter((h) => !pools.has(h.address) && !pools.has(h.owner));
    const top10 = holders.slice(0, 10).reduce((s, h) => s + (num(h.pct) || 0), 0);
    const supply = num(rc.token?.supply);
    const r1 = (x) => Math.round(x * 10) / 10;
    v = {
      top10: r1(top10),
      dev: supply > 0 && rc.creator && num(rc.creatorBalance) != null ? r1((num(rc.creatorBalance) / supply) * 100) : null,
      insider: supply > 0 ? r1(Math.min(100, ((rc.insiderNetworks || []).reduce((s, n) => s + (num(n.currentHolding) || 0), 0) / supply) * 100)) : null,
      ctokens: Array.isArray(rc.creatorTokens) ? rc.creatorTokens.length : null,
      holders: rc.totalHolders ?? null,
      rugged: !!rc.rugged,
      risks: (rc.risks || []).filter((r) => r.level === "danger").map((r) => String(r.name || "").slice(0, 60)).slice(0, 5),
      mintAuth: !!rc.token?.mintAuthority, freezeAuth: !!rc.token?.freezeAuthority,
    };
  } catch { v = null; }
  if (v) enrichCache.set(mint, { t: Date.now(), v });
  if (enrichCache.size > 800) enrichCache.delete(enrichCache.keys().next().value);
  return v;
}

// ---------- мониторинг: свежие цифры по сохранённым токенам ----------
async function watchData(param) {
  const items = param.split(",").slice(0, 30).map((s) => s.split(":")).filter(([m]) => MINT_RE.test(m || ""));
  const prog = await progressOf(items.map(([m, c]) => ({ mint: m, curve: MINT_RE.test(c || "") ? c : null, complete: false })));
  const stat = await dexStats(items.map(([m]) => m));
  const out = {};
  for (const [m] of items) {
    const s = stat(m);
    out[m] = { mcap: s?.mcap ?? null, vol: s ? Math.round(s.vol * 100) / 100 : null, buys: s?.buys ?? 0, sells: s?.sells ?? 0, progress: prog[m] ?? null };
  }
  return { live: out };
}

// ---------- Jupiter: название, иконка и цена токена по адресу (бесплатно, пачками до 100) ----------
const jupCache = new Map();
async function jupInfo(mints) {
  const now = Date.now();
  const need = mints.filter((m) => { const h = jupCache.get(m); return !h || now - h.t > 60000; });
  for (let i = 0; i < need.length; i += 100) {
    const ch = need.slice(i, i + 100);
    try {
      const arr = await getJSON("https://lite-api.jup.ag/tokens/v2/search?query=" + ch.join(","), {}, 9000);
      const by = new Map((Array.isArray(arr) ? arr : []).map((x) => [x.id, x]));
      for (const m of ch) {
        const x = by.get(m);
        jupCache.set(m, { t: Date.now(), v: x ? {
          symbol: x.symbol || null, name: x.name || null,
          icon: typeof x.icon === "string" && /^https:\/\//.test(x.icon) ? x.icon : null,
          price: num(x.usdPrice), mcap: num(x.mcap) ?? num(x.fdv), liq: num(x.liquidity),
          chg: num(x.stats24h?.priceChange), verified: !!x.isVerified,
        } : null });
      }
    } catch { /* Jupiter не ответил: останемся на данных DexScreener */ }
  }
  if (jupCache.size > 2000) jupCache.delete(jupCache.keys().next().value);
  return { get: (m) => jupCache.get(m)?.v || null };
}

// ---------- операции кошелька: разбор транзакций, свопы через Jupiter и другие биржи ----------
const WSOL = "So11111111111111111111111111111111111111112";
const QUOTE = new Set([WSOL, "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB"]);
const JUP_PROGRAMS = new Set([
  "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4", "JUP4Fb2cqiRUcaTHdrPC8h2gNsA2ETXiPDD33WcGuJB", "JUP3c2Uh3WA4Ng34tw6kPd2G4C5BB21Xo36Je1s32Ph",
  "JUP2jxvXaqu7NQY1GmNF4m1vodw12LVXYxbFL2uJvfo", "DCA265Vj8a9CEuX1eb1LWRnDT7uK6q1xMipnNyatn23M", "j1o2qRpjcyUwEvwtcfhEQefh773ZgjxcVRry7LDqg5X",
  "jupoNjAxXgZ4rjzxzPMP4oxduvQsQtZzyknqvzYNrNu", "PERPHjGBqRHArX4DySjwM6UJHiR3sWAatqfdBS2qQJu",
]);
const VENUES = {
  "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P": "pump.fun", "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA": "PumpSwap",
  "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8": "Raydium", "CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK": "Raydium", "CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C": "Raydium",
  "LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj": "Raydium", "whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc": "Orca",
  "LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo": "Meteora", "Eo7WjKq67rjJQSZxS6z3YkapzY3eMj6Xy8X5EQVn5UaB": "Meteora",
};
const txCache = new Map(); // подпись -> разобранная строка (транзакция не меняется, поэтому кэш вечный)

function parseTx(tx, owner, sig) {
  const msg = tx.transaction?.message, meta = tx.meta;
  if (!msg || !meta) return null;
  const keys = (msg.accountKeys || []).map((k) => (typeof k === "string" ? k : k.pubkey));
  const oi = keys.indexOf(owner);
  if (oi < 0) return null;
  const progs = new Set((msg.instructions || []).map((i) => i.programId));
  for (const grp of meta.innerInstructions || []) for (const i of grp.instructions || []) progs.add(i.programId);
  const jup = [...progs].some((p) => JUP_PROGRAMS.has(p));
  const venueKey = [...progs].find((p) => VENUES[p]);
  let sol = ((num(meta.postBalances?.[oi]) || 0) - (num(meta.preBalances?.[oi]) || 0)) / 1e9;
  if (oi === 0) sol += (num(meta.fee) || 0) / 1e9; // комиссию сети не считаем сделкой
  const bal = new Map(); // accountIndex -> {mint, pre, post}
  for (const [k, list] of [["pre", meta.preTokenBalances], ["post", meta.postTokenBalances]]) {
    for (const b of list || []) {
      if (b.owner !== owner) continue;
      const e = bal.get(b.accountIndex) || { mint: b.mint, pre: null, post: null };
      e[k] = num(b.uiTokenAmount?.uiAmountString ?? b.uiTokenAmount?.uiAmount) || 0;
      bal.set(b.accountIndex, e);
    }
  }
  const by = new Map();
  for (const e of bal.values()) {
    if (e.mint === WSOL) { if (e.post != null) sol += (e.post || 0) - (e.pre || 0); continue; } // закрытый wSOL уже учтён в балансе SOL
    by.set(e.mint, (by.get(e.mint) || 0) + (e.post || 0) - (e.pre || 0));
  }
  const legs = [...by].filter(([, d]) => Math.abs(d) > 0).map(([mint, amt]) => ({ mint, amt }));
  const hasTok = legs.length > 0;
  // мелкую «аренду» за создание/закрытие счетов не показываем; но если токены только продали (или только купили)
  // на известной бирже, а SOL пошёл в обратную сторону, то даже небольшая сумма — это выручка или оплата сделки
  const opposite = hasTok && legs.every((l) => (l.amt > 0) === (sol < 0));
  const showSol = Math.abs(sol) >= (hasTok ? 0.01 : 0.0005) || (opposite && (jup || venueKey) && Math.abs(sol) >= 0.0001);
  if (showSol) legs.unshift({ mint: "SOL", amt: sol });
  const pos = legs.some((l) => l.amt > 0), neg = legs.some((l) => l.amt < 0);
  return {
    sig, t: (num(tx.blockTime) || 0) * 1000, ok: !meta.err, jup, venue: jup ? "Jupiter" : venueKey ? VENUES[venueKey] : null,
    kind: pos && neg ? "swap" : pos ? "in" : neg ? "out" : "other", legs: legs.slice(0, 6),
  };
}

// одна транзакция: пробуем два бесплатных узла по очереди (пачки запросов они режут, одиночные пропускают)
const TX_RPCS = ["https://solana-rpc.publicnode.com", RPC];
async function fetchTx(sig, k) {
  let empty = 0;
  for (let a = 0; a < 2; a++) {
    try {
      const r = await getJSON(TX_RPCS[(k + a) % 2], { method: "POST", headers: { ...UA, "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTransaction", params: [sig, { encoding: "jsonParsed", maxSupportedTransactionVersion: 1 }] }) }, 5000);
      if (r.result) return { tx: r.result };
      if (!r.error) empty++; // узел ответил «пусто»: у него этой транзакции нет, спросим второй
    } catch { /* пробуем второй узел */ }
  }
  return empty === 2 ? { gone: true } : null; // «пусто» от обоих узлов не кэшируем: транзакция может появиться позже
}

async function txData(addr) {
  if (!MINT_RE.test(addr)) throw new Error("это не адрес Solana");
  const t0 = Date.now();
  const sigs = (await rpc("getSignaturesForAddress", [addr, { limit: 25 }])) || [];
  const key = (s) => addr + ":" + s;
  const todo = sigs.map((s) => s.signature).filter((s) => !txCache.has(key(s)));
  // у функции Netlify лимит ~10 с: качаем параллельно по 5, по таймеру отдаём что успели,
  // остальное докачается при следующем обновлении (разобранные транзакции кэшируются)
  let next = 0, failed = 0;
  const worker = async () => {
    while (next < todo.length && Date.now() - t0 < 6500) {
      const k = next++, s = todo[k];
      const x = await fetchTx(s, k);
      if (x?.tx) txCache.set(key(s), parseTx(x.tx, addr, s));
      else if (!x?.gone) failed++;
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  const missing = failed + todo.slice(next).length; // не загрузилось или не успели; «нет ни на одном узле» не считаем
  if (txCache.size > 3000) for (const k of [...txCache.keys()].slice(0, 500)) txCache.delete(k);
  const txs = sigs.map((s) => txCache.get(key(s.signature))).filter(Boolean).map((t) => ({ ...t }));
  const mints = [...new Set(txs.flatMap((t) => t.legs.map((l) => l.mint)).filter((m) => m !== "SOL"))];
  const [stat, jup] = await Promise.all([dexStats(mints), jupInfo(mints)]);
  const tokens = {};
  for (const m of mints) {
    const s = stat(m), j = jup.get(m);
    tokens[m] = { symbol: s?.symbol || j?.symbol || null, name: s?.name || j?.name || null, image: s?.img || j?.icon || null, price: s?.price > 0 ? s.price : j?.price ?? null };
  }
  return { addr, txs, tokens, missing, time: Date.now() };
}

// ---------- кошельки: баланс SOL и токены с оценкой в долларах (только чтение, ключи не нужны) ----------
const TOKEN_PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];
const walletCache = new Map();
// описание токена (metadata uri): есть ли соцсети. Браузеру ipfs.io не отдаётся из-за CORS, поэтому через сервер
async function metaData(u) {
  let x; try { x = new URL(u); } catch { return { error: "bad" }; }
  if (x.protocol !== "https:" || /^[\d.]+$|localhost|^\[|\.local$|\.internal$/i.test(x.hostname)) return { error: "bad" };
  try {
    const r = await fetch(x.href, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(3500) });
    const m = JSON.parse((await r.text()).slice(0, 30000));
    return { tw: !!(m.twitter || m.x), tg: !!m.telegram, web: !!m.website };
  } catch { return { error: "fetch" }; }
}
async function rpc(method, params) {
  const r = await getJSON(RPC, { method: "POST", headers: { ...UA, "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }, 12000);
  if (r.error) throw new Error(r.error.message || "ошибка RPC");
  return r.result;
}
async function walletData(addr) {
  if (!MINT_RE.test(addr)) throw new Error("это не адрес Solana");
  const hit = walletCache.get(addr);
  if (hit && Date.now() - hit.t < 20000) return hit.v;
  const [bal, ...accs] = await Promise.all([
    rpc("getBalance", [addr]),
    ...TOKEN_PROGRAMS.map((p, i) => rpc("getTokenAccountsByOwner", [addr, { programId: p }, { encoding: "jsonParsed" }]).catch((e) => { if (i === 0) throw e; return { value: [] }; })),
  ]);
  const held = new Map();
  for (const a of accs) for (const x of a.value || []) {
    const info = x.account?.data?.parsed?.info;
    const amt = num(info?.tokenAmount?.uiAmount);
    if (!info?.mint || !(amt > 0)) continue;
    held.set(info.mint, (held.get(info.mint) || 0) + amt);
  }
  const mints = [...held.keys()].slice(0, 120);
  const [stat, jup] = await Promise.all([dexStats(mints), jupInfo(mints)]);
  const rows = [];
  let unpriced = 0;
  for (const m of mints) {
    const s = stat(m), j = jup.get(m);
    // цена: DexScreener, а если там токена нет — Jupiter
    const price = s?.price > 0 ? s.price : j?.price > 0 ? j.price : null;
    if (!(price > 0)) { unpriced++; continue; }
    const amount = held.get(m);
    rows.push({
      mint: m, symbol: s?.symbol || j?.symbol || "?", name: s?.name || j?.name || "", image: s?.img || j?.icon || null,
      amount, price, value: amount * price, chg: s?.chg ?? j?.chg ?? null, mcap: s?.mcap ?? j?.mcap ?? null,
      liq: s?.liq > 0 ? s.liq : j?.liq ?? null, src: s?.price > 0 ? "dex" : "jup", verified: !!j?.verified,
    });
  }
  rows.sort((a, b) => b.value - a.value);
  const v = { addr, sol: (num(bal?.value) || 0) / 1e9, tokens: rows.slice(0, 60), hidden: Math.max(0, rows.length - 60), unpriced, time: Date.now() };
  walletCache.set(addr, { t: Date.now(), v });
  if (walletCache.size > 100) walletCache.delete(walletCache.keys().next().value);
  return v;
}

// ---------- «Горячие»: тренды GeckoTerminal по Solana за 1ч / 6ч / 24ч ----------
const hotCache = {};
async function hotData(d) {
  const dur = ["1h", "6h", "24h"].includes(d) ? d : "1h";
  const h = hotCache[dur];
  if (h && Date.now() - h.t < 60000) return h.v;
  try {
    await gate();
    const r = await getJSON(`${GT}/trending_pools?duration=${dur}&include=base_token&page=1`);
    const inc = new Map((r.included || []).map((t) => [t.id, t.attributes || {}]));
    const seen = new Set();
    const items = [];
    for (const p of r.data || []) {
      const a = p.attributes || {}, tid = p.relationships?.base_token?.data?.id || "";
      const t = inc.get(tid) || {};
      const mint = t.address || tid.replace(/^solana_/, "");
      if (!MINT_RE.test(mint) || seen.has(mint)) continue; // один токен — одна строка (лучший пул)
      seen.add(mint);
      const k = "h" + dur.replace("h", ""); // GeckoTerminal: 1h -> h1
      const tx = a.transactions?.[k] || {};
      items.push({
        mint, symbol: t.symbol || "?", name: t.name || "",
        image: typeof t.image_url === "string" && /^https:\/\//.test(t.image_url) ? t.image_url : null,
        dex: p.relationships?.dex?.data?.id || "", createdAt: Date.parse(a.pool_created_at) || null,
        mcap: num(a.market_cap_usd) ?? num(a.fdv_usd), vol: num(a.volume_usd?.[k]),
        chg: num(a.price_change_percentage?.[k]), buys: num(tx.buys) || 0, sells: num(tx.sells) || 0,
      });
    }
    const v = { dur, items, time: Date.now() };
    hotCache[dur] = { t: Date.now(), v };
    return v;
  } catch (e) {
    if (h) return h.v;
    throw e;
  }
}
// ---------- строка цен внизу: OKX (Binance закрыт для серверов Netlify в США) ----------
let tickCache = { t: 0, v: null };
async function tickerData() {
  if (tickCache.v && Date.now() - tickCache.t < 15000) return tickCache.v;
  const ids = ["BTC", "ETH", "SOL", "BNB"];
  const res = await Promise.allSettled(ids.map((s) => getJSON(`https://www.okx.com/api/v5/market/ticker?instId=${s}-USDT`, {}, 6000)));
  const out = {};
  res.forEach((r, i) => {
    const x = r.status === "fulfilled" ? r.value?.data?.[0] : null;
    if (x) out[ids[i]] = { price: num(x.last), chg: num(x.open24h) ? Math.round((num(x.last) / num(x.open24h) - 1) * 10000) / 100 : null };
  });
  if (!Object.keys(out).length && tickCache.v) return tickCache.v;
  tickCache = { t: Date.now(), v: { prices: out, time: Date.now() } };
  return tickCache.v;
}

export default async (req) => {
  const url = new URL(req.url);
  try {
    const tk = url.searchParams.get("token");
    if (tk != null) {
      if (!MINT_RE.test(tk.trim())) return json({ error: "Неверный адрес токена" }, 400);
      return json(await tokenData(tk.trim()));
    }
    const hot = url.searchParams.get("hot");
    if (hot != null) return json(await hotData(hot));
    if (url.searchParams.has("ticker")) return json(await tickerData());
    const wl = url.searchParams.get("watch");
    if (wl != null) return json(await watchData(wl));
    const tx = url.searchParams.get("txs");
    if (tx != null) return json(await txData(tx.trim()));
    const mu = url.searchParams.get("meta");
    if (mu != null) return json(await metaData(mu), 200, { "cache-control": "public, max-age=300" });
    const tb = url.searchParams.get("tbal");
    if (tb != null) {
      // баланс одного токена в кошельке (браузеру этот запрос RPC не отдают)
      const [own, mint] = tb.split(":");
      if (!MINT_RE.test(own || "") || !MINT_RE.test(mint || "")) return json({ error: "Неверный адрес" }, 400);
      const r = await rpc("getTokenAccountsByOwner", [own, { mint }, { encoding: "jsonParsed", commitment: "confirmed" }]);
      return json({ value: r.value || [] }, 200, { "cache-control": "no-store" });
    }
    const wa = url.searchParams.get("wallet");
    if (wa != null) return json(await walletData(wa.trim()));
    const en = url.searchParams.get("enrich");
    if (en != null) {
      const items = en.split(",").slice(0, 6).map((s) => s.split(":")).filter(([m]) => MINT_RE.test(m || ""));
      const res = await Promise.all(items.map(([m, c, a]) => enrichOne(m, MINT_RE.test(c || "") ? c : null, MINT_RE.test(a || "") ? a : null)));
      const chips = {};
      items.forEach(([m], i) => { chips[m] = res[i]; });
      return json({ chips });
    }
    return json(await lists());
  } catch (e) {
    return json({ error: "Источник данных не ответил: " + (e.message || e) }, 502);
  }
};

export const config = { path: "/api" };

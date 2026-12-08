// ---------- Снайпер Kage ----------
// Работает в браузере пользователя: отдельный торговый кошелёк (ключ зашифрован паролем и лежит только в localStorage),
// лента новых токенов PumpPortal (WebSocket, бесплатно), сборка сделок PumpPortal trade-local, подпись ключом
// торгового кошелька без окна подтверждения, цена позиций — с кривой pump.fun по RPC, после выхода на биржу — котировка Jupiter.
// Комиссия Kage (FEE_BPS) добавляется в ту же транзакцию переводом SOL на FEE_WALLET.
// Зависит от глобальных функций index.html: $, rpc, loadWeb3, esc, toast, setView, VIEWS, S, FEE_WALLET, FEE_BPS, JUP, WSOL, usdFmt.
(() => {
  const PP_WS = "wss://pumpportal.fun/api/data";
  const PP_TRADE = "https://pumpportal.fun/api/trade-local";
  const LS = { key: "kg_snk", cfg: "kg_snp", pos: "kg_pos", hist: "kg_hist" };
  const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* нет хранилища */ } };

  const DEF = { amt: 0.01, slip: 25, prio: 0.0005, devMin: 0, devMax: 2, social: true, serial: true, words: "", maxOpen: 3, perHour: 10, tp1x: 2, tp1p: 50, tp2x: 4, sl: 35, maxMin: 10, keep: 0.02 };
  const Z = {
    cfg: { ...DEF, ...jget(LS.cfg, {}) },
    kp: null, pub: null, bal: null,
    on: false, ws: null, wsOk: false,
    seen: 0, passed: 0, bought: 0,
    feed: [], devs: new Map(), buys: [],
    pos: jget(LS.pos, []), hist: jget(LS.hist, []),
    busy: new Set(), tickAt: 0,
  };

  // ---------- крипто-утилиты ----------
  const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  function b58(bytes) {
    let n = 0n; for (const b of bytes) n = n * 256n + BigInt(b);
    let s = ""; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; }
    for (const b of bytes) { if (b === 0) s = "1" + s; else break; }
    return s;
  }
  const u8b64 = (u) => btoa(String.fromCharCode(...u));
  const b64u8 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function aesKey(pass, salt) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 200000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function saveKey(secret, pass, pub) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(pass, salt), secret));
    jset(LS.key, { pub, salt: u8b64(salt), iv: u8b64(iv), ct: u8b64(ct) });
  }
  async function openKey(pass) {
    const k = jget(LS.key, null); if (!k) throw new Error("Кошелька нет");
    let sec;
    try { sec = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64u8(k.iv) }, await aesKey(pass, b64u8(k.salt)), b64u8(k.ct))); }
    catch { throw new Error("Неверный пароль"); }
    const w3 = await loadWeb3();
    return w3.Keypair.fromSecretKey(sec);
  }

  // ---------- сеть ----------
  async function sendSigned(tx) {
    const sig = await rpc("sendTransaction", [u8b64(tx.serialize()), { encoding: "base64", skipPreflight: true, maxRetries: 3 }]);
    for (let i = 0; i < 25; i++) {
      await new Promise((ok) => setTimeout(ok, 1500));
      try { const v = (await rpc("getSignatureStatuses", [[sig]])).value[0]; if (v && v.err) return { sig, ok: false }; if (v && (v.confirmationStatus === "confirmed" || v.confirmationStatus === "finalized")) return { sig, ok: true }; } catch { /* повторим */ }
    }
    return { sig, ok: null };
  }
  // перевод SOL: SystemProgram.transfer в браузерной сборке web3.js падает без Buffer — собираем инструкцию сами
  function xfer(w3, from, to, lamports) {
    const data = new Uint8Array(12), dv = new DataView(data.buffer);
    dv.setUint32(0, 2, true); dv.setBigUint64(4, BigInt(Math.floor(Number(lamports))), true);
    return new w3.TransactionInstruction({ programId: w3.SystemProgram.programId, data, keys: [{ pubkey: from, isSigner: true, isWritable: true }, { pubkey: to, isSigner: false, isWritable: true }] });
  }
  const ALT = new Map(); // кэш таблиц адресов
  async function withFee(w3, tx, lamports) {
    if (typeof FEE_WALLET !== "string" || !FEE_WALLET || Z.pub === FEE_WALLET || !(lamports >= 5000)) return tx;
    // PumpPortal сжимает адреса таблицами поиска (ALT): чтобы добавить перевод, таблицы надо подгрузить
    const alts = [];
    for (const l of tx.message.addressTableLookups || []) {
      const key = l.accountKey.toBase58();
      if (!ALT.has(key)) {
        const v = (await rpc("getAccountInfo", [key, { encoding: "base64" }])).value;
        if (!v) throw new Error("таблица адресов не найдена");
        // разбор вручную: штатный deserialize в браузерной сборке требует Buffer. Заголовок 56 байт, дальше адреса по 32
        const raw = b64u8(v.data[0]), addresses = [];
        for (let o = 56; o + 32 <= raw.length; o += 32) addresses.push(new w3.PublicKey(raw.slice(o, o + 32)));
        ALT.set(key, new w3.AddressLookupTableAccount({ key: l.accountKey, state: { deactivationSlot: 18446744073709551615n, lastExtendedSlot: 0, lastExtendedSlotStartIndex: 0, authority: undefined, addresses } }));
      }
      alts.push(ALT.get(key));
    }
    const msg = w3.TransactionMessage.decompile(tx.message, { addressLookupTableAccounts: alts });
    msg.instructions.push(xfer(w3, Z.kp.publicKey, new w3.PublicKey(FEE_WALLET), Math.floor(lamports)));
    return new w3.VersionedTransaction(msg.compileToV0Message(alts));
  }
  async function feeTransfer(w3, lamports) {
    if (typeof FEE_WALLET !== "string" || !FEE_WALLET || Z.pub === FEE_WALLET || !(lamports >= 5000)) return;
    try {
      const bh = (await rpc("getLatestBlockhash", [{ commitment: "confirmed" }])).value.blockhash;
      const tx = new w3.VersionedTransaction(new w3.TransactionMessage({ payerKey: Z.kp.publicKey, recentBlockhash: bh, instructions: [xfer(w3, Z.kp.publicKey, new w3.PublicKey(FEE_WALLET), Math.floor(lamports))] }).compileToV0Message());
      tx.sign([Z.kp]);
      await rpc("sendTransaction", [u8b64(tx.serialize()), { encoding: "base64", maxRetries: 3 }]);
    } catch { /* комиссия не критична */ }
  }
  async function ppTx(body) {
    const r = await fetch(PP_TRADE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ publicKey: Z.pub, slippage: Z.cfg.slip, priorityFee: Z.cfg.prio, pool: "auto", ...body }) });
    if (r.status !== 200) throw new Error("PumpPortal: " + ((await r.text()).slice(0, 120) || "HTTP " + r.status));
    const w3 = await loadWeb3();
    return w3.VersionedTransaction.deserialize(new Uint8Array(await r.arrayBuffer()));
  }
  async function refreshBal() {
    if (!Z.pub) return;
    try { Z.bal = (await rpc("getBalance", [Z.pub, { commitment: "confirmed" }])).value / 1e9; } catch { /* позже */ }
    render();
  }
  async function tokenRaw(mint) {
    for (let i = 0; i < 6; i++) {
      try {
        const d = await (await fetch(`/api?tbal=${Z.pub}:${mint}`)).json();
        let raw = 0n; for (const a of d.value || []) raw += BigInt(a.account?.data?.parsed?.info?.tokenAmount?.amount || "0");
        if (raw > 0n) return raw;
      } catch { /* повторим */ }
      await new Promise((ok) => setTimeout(ok, 1500));
    }
    return 0n;
  }
  // стоимость позиции в SOL: на кривой — по резервам, после выхода на биржу — котировка Jupiter
  async function valueSol(p) {
    const raw = BigInt(p.raw);
    if (raw <= 0n) return 0;
    if (p.curve && !p.migrated) {
      try {
        const v = (await rpc("getAccountInfo", [p.curve, { encoding: "base64" }])).value;
        if (v) {
          const b = b64u8(v.data[0]), dv = new DataView(b.buffer);
          const vTok = dv.getBigUint64(8, true), vSol = dv.getBigUint64(16, true), done = b[48] === 1;
          if (!done && vTok > 0n) return Number((raw * vSol) / (vTok + raw)) / 1e9 * 0.99;
          p.migrated = true;
        }
      } catch { /* попробуем Jupiter */ }
    }
    try {
      const q = await (await fetch(`${JUP}/swap/v1/quote?inputMint=${p.mint}&outputMint=${WSOL}&amount=${raw}&slippageBps=1000`)).json();
      if (q.outAmount) return Number(q.outAmount) / 1e9;
    } catch { /* нет котировки */ }
    return p.last ?? null;
  }

  // ---------- сделки ----------
  async function buy(ev) {
    const c = Z.cfg, w3 = await loadWeb3();
    Z.busy.add(ev.mint);
    const t = toast(`🎯 ${esc(ev.symbol)}: покупаю на ${c.amt} SOL…`, 0);
    try {
      let tx = await ppTx({ action: "buy", mint: ev.mint, amount: c.amt, denominatedInSol: "true" });
      let feeLater = 0; try { tx = await withFee(w3, tx, c.amt * 1e9 * FEE_BPS / 10000); } catch { feeLater = c.amt * 1e9 * FEE_BPS / 10000; }
      tx.sign([Z.kp]);
      const r = await sendSigned(tx);
      const link = `<a href="https://solscan.io/tx/${r.sig}" target="_blank" rel="noopener noreferrer">Solscan ↗</a>`;
      if (r.ok === false) { t.set(`<span class="dn">🎯 ${esc(ev.symbol)}: покупка не прошла</span> ${link}`); log(ev, "покупка не прошла"); return; }
      const raw = await tokenRaw(ev.mint);
      if (raw <= 0n) { t.set(`🎯 ${esc(ev.symbol)}: нет подтверждения или токены не пришли ${link}`); log(ev, "нет подтверждения"); return; }
      if (feeLater) feeTransfer(w3, feeLater);
      Z.pos.push({ mint: ev.mint, sym: ev.symbol, name: ev.name, curve: ev.bondingCurveKey, cost: c.amt, raw: raw.toString(), raw0: raw.toString(), t: Date.now(), tp1: false, last: c.amt, img: null });
      jset(LS.pos, Z.pos); Z.bought++; Z.buys.push(Date.now());
      t.set(`<span class="up">🎯 ${esc(ev.symbol)}: куплено на ${c.amt} SOL ✓</span> ${link}`);
      log(ev, "куплено ✓", true);
    } catch (e) {
      t.set(`<span class="dn">🎯 ${esc(ev.symbol)}: ${esc(String(e?.message || e))}</span>`); log(ev, "ошибка: " + String(e?.message || e).slice(0, 60));
    } finally { Z.busy.delete(ev.mint); t.close(9000); refreshBal(); render(); }
  }
  async function sell(p, pct, why) {
    if (Z.busy.has(p.mint) || !Z.kp) return;
    Z.busy.add(p.mint);
    const w3 = await loadWeb3();
    const t = toast(`🎯 ${esc(p.sym)}: продаю ${pct}% (${esc(why)})…`, 0);
    try {
      const val = p.last || 0;
      let tx = await ppTx({ action: "sell", mint: p.mint, amount: pct + "%", denominatedInSol: "false" });
      let feeLater = 0; try { tx = await withFee(w3, tx, val * (pct / 100) * 1e9 * FEE_BPS / 10000); } catch { feeLater = val * (pct / 100) * 1e9 * FEE_BPS / 10000; }
      tx.sign([Z.kp]);
      const r = await sendSigned(tx);
      const link = `<a href="https://solscan.io/tx/${r.sig}" target="_blank" rel="noopener noreferrer">Solscan ↗</a>`;
      if (r.ok === false) { t.set(`<span class="dn">🎯 ${esc(p.sym)}: продажа не прошла</span> ${link}`); return; }
      if (feeLater) feeTransfer(w3, feeLater);
      const got = val * pct / 100;
      p.out = (p.out || 0) + got;
      if (pct >= 100) {
        Z.pos = Z.pos.filter((x) => x !== p);
        Z.hist.unshift({ sym: p.sym, mint: p.mint, cost: p.cost, out: p.out, t0: p.t, t1: Date.now(), why });
        Z.hist = Z.hist.slice(0, 100); jset(LS.hist, Z.hist);
      } else {
        p.raw = (BigInt(p.raw) * BigInt(100 - pct) / 100n).toString();
        p.tp1 = true;
        setTimeout(async () => { const r2 = await tokenRaw(p.mint); if (r2 > 0n) { p.raw = r2.toString(); jset(LS.pos, Z.pos); } }, 3000);
      }
      jset(LS.pos, Z.pos);
      t.set(`<span class="up">🎯 ${esc(p.sym)}: продано ${pct}% ≈ ${got.toFixed(4)} SOL ✓</span> ${link}`);
    } catch (e) {
      t.set(`<span class="dn">🎯 ${esc(p.sym)}: ${esc(String(e?.message || e))}</span>`);
    } finally { Z.busy.delete(p.mint); t.close(9000); refreshBal(); render(); }
  }

  // ---------- фильтры ----------
  function log(ev, msg, good) {
    Z.feed.unshift({ t: Date.now(), sym: ev.symbol || "???", name: ev.name || "", mint: ev.mint, msg, good: !!good });
    Z.feed = Z.feed.slice(0, 40); render();
  }
  async function hasSocial(uri) {
    if (!uri) return false;
    // ipfs.io не пускает браузер (CORS) и медленный на свежих файлах — берём тот же файл со шлюза pump.fun (CORS *, ~0,2 с)
    const cid = (uri.match(/\/ipfs\/([^/?#]+)/) || [])[1];
    if (cid) uri = "https://pump.mypinata.cloud/ipfs/" + cid;
    {
      try {
        const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 1500);
        const m = await (await fetch(uri, { signal: ctl.signal })).json(); clearTimeout(tm);
        return !!(m.twitter || m.telegram || m.website || m.x);
      } catch { /* попробуем через сервер */ }
    }
    try { const d = await (await fetch("/api?meta=" + encodeURIComponent(uri))).json(); return !!(d.tw || d.tg || d.web); } catch { return false; }
  }
  async function onToken(ev) {
    Z.seen++;
    const c = Z.cfg, dev = ev.traderPublicKey;
    const n = (Z.devs.get(dev) || 0) + 1; Z.devs.set(dev, n);
    if (!Z.on) return;
    const hourAgo = Date.now() - 3600e3; Z.buys = Z.buys.filter((x) => x > hourAgo);
    const words = c.words.split(",").map((w) => w.trim().toLowerCase()).filter(Boolean);
    const txt = ((ev.name || "") + " " + (ev.symbol || "")).toLowerCase();
    let why = null;
    if (Z.pos.length >= c.maxOpen) why = "лимит открытых позиций";
    else if (Z.buys.length >= c.perHour) why = "лимит покупок в час";
    else if (Z.bal != null && Z.bal < c.amt + c.keep + 0.003) why = "мало SOL на торговом кошельке";
    else if (Z.busy.size >= 2) why = "уже идут 2 сделки";
    else if (c.serial && n >= 2) why = "серийный создатель";
    else if (ev.solAmount < c.devMin) why = `покупка создателя ${ev.solAmount.toFixed(2)} < ${c.devMin} SOL`;
    else if (ev.solAmount > c.devMax) why = `покупка создателя ${ev.solAmount.toFixed(2)} > ${c.devMax} SOL`;
    else if (words.some((w) => txt.includes(w))) why = "стоп-слово в названии";
    if (!why && c.social && !(await hasSocial(ev.uri))) why = "нет соцсетей";
    if (why) { log(ev, why); return; }
    Z.passed++;
    buy(ev);
  }

  // ---------- автовыход ----------
  async function tick() {
    if (Date.now() - Z.tickAt < 1500) return;
    Z.tickAt = Date.now();
    const c = Z.cfg;
    for (const p of [...Z.pos]) {
      if (Z.busy.has(p.mint)) continue;
      const v = await valueSol(p);
      if (v == null) continue;
      p.last = v;
      if (!Z.on || !Z.kp) continue;
      const left = p.tp1 ? p.cost * (100 - c.tp1p) / 100 : p.cost; // часть вложенного, что осталась в позиции
      const x = left > 0 ? v / left : 0;
      const ageMin = (Date.now() - p.t) / 60000;
      // x — во сколько раз выросла цена от входа (для остатка после TP1 считается так же)
      if (!p.tp1 && c.tp1x > 0 && x >= c.tp1x) sell(p, Math.min(100, Math.max(1, Math.round(c.tp1p))), `тейк-профит ×${c.tp1x}`);
      else if (c.tp2x > 0 && x >= c.tp2x) sell(p, 100, `тейк-профит ×${c.tp2x}`);
      else if (c.sl > 0 && x <= 1 - c.sl / 100) sell(p, 100, `стоп-лосс −${c.sl}%`);
      else if (c.maxMin > 0 && ageMin >= c.maxMin) sell(p, 100, `время вышло (${c.maxMin} мин)`);
    }
    jset(LS.pos, Z.pos);
    render();
  }
  setInterval(tick, 2500);

  // ---------- лента PumpPortal ----------
  function connect() {
    if (Z.ws) return;
    const ws = new WebSocket(PP_WS); Z.ws = ws;
    ws.onopen = () => { Z.wsOk = true; ws.send(JSON.stringify({ method: "subscribeNewToken" })); render(); };
    ws.onmessage = (e) => {
      let d; try { d = JSON.parse(e.data); } catch { return; }
      if (d.txType === "create" && d.mint) onToken(d);
      tick(); // в фоновой вкладке таймеры замедляются, а сообщения приходят — проверяем выходы и здесь
    };
    ws.onclose = () => { Z.ws = null; Z.wsOk = false; render(); if (Z.on || document.getElementById("v-sniper") && !document.getElementById("v-sniper").hidden) setTimeout(connect, 3000); };
    ws.onerror = () => { try { ws.close(); } catch { /* закроется само */ } };
  }

  // ---------- интерфейс ----------
  const fmt = (v, d = 4) => (v == null ? "…" : Number(v).toFixed(d));
  const short = (a) => a.slice(0, 4) + "…" + a.slice(-4);
  const ago = (t) => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? s + "s" : s < 3600 ? Math.round(s / 60) + "m" : Math.round(s / 3600) + "h"; };
  let lastRender = 0, rTimer = null;
  function render() {
    const now = Date.now();
    if (now - lastRender < 400) { clearTimeout(rTimer); rTimer = setTimeout(render, 420); return; }
    lastRender = now;
    const el = $("snp"); if (!el || $("v-sniper").hidden) return;
    const hasKey = !!jget(LS.key, null), c = Z.cfg;
    // кошелёк
    let w;
    if (!hasKey) w = `<p>Создайте отдельный торговый кошелёк. Ключ шифруется вашим паролем и хранится только в этом браузере — мы его не видим. Положите туда только ту сумму, которую готовы отдать снайперу.</p>
      <div class="row"><input id="zP1" type="password" placeholder="Пароль (минимум 8 символов)" autocomplete="new-password"><input id="zP2" type="password" placeholder="Повторите пароль" autocomplete="new-password"><button class="btn" data-z="create">Создать торговый кошелёк</button></div>`;
    else if (!Z.kp) w = `<p>Торговый кошелёк <b>${esc(short(jget(LS.key, {}).pub || ""))}</b> заблокирован.</p>
      <div class="row"><input id="zP1" type="password" placeholder="Пароль" autocomplete="current-password"><button class="btn" data-z="unlock">Разблокировать</button><button class="btn ghost" data-z="forget">Удалить кошелёк</button></div>`;
    else w = `<div class="kv"><span>Адрес</span><b class="mono">${esc(Z.pub)}</b> <button class="btn sm ghost" data-z="copy">Скопировать адрес</button></div>
      <div class="kv"><span>Баланс</span><b>${Z.bal == null ? "…" : Z.bal.toFixed(4) + " SOL"}</b> <button class="btn sm ghost" data-z="bal">⟳</button></div>
      <p class="mut">Пополнение: отправьте SOL на этот адрес из Phantom или с биржи.</p>
      <div class="row"><input id="zTo" placeholder="Вывести всё на адрес" autocomplete="off" spellcheck="false"><button class="btn ghost" data-z="withdraw">Вывести всё</button><button class="btn ghost" data-z="export">Экспорт ключа</button><button class="btn ghost" data-z="lock">Заблокировать</button></div>`;
    // настройки
    const f = (k, label, step, hint) => `<label class="fld" title="${esc(hint || "")}"><span>${label}</span><input data-c="${k}" type="number" step="${step}" value="${c[k]}"></label>`;
    const cb = (k, label) => `<label class="fld cbx"><input data-c="${k}" type="checkbox" ${c[k] ? "checked" : ""}><span>${label}</span></label>`;
    const settings = `<div class="grid">
      ${f("amt", "Сумма покупки, SOL", "0.001")}${f("slip", "Проскальзывание, %", "1")}${f("prio", "Приоритет, SOL", "0.0001", "Чем выше, тем быстрее сделка попадает в блок")}
      ${f("devMin", "Покупка создателя от, SOL", "0.1")}${f("devMax", "Покупка создателя до, SOL", "0.1", "Создатель, купивший много своих токенов, может их сбросить")}
      ${f("maxOpen", "Открытых позиций максимум", "1")}${f("perHour", "Покупок в час максимум", "1")}${f("keep", "Оставлять на кошельке, SOL", "0.01")}
      ${f("tp1x", "Тейк-профит 1: при ×", "0.1")}${f("tp1p", "…продать %", "5")}${f("tp2x", "Тейк-профит 2: при ×", "0.1")}
      ${f("sl", "Стоп-лосс, −%", "1")}${f("maxMin", "Продать через, мин", "1", "0 — не продавать по времени")}
      <label class="fld wide"><span>Стоп-слова в названии (через запятую)</span><input data-c="words" value="${esc(c.words)}"></label>
      ${cb("social", "Только с соцсетями (X, сайт или Telegram)")}${cb("serial", "Пропускать серийных создателей")}
    </div>`;
    // позиции
    const pos = Z.pos.length ? `<table class="tb"><tr><th>Токен</th><th>Вход</th><th>Сейчас</th><th>PnL</th><th>Время</th><th></th></tr>${Z.pos.map((p, i) => {
      const left = p.tp1 ? p.cost * (100 - c.tp1p) / 100 : p.cost, pnl = p.last != null && left ? (p.last / left - 1) * 100 : null;
      return `<tr><td><a href="#" data-tok="${esc(p.mint)}"><b>${esc(p.sym)}</b></a>${p.tp1 ? ' <small class="mut">TP1 ✓</small>' : ""}</td><td>${fmt(p.cost)}</td><td>${fmt(p.last)}</td><td class="${pnl == null ? "" : pnl >= 0 ? "up" : "dn"}">${pnl == null ? "…" : (pnl >= 0 ? "+" : "") + pnl.toFixed(0) + "%"}</td><td>${ago(p.t)}</td><td><button class="btn sm ghost" data-z="sell" data-i="${i}" ${Z.kp ? "" : "disabled"}>Продать</button></td></tr>`;
    }).join("")}</table>` : `<p class="mut">Открытых позиций нет.</p>`;
    // история
    const tot = Z.hist.reduce((a, h) => a + (h.out - h.cost), 0);
    const hist = Z.hist.length ? `<p>Итог по закрытым сделкам: <b class="${tot >= 0 ? "up" : "dn"}">${tot >= 0 ? "+" : ""}${tot.toFixed(4)} SOL</b> · сделок: ${Z.hist.length} · в плюсе: ${Z.hist.filter((h) => h.out > h.cost).length}</p>
      <table class="tb"><tr><th>Токен</th><th>Вход</th><th>Выход</th><th>PnL</th><th>Причина</th></tr>${Z.hist.slice(0, 15).map((h) => `<tr><td>${esc(h.sym)}</td><td>${fmt(h.cost)}</td><td>${fmt(h.out)}</td><td class="${h.out >= h.cost ? "up" : "dn"}">${((h.out / h.cost - 1) * 100).toFixed(0)}%</td><td class="mut">${esc(h.why)}</td></tr>`).join("")}</table>` : `<p class="mut">Закрытых сделок пока нет.</p>`;
    const feed = Z.feed.length ? Z.feed.map((x) => `<div class="fd ${x.good ? "up" : ""}"><span class="mut">${ago(x.t)}</span> <a href="https://pump.fun/coin/${esc(x.mint)}" target="_blank" rel="noopener noreferrer"><b>${esc(x.sym)}</b></a> <span class="mut">${esc((x.name || "").slice(0, 28))}</span> — ${esc(x.msg)}</div>`).join("") : `<p class="mut">${Z.wsOk ? "Жду новые токены…" : "Лента не подключена"}</p>`;

    el.innerHTML = `
      <div class="warn">Снайпер покупает <b>сам, без подтверждения</b>, пока открыта эта вкладка. Большинство новых токенов обнуляются — кладите на торговый кошелёк только то, что готовы потерять. Комиссии: PumpPortal ~0,5%, Kage ${(FEE_BPS / 100).toLocaleString("ru-RU")}%, сеть и приоритет.</div>
      <div class="card"><h3>Торговый кошелёк</h3>${w}</div>
      <div class="card"><h3>Настройки</h3>${settings}</div>
      <div class="card run"><button class="btn big ${Z.on ? "stop" : "go"}" data-z="toggle" ${Z.kp ? "" : "disabled"}>${Z.on ? "■ Остановить снайпер" : "▶ Запустить снайпер"}</button>
        <div class="mut">${Z.kp ? "" : "Сначала разблокируйте торговый кошелёк. "}Лента: <b class="${Z.wsOk ? "up" : "dn"}">${Z.wsOk ? "подключена" : "нет связи"}</b> · новых токенов: ${Z.seen} · прошли фильтры: ${Z.passed} · куплено: ${Z.bought}</div></div>
      <div class="card"><h3>Позиции</h3>${pos}</div>
      <div class="card"><h3>Лента новых токенов</h3><div class="feed">${feed}</div></div>
      <div class="card"><h3>История</h3>${hist}</div>`;
  }

  async function act(z, btn) {
    try {
      if (z === "create") {
        const p1 = $("zP1").value, p2 = $("zP2").value;
        if (p1.length < 8) return toast("Пароль слишком короткий: минимум 8 символов", 5000);
        if (p1 !== p2) return toast("Пароли не совпадают", 5000);
        const w3 = await loadWeb3(), kp = w3.Keypair.generate();
        await saveKey(kp.secretKey, p1, kp.publicKey.toBase58());
        Z.kp = kp; Z.pub = kp.publicKey.toBase58(); refreshBal();
        toast("Торговый кошелёк создан. Сразу сохраните ключ: «Экспорт ключа». Если забудете пароль — доступ пропадёт.", 12000);
      } else if (z === "unlock") {
        Z.kp = await openKey($("zP1").value); Z.pub = Z.kp.publicKey.toBase58(); refreshBal();
      } else if (z === "lock") { Z.on = false; Z.kp = null; }
      else if (z === "forget") {
        if (!confirm("Удалить торговый кошелёк из этого браузера? Если на нём есть SOL и у вас нет экспортированного ключа — деньги будут потеряны.")) return;
        localStorage.removeItem(LS.key); Z.kp = null; Z.pub = null; Z.on = false;
      } else if (z === "copy") { await navigator.clipboard.writeText(Z.pub); toast("скопировано ✓", 2500); }
      else if (z === "bal") refreshBal();
      else if (z === "export") {
        if (!confirm("Показать секретный ключ? Любой, кто его увидит, заберёт все деньги с торгового кошелька.")) return;
        prompt("Секретный ключ (импорт в Phantom: Добавить кошелёк → Импорт приватного ключа):", b58(Z.kp.secretKey));
      } else if (z === "withdraw") {
        const to = ($("zTo").value || "").trim();
        if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(to)) return toast("Это не похоже на адрес Solana: нужно 32–44 символа", 5000);
        if (Z.pos.length && !confirm("Есть открытые позиции. Всё равно вывести SOL?")) return;
        const w3 = await loadWeb3();
        const lam = (await rpc("getBalance", [Z.pub, { commitment: "confirmed" }])).value - 5000;
        if (lam <= 0) return toast("Нечего выводить", 4000);
        if (!confirm(`Вывести ${(lam / 1e9).toFixed(4)} SOL на ${short(to)}?`)) return;
        const bh = (await rpc("getLatestBlockhash", [{ commitment: "confirmed" }])).value.blockhash;
        const tx = new w3.VersionedTransaction(new w3.TransactionMessage({ payerKey: Z.kp.publicKey, recentBlockhash: bh, instructions: [xfer(w3, Z.kp.publicKey, new w3.PublicKey(to), lam)] }).compileToV0Message());
        tx.sign([Z.kp]);
        const r = await sendSigned(tx);
        toast(r.ok ? `Выведено ✓ <a href="https://solscan.io/tx/${r.sig}" target="_blank" rel="noopener noreferrer">Solscan ↗</a>` : `Проверьте: <a href="https://solscan.io/tx/${r.sig}" target="_blank" rel="noopener noreferrer">Solscan ↗</a>`, 10000);
        refreshBal();
      } else if (z === "toggle") {
        if (!Z.on && !confirm(`Запустить снайпер? Он будет сам покупать новые токены на ${Z.cfg.amt} SOL каждый (до ${Z.cfg.perHour} в час), пока открыта эта вкладка.`)) return;
        Z.on = !Z.on; if (Z.on) connect();
      } else if (z === "sell") {
        const p = Z.pos[Number(btn.dataset.i)]; if (p) sell(p, 100, "вручную");
      }
    } catch (e) { toast(`<span class="dn">${esc(String(e?.message || e))}</span>`, 7000); }
    render();
  }

  const css = `
#v-sniper{max-width:900px}
#snp{padding:14px;overflow:auto;display:flex;flex-direction:column;gap:12px}
#snp .card{background:#111215;border:1px solid #23242a;border-radius:12px;padding:14px}
#snp h3{margin:0 0 10px;font-size:15px}
#snp p{margin:6px 0;font-size:13px;line-height:1.5}
#snp .mut{color:var(--mt)}
#snp .warn{background:rgba(247,166,0,.1);border:1px solid rgba(247,166,0,.35);color:#f3d08a;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.5}
#snp .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
#snp input:not([type=checkbox]){height:34px;background:#0b0b0d;border:1px solid #2a2c32;border-radius:8px;color:var(--tx);padding:0 10px;font:inherit;font-size:13px;min-width:0}
#snp .row input{flex:1 1 180px}
#snp .btn{height:34px;border-radius:8px;border:0;background:var(--gr);color:#04140c;font-weight:700;font-size:13px;padding:0 12px;cursor:pointer;white-space:nowrap}
#snp .btn.ghost{background:transparent;color:var(--tx);border:1px solid #2f3138}
#snp .btn.sm{height:26px;font-size:12px;padding:0 8px}
#snp .btn[disabled]{opacity:.45;cursor:not-allowed}
#snp .btn.big{height:44px;font-size:15px;padding:0 20px}
#snp .btn.stop{background:var(--rd);color:#fff}
#snp .run{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
#snp .kv{display:flex;align-items:center;gap:10px;margin:6px 0;font-size:13px;flex-wrap:wrap}
#snp .kv span{color:var(--mt);width:70px}
#snp .mono{font-family:ui-monospace,Menlo,monospace;font-size:12px;word-break:break-all}
#snp .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
#snp .fld{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mt)}
#snp .fld.wide{grid-column:1/-1}
#snp .fld.cbx{flex-direction:row;align-items:center;gap:8px;color:var(--tx);font-size:13px}
#snp .tb{width:100%;border-collapse:collapse;font-size:13px}
#snp .tb th{text-align:left;color:var(--mt);font-weight:500;padding:6px;border-bottom:1px solid #23242a}
#snp .tb td{padding:6px;border-bottom:1px solid #1b1c21}
#snp .tb a{color:var(--tx);text-decoration:none}
#snp .feed{max-height:320px;overflow:auto;font-size:12.5px}
#snp .fd{padding:4px 0;border-bottom:1px solid #1b1c21;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#snp .fd a{color:var(--tx);text-decoration:none}
#snp .up{color:var(--gr)}#snp .dn{color:var(--rd)}`;

  // монтирование
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  VIEWS.sniper = "v-sniper";
  const sec = $("v-sniper");
  sec.addEventListener("click", (e) => {
    const b = e.target.closest("[data-z]"); if (b) { e.preventDefault(); act(b.dataset.z, b); }
  });
  sec.addEventListener("change", (e) => {
    const k = e.target.dataset.c; if (!k) return;
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.type === "number" ? Math.max(0, parseFloat(e.target.value) || 0) : e.target.value;
    Z.cfg[k] = v; jset(LS.cfg, Z.cfg);
  });
  sec.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "zP1") act(jget(LS.key, null) ? "unlock" : "create"); });
  // не перерисовывать, пока пользователь печатает в поле
  const origRender = render;
  render = function () { const a = document.activeElement; if (a && sec.contains(a) && a.tagName === "INPUT") return; origRender(); };
  new MutationObserver(() => { if (!sec.hidden) { connect(); render(); } }).observe(sec, { attributes: true, attributeFilter: ["hidden"] });
  addEventListener("beforeunload", (e) => { if (Z.on || Z.pos.length) { e.preventDefault(); e.returnValue = ""; } });
  if (location.hash === "#sniper") setView("sniper");
  Z.t = { withFee, ppTx }; // для проверки из консоли
  window.KageSniper = Z;
})();

// Инструкция Kage: кнопка «Гайд» в шапке + окно с разделами на языке интерфейса (window.RT_LANG из i18n.js).
// Текст уже на нужном языке, поэтому окно помечено data-notr — переводчик i18n.js его не трогает.
(() => {
  const BTN = { ru: "Гайд", en: "Guide", lv: "Ceļvedis", es: "Guía", zh: "指南" };
  const G = {};

  G.ru = `
<h2>Как пользоваться Kage</h2>
<p class="lead">Kage — терминал для поиска свежих мемкоинов Solana с pump.fun: что только что запустили, что вот-вот выйдет на биржу, что уже вышло и что сейчас в топе. Здесь же можно проверить токен и купить или продать его из своего кошелька.</p>
<div class="warn">Важно: в обычном режиме Kage ничего не покупает сам — каждую сделку вы подтверждаете в кошельке. Автоматически покупает только <b>🎯 Снайпер</b>, и только когда вы его включили. Большинство мемкоинов обнуляются — вкладывайте только то, что готовы потерять. Это не финансовый совет.</div>

<h3>1. Колонки</h3>
<ul>
<li><b>Горячие</b> — токены с самым большим ростом активности за 1ч / 6ч / 24ч.</li>
<li><b>Новые токены</b> — только что созданные на pump.fun. Самые ранние и самые рискованные.</li>
<li><b>Скоро будет заполнен</b> — у токена заполнена «кривая» на 30–99%. На 100% он выходит на биржу PumpSwap.</li>
<li><b>Лаунч состоялся</b> — уже вышли на биржу за последние сутки.</li>
<li>Фильтры <b>P1</b> — все, <b>P2</b> — только с соцсетями (X, сайт, Telegram), <b>P3</b> — только с капитализацией от $10K. Поиск — по названию или адресу.</li>
</ul>

<h3>2. Значки на карточке</h3>
<p>Цвет: <span class="c g">зелёный</span> — хорошо, <span class="c a">жёлтый</span> — осторожно, <span class="c r">красный</span> — опасно. Наведите на значок — будет подсказка.</p>
<table>
<tr><td>👥 %</td><td>Доля топ-10 держателей (без пулов). Больше 30% — риск, больше 50% — несколько кошельков могут обрушить цену.</td></tr>
<tr><td>🎩 %</td><td>Сколько держит создатель (dev). Ниже 5% — нормально. Жёлтый при многих его токенах — серийный запускатель.</td></tr>
<tr><td>👁 %</td><td>Доля инсайдеров — связанных между собой кошельков. Чем выше, тем вероятнее сговор.</td></tr>
<tr><td>👤</td><td>Число держателей. Меньше 30 — почти никого нет.</td></tr>
<tr><td>🎯 %</td><td>Заполнение кривой pump.fun. 100% — токен уже на бирже.</td></tr>
<tr><td>↗ 1ч</td><td>Изменение цены за час (в подсказке — за 5 минут).</td></tr>
<tr><td>DS</td><td>Создатели заплатили за профиль/бусты на DexScreener. Значит, вкладываются в продвижение — но это не гарантия.</td></tr>
<tr><td>⚠ N</td><td>Риски по RugCheck: например, создатель может выпускать новые токены или заморозить ваши. Красный ⚠ — серьёзный повод не покупать.</td></tr>
<tr><td>MC / V / TX</td><td>Капитализация, оборот и число сделок за 24 часа.</td></tr>
</table>

<h3>3. Страница токена</h3>
<p>Нажмите на логотип или название. Там: график, держатели (кто сколько держит), последние сделки, аудит, блок разработчика, пул и ссылки — pump.fun, DexScreener, карта пузырей (связи между кошельками), RugCheck, Solscan, поиск в X.</p>

<h3>4. Покупка и продажа</h3>
<ol>
<li>Нажмите <b>«Подключить кошелёк»</b>: Phantom, Solflare или Backpack. Сайт видит только адрес, ключи остаются у вас. На телефоне открывайте сайт во встроенном браузере кошелька.</li>
<li><b>⚡ Быстрая покупка</b>: сумма задаётся в шапке (например 0.01 SOL). Нажали ⚡ на карточке — сразу окно подтверждения в кошельке.</li>
<li><b>«Купить»</b> на странице токена — с выбором суммы и проскальзывания. Смотрите «Влияние на цену»: если больше 5%, ликвидности мало — уменьшите сумму.</li>
<li><b>«Продать»</b> — 25 / 50 / 75 / 100% того, что лежит в кошельке.</li>
<li>Комиссии: сеть Solana + приоритет до 0,002 SOL и комиссия Kage 0,75% от сделки.</li>
</ol>

<h3>🎯 Снайпер</h3>
<p>Снайпер ловит новые токены в момент создания на pump.fun и сам покупает те, что прошли ваши фильтры, а потом сам продаёт по правилам.</p>
<ol>
<li><b>Торговый кошелёк.</b> На вкладке «🎯 Снайпер» придумайте пароль и создайте отдельный кошелёк. Ключ шифруется паролем и хранится только в вашем браузере. Сразу нажмите «Экспорт ключа» и сохраните его — без пароля и ключа доступ к деньгам пропадёт.</li>
<li><b>Пополнение.</b> Отправьте на адрес торгового кошелька небольшую сумму, например 0,1–0,3 SOL. Не держите там больше, чем готовы потерять.</li>
<li><b>Фильтры.</b> Сумма покупки; сколько своих токенов купил создатель (слишком много — он может их сбросить); только с соцсетями; пропуск серийных создателей; стоп-слова; лимиты позиций и покупок в час.</li>
<li><b>Выход.</b> Тейк-профит 1 (например, при ×2 продать 50%), тейк-профит 2 (при ×4 продать остаток), стоп-лосс (например −35%) и продажа по времени (через 10 минут). Можно продать вручную кнопкой «Продать».</li>
<li><b>Запуск.</b> Нажмите «▶ Запустить снайпер». Работает, пока открыта вкладка: держите её открытой и видимой, лучше в отдельном окне. Лента внизу показывает каждый новый токен и почему его пропустили или купили.</li>
<li><b>Вывод.</b> «Вывести всё» переводит SOL обратно на ваш основной кошелёк.</li>
</ol>
<p>Комиссии снайпера: PumpPortal ~0,5%, Kage 0,75%, сеть и приоритет. Честно: большинство только что созданных токенов умирают в первые минуты, профессиональные снайперы быстрее нас на доли секунды. Начните с 0,01 SOL на сделку и смотрите на «Итог по закрытым сделкам», а не на отдельные удачи.</p>

<h3>5. Как пытаться заработать — с холодной головой</h3>
<p>Гарантированного «фарма» SOL не бывает. Но есть правила, которые отсеивают большую часть мусора и спасают депозит:</p>
<ul class="check">
<li>Перед покупкой: 👥 топ-10 ниже 30%, 🎩 создатель ниже 5%, 👁 инсайдеров мало, нет красного ⚠, есть соцсети (фильтр P2).</li>
<li>Смотрите динамику: растут держатели и сделки — интерес живой. Много сделок, но держателей не прибавляется — похоже на накрутку.</li>
<li>Откройте «Сделки»: если создатель или крупный держатель начал продавать — не заходите, а если уже внутри — выходите.</li>
<li>Размер: одна сделка — не больше 1–2% вашего депозита. Десять мелких попыток лучше одной крупной.</li>
<li>Фиксируйте прибыль частями: при x2 продайте 50% — вы вернули вложенное, остальное «бесплатное».</li>
<li>Не догоняйте свечи +300–500%: чаще всего вы покупаете у тех, кто зашёл раньше.</li>
<li>Токены на 80–99% кривой могут дать рывок при выходе на биржу, но сразу после него часто идёт слив.</li>
<li>Ведите учёт: сколько вложили, сколько вывели. Если за неделю в минусе — остановитесь и пересмотрите правила.</li>
</ul>

<h3>6. Риски</h3>
<p>90%+ мемкоинов теряют почти всю цену. Бывают «rug pull» — создатель забирает ликвидность. Значки показывают признаки, а не гарантии: хороший аудит не значит, что цена вырастет. Не используйте заёмные деньги и не держите на торговом кошельке больше, чем готовы потерять.</p>`;

  G.en = `
<h2>How to use Kage</h2>
<p class="lead">Kage is a terminal for finding fresh Solana memecoins from pump.fun: what just launched, what is about to graduate to a DEX, what already did, and what is trending. You can check a token right here and buy or sell it from your own wallet.</p>
<div class="warn">Important: in normal mode Kage never buys on its own — you confirm every trade in your wallet. Only the <b>🎯 Sniper</b> buys automatically, and only when you turn it on. Most memecoins go to zero — only use money you can afford to lose. This is not financial advice.</div>

<h3>1. Columns</h3>
<ul>
<li><b>Hot</b> — tokens with the biggest activity growth over 1h / 6h / 24h.</li>
<li><b>New tokens</b> — just created on pump.fun. The earliest and the riskiest.</li>
<li><b>About to graduate</b> — the token's bonding curve is 30–99% full. At 100% it lists on the PumpSwap DEX.</li>
<li><b>Graduated</b> — listed on the DEX within the last 24 hours.</li>
<li>Filters: <b>P1</b> — all, <b>P2</b> — only with socials (X, website, Telegram), <b>P3</b> — only with market cap from $10K. Search by name or address.</li>
</ul>

<h3>2. Card badges</h3>
<p>Color: <span class="c g">green</span> — good, <span class="c a">yellow</span> — caution, <span class="c r">red</span> — danger. Hover a badge for a hint.</p>
<table>
<tr><td>👥 %</td><td>Top-10 holders share (excluding pools). Above 30% is a risk, above 50% means a few wallets can crash the price.</td></tr>
<tr><td>🎩 %</td><td>How much the creator (dev) holds. Below 5% is fine. Yellow with many tokens created — a serial launcher.</td></tr>
<tr><td>👁 %</td><td>Insiders share — wallets linked to each other. The higher, the more likely a coordinated dump.</td></tr>
<tr><td>👤</td><td>Number of holders. Under 30 — almost nobody is in.</td></tr>
<tr><td>🎯 %</td><td>pump.fun bonding curve progress. 100% — already on a DEX.</td></tr>
<tr><td>↗ 1h</td><td>Price change over the hour (the hint shows 5 minutes).</td></tr>
<tr><td>DS</td><td>Creators paid for a DexScreener profile/boosts. They invest in promotion — not a guarantee.</td></tr>
<tr><td>⚠ N</td><td>RugCheck risks, e.g. the creator can mint new tokens or freeze yours. A red ⚠ is a strong reason not to buy.</td></tr>
<tr><td>MC / V / TX</td><td>Market cap, volume and trade count over 24 hours.</td></tr>
</table>

<h3>3. Token page</h3>
<p>Click the logo or name. You get the chart, holders (who holds how much), latest trades, audit, developer box, pool and links — pump.fun, DexScreener, bubble map (links between wallets), RugCheck, Solscan, search on X.</p>

<h3>4. Buying and selling</h3>
<ol>
<li>Press <b>Connect wallet</b>: Phantom, Solflare or Backpack. The site only sees your address; keys stay with you. On a phone, open the site in your wallet's built-in browser.</li>
<li><b>⚡ Quick buy</b>: set the amount in the header (e.g. 0.01 SOL). Press ⚡ on a card — the wallet confirmation opens right away.</li>
<li><b>Buy</b> on the token page — choose amount and slippage. Watch "Price impact": above 5% means low liquidity — reduce the amount.</li>
<li><b>Sell</b> — 25 / 50 / 75 / 100% of what you hold.</li>
<li>Fees: Solana network + priority up to 0.002 SOL, and a 0.75% Kage fee per trade.</li>
</ol>

<h3>🎯 Sniper</h3>
<p>The sniper catches new tokens the moment they are created on pump.fun, buys the ones that pass your filters, and then sells them by your rules.</p>
<ol>
<li><b>Trading wallet.</b> On the "🎯 Sniper" tab, choose a password and create a separate wallet. The key is encrypted with the password and stored only in your browser. Press "Export key" right away and save it — without the password and key, the funds are lost.</li>
<li><b>Funding.</b> Send a small amount to the trading wallet address, e.g. 0.1–0.3 SOL. Never keep more there than you can afford to lose.</li>
<li><b>Filters.</b> Buy amount; how much of their own token the creator bought (too much — they may dump); only with socials; skip serial creators; stop words; position and buys-per-hour limits.</li>
<li><b>Exit.</b> Take profit 1 (e.g. at 2x sell 50%), take profit 2 (at 4x sell the rest), stop loss (e.g. −35%) and a time exit (after 10 minutes). You can also sell manually with "Sell".</li>
<li><b>Start.</b> Press "▶ Start sniper". It works while the tab is open: keep it open and visible, ideally in a separate window. The feed shows every new token and why it was skipped or bought.</li>
<li><b>Withdraw.</b> "Withdraw all" sends SOL back to your main wallet.</li>
</ol>
<p>Sniper fees: PumpPortal ~0.5%, Kage 0.75%, network and priority. Honestly: most freshly created tokens die within minutes, and professional snipers are faster by fractions of a second. Start with 0.01 SOL per trade and watch the "Closed trades total", not individual wins.</p>

<h3>5. How to try to profit — with a cool head</h3>
<p>There is no guaranteed way to "farm" SOL. But some rules filter out most of the junk and protect your bankroll:</p>
<ul class="check">
<li>Before buying: 👥 top-10 below 30%, 🎩 creator below 5%, 👁 few insiders, no red ⚠, has socials (P2 filter).</li>
<li>Watch the trend: holders and trades growing — real interest. Many trades but holders not growing — likely wash trading.</li>
<li>Open "Trades": if the creator or a large holder starts selling — don't enter, and if you're in — get out.</li>
<li>Size: one trade — no more than 1–2% of your bankroll. Ten small attempts beat one big one.</li>
<li>Take profit in parts: at 2x sell 50% — you got your stake back, the rest is "free".</li>
<li>Don't chase +300–500% candles: you are usually buying from those who got in earlier.</li>
<li>Tokens at 80–99% of the curve can pump on graduation, but a dump often follows right after.</li>
<li>Keep records: how much in, how much out. If you're down for the week — stop and revisit your rules.</li>
</ul>

<h3>6. Risks</h3>
<p>90%+ of memecoins lose almost all their value. Rug pulls happen — the creator pulls the liquidity. Badges show signals, not guarantees: a clean audit doesn't mean the price will go up. Never trade with borrowed money and don't keep more on your trading wallet than you can afford to lose.</p>`;

  G.lv = `
<h2>Kā lietot Kage</h2>
<p class="lead">Kage ir terminālis jaunu Solana mēmu monētu meklēšanai no pump.fun: kas tikko palaists, kas drīz nonāks biržā, kas jau nonācis un kas šobrīd ir populārs. Šeit pat var pārbaudīt žetonu un nopirkt vai pārdot to no sava maka.</p>
<div class="warn">Svarīgi: parastajā režīmā Kage pats neko nepērk — katru darījumu jūs apstiprināt makā. Automātiski pērk tikai <b>🎯 Snaiperis</b>, un tikai tad, kad to ieslēdzat. Lielākā daļa mēmu monētu zaudē visu vērtību — ieguldiet tikai to, ko esat gatavs zaudēt. Tas nav finanšu padoms.</div>

<h3>1. Kolonnas</h3>
<ul>
<li><b>Karstie</b> — žetoni ar lielāko aktivitātes pieaugumu 1h / 6h / 24h laikā.</li>
<li><b>Jauni žetoni</b> — tikko izveidoti pump.fun. Agrākie un riskantākie.</li>
<li><b>Drīz aizpildīts</b> — žetona «līkne» aizpildīta par 30–99%. Pie 100% tas nonāk PumpSwap biržā.</li>
<li><b>Palaists</b> — biržā nonākuši pēdējo 24 stundu laikā.</li>
<li>Filtri: <b>P1</b> — visi, <b>P2</b> — tikai ar sociālajiem tīkliem (X, vietne, Telegram), <b>P3</b> — tikai ar kapitalizāciju no $10K. Meklēšana pēc nosaukuma vai adreses.</li>
</ul>

<h3>2. Zīmes kartītē</h3>
<p>Krāsa: <span class="c g">zaļa</span> — labi, <span class="c a">dzeltena</span> — uzmanīgi, <span class="c r">sarkana</span> — bīstami. Uzbrauciet ar peli uz zīmes — parādīsies paskaidrojums.</p>
<table>
<tr><td>👥 %</td><td>Top-10 turētāju daļa (bez pūliem). Virs 30% — risks, virs 50% — daži maki var nogāzt cenu.</td></tr>
<tr><td>🎩 %</td><td>Cik tur veidotājs (dev). Zem 5% — normāli. Dzeltens, ja viņam daudz žetonu — sērijveida palaidējs.</td></tr>
<tr><td>👁 %</td><td>Iekšējo personu daļa — savstarpēji saistīti maki. Jo augstāka, jo lielāka sazvērestības iespēja.</td></tr>
<tr><td>👤</td><td>Turētāju skaits. Mazāk par 30 — gandrīz neviena.</td></tr>
<tr><td>🎯 %</td><td>pump.fun līknes aizpildījums. 100% — žetons jau biržā.</td></tr>
<tr><td>↗ 1h</td><td>Cenas izmaiņa stundā (paskaidrojumā — 5 minūtēs).</td></tr>
<tr><td>DS</td><td>Veidotāji samaksāja par DexScreener profilu/bustiem. Iegulda reklāmā — bet tā nav garantija.</td></tr>
<tr><td>⚠ N</td><td>RugCheck riski, piem., veidotājs var izlaist jaunus žetonus vai iesaldēt jūsējos. Sarkans ⚠ — nopietns iemesls nepirkt.</td></tr>
<tr><td>MC / V / TX</td><td>Kapitalizācija, apgrozījums un darījumu skaits 24 stundās.</td></tr>
</table>

<h3>3. Žetona lapa</h3>
<p>Noklikšķiniet uz logo vai nosaukuma. Tur ir grafiks, turētāji (kurš cik tur), pēdējie darījumi, audits, izstrādātāja bloks, pūls un saites — pump.fun, DexScreener, burbuļu karte (saites starp makiem), RugCheck, Solscan, meklēšana X.</p>

<h3>4. Pirkšana un pārdošana</h3>
<ol>
<li>Nospiediet <b>«Pievienot maku»</b>: Phantom, Solflare vai Backpack. Vietne redz tikai adresi, atslēgas paliek pie jums. Telefonā atveriet vietni maka iebūvētajā pārlūkā.</li>
<li><b>⚡ Ātrā pirkšana</b>: summu iestata galvenē (piem., 0.01 SOL). Nospiežot ⚡ kartītē, uzreiz atveras apstiprinājums makā.</li>
<li><b>«Pirkt»</b> žetona lapā — ar summas un slīdēšanas izvēli. Skatieties «Ietekme uz cenu»: virs 5% — maza likviditāte, samaziniet summu.</li>
<li><b>«Pārdot»</b> — 25 / 50 / 75 / 100% no tā, kas ir makā.</li>
<li>Komisijas: Solana tīkls + prioritāte līdz 0,002 SOL un Kage komisija 0,75% no darījuma.</li>
</ol>

<h3>🎯 Snaiperis</h3>
<p>Snaiperis noķer jaunus žetonus to izveides brīdī pump.fun, pats nopērk tos, kas izturējuši jūsu filtrus, un pēc tam pats pārdod pēc noteikumiem.</p>
<ol>
<li><b>Tirdzniecības maks.</b> Cilnē «🎯 Snaiperis» izdomājiet paroli un izveidojiet atsevišķu maku. Atslēga tiek šifrēta ar paroli un glabājas tikai jūsu pārlūkā. Uzreiz nospiediet «Eksportēt atslēgu» un saglabājiet to — bez paroles un atslēgas piekļuve naudai tiks zaudēta.</li>
<li><b>Papildināšana.</b> Nosūtiet uz tirdzniecības maka adresi nelielu summu, piemēram, 0,1–0,3 SOL. Neturiet tur vairāk, nekā esat gatavs zaudēt.</li>
<li><b>Filtri.</b> Pirkuma summa; cik savu žetonu nopircis veidotājs (par daudz — viņš var tos izmest); tikai ar sociālajiem tīkliem; izlaist sērijveida veidotājus; aizliegtie vārdi; pozīciju un pirkumu stundā limiti.</li>
<li><b>Izeja.</b> Peļņas fiksācija 1 (piem., pie ×2 pārdot 50%), peļņas fiksācija 2 (pie ×4 pārdot atlikumu), zaudējumu ierobežojums (piem., −35%) un pārdošana pēc laika (pēc 10 minūtēm). Var pārdot arī manuāli ar pogu «Pārdot».</li>
<li><b>Palaišana.</b> Nospiediet «▶ Palaist snaiperi». Darbojas, kamēr cilne ir atvērta: turiet to atvērtu un redzamu, labāk atsevišķā logā. Plūsma rāda katru jauno žetonu un to, kāpēc tas izlaists vai nopirkts.</li>
<li><b>Izņemšana.</b> «Izņemt visu» pārskaita SOL atpakaļ uz jūsu galveno maku.</li>
</ol>
<p>Snaipera komisijas: PumpPortal ~0,5%, Kage 0,75%, tīkls un prioritāte. Godīgi: lielākā daļa tikko izveidoto žetonu mirst pirmajās minūtēs, un profesionālie snaiperi ir ātrāki par sekundes daļām. Sāciet ar 0,01 SOL darījumā un skatieties uz «Slēgto darījumu rezultātu», nevis atsevišķām veiksmēm.</p>

<h3>5. Kā mēģināt nopelnīt — ar vēsu galvu</h3>
<p>Garantētas SOL «fermas» nav. Bet ir noteikumi, kas atsijā lielāko daļu atkritumu un pasargā depozītu:</p>
<ul class="check">
<li>Pirms pirkuma: 👥 top-10 zem 30%, 🎩 veidotājs zem 5%, 👁 maz iekšējo personu, nav sarkanā ⚠, ir sociālie tīkli (filtrs P2).</li>
<li>Skatieties dinamiku: aug turētāji un darījumi — interese ir īsta. Daudz darījumu, bet turētāju nepieaug — līdzīgi mākslīgai uzpūšanai.</li>
<li>Atveriet «Darījumi»: ja veidotājs vai liels turētājs sāk pārdot — neieejiet, bet ja jau esat iekšā — izejiet.</li>
<li>Apjoms: viens darījums — ne vairāk kā 1–2% no depozīta. Desmit mazi mēģinājumi ir labāk nekā viens liels.</li>
<li>Fiksējiet peļņu pa daļām: pie x2 pārdodiet 50% — ieguldījums atgūts, pārējais ir «bezmaksas».</li>
<li>Nedzenieties pakaļ +300–500% svecēm: visbiežāk jūs pērkat no tiem, kas ienāca agrāk.</li>
<li>Žetoni ar 80–99% līkni var strauji kāpt, nonākot biržā, bet tūlīt pēc tam bieži seko kritums.</li>
<li>Veiciet uzskaiti: cik ieguldīts, cik izņemts. Ja nedēļā esat mīnusos — apstājieties un pārskatiet noteikumus.</li>
</ul>

<h3>6. Riski</h3>
<p>90%+ mēmu monētu zaudē gandrīz visu vērtību. Notiek «rug pull» — veidotājs izņem likviditāti. Zīmes rāda pazīmes, nevis garantijas: labs audits nenozīmē, ka cena celsies. Neizmantojiet aizņemtu naudu un neturiet tirdzniecības makā vairāk, nekā esat gatavs zaudēt.</p>`;

  G.es = `
<h2>Cómo usar Kage</h2>
<p class="lead">Kage es una terminal para encontrar memecoins nuevas de Solana en pump.fun: lo que acaba de lanzarse, lo que está a punto de graduarse a un DEX, lo que ya se graduó y lo que está en tendencia. Aquí mismo puedes revisar un token y comprarlo o venderlo desde tu billetera.</p>
<div class="warn">Importante: en modo normal Kage nunca compra por sí solo; cada operación la confirmas en tu billetera. Solo el <b>🎯 Sniper</b> compra automáticamente, y solo cuando lo activas. La mayoría de las memecoins se van a cero: usa solo dinero que puedas perder. Esto no es asesoría financiera.</div>

<h3>1. Columnas</h3>
<ul>
<li><b>Populares</b> — tokens con mayor crecimiento de actividad en 1h / 6h / 24h.</li>
<li><b>Tokens nuevos</b> — recién creados en pump.fun. Los más tempranos y los más arriesgados.</li>
<li><b>A punto de graduarse</b> — la curva del token está llena al 30–99%. Al 100% cotiza en el DEX PumpSwap.</li>
<li><b>Graduados</b> — listados en el DEX en las últimas 24 horas.</li>
<li>Filtros: <b>P1</b> — todos, <b>P2</b> — solo con redes (X, web, Telegram), <b>P3</b> — solo con capitalización desde $10K. Búsqueda por nombre o dirección.</li>
</ul>

<h3>2. Insignias de la tarjeta</h3>
<p>Color: <span class="c g">verde</span> — bien, <span class="c a">amarillo</span> — cuidado, <span class="c r">rojo</span> — peligro. Pasa el cursor sobre una insignia para ver la ayuda.</p>
<table>
<tr><td>👥 %</td><td>Porcentaje del top-10 (sin pools). Más del 30% es riesgo; más del 50%, unas pocas billeteras pueden hundir el precio.</td></tr>
<tr><td>🎩 %</td><td>Cuánto tiene el creador (dev). Menos del 5% es normal. Amarillo con muchos tokens creados: lanzador en serie.</td></tr>
<tr><td>👁 %</td><td>Porcentaje de insiders: billeteras vinculadas entre sí. Cuanto más alto, más probable una venta coordinada.</td></tr>
<tr><td>👤</td><td>Número de holders. Menos de 30: casi nadie dentro.</td></tr>
<tr><td>🎯 %</td><td>Progreso de la curva de pump.fun. 100%: ya está en un DEX.</td></tr>
<tr><td>↗ 1h</td><td>Cambio de precio en la hora (la ayuda muestra 5 minutos).</td></tr>
<tr><td>DS</td><td>Los creadores pagaron perfil/boosts en DexScreener. Invierten en promoción, pero no es garantía.</td></tr>
<tr><td>⚠ N</td><td>Riesgos de RugCheck: p. ej., el creador puede emitir más tokens o congelar los tuyos. Un ⚠ rojo es motivo serio para no comprar.</td></tr>
<tr><td>MC / V / TX</td><td>Capitalización, volumen y número de operaciones en 24 horas.</td></tr>
</table>

<h3>3. Página del token</h3>
<p>Haz clic en el logo o el nombre. Verás el gráfico, holders (quién tiene cuánto), últimas operaciones, auditoría, bloque del desarrollador, pool y enlaces: pump.fun, DexScreener, mapa de burbujas (vínculos entre billeteras), RugCheck, Solscan, búsqueda en X.</p>

<h3>4. Comprar y vender</h3>
<ol>
<li>Pulsa <b>Conectar billetera</b>: Phantom, Solflare o Backpack. El sitio solo ve tu dirección; las claves son tuyas. En el móvil, abre el sitio en el navegador integrado de la billetera.</li>
<li><b>⚡ Compra rápida</b>: fija el monto en la cabecera (p. ej. 0.01 SOL). Pulsa ⚡ en una tarjeta y se abre la confirmación en la billetera.</li>
<li><b>Comprar</b> en la página del token: elige monto y deslizamiento. Mira "Impacto en el precio": más del 5% significa poca liquidez; reduce el monto.</li>
<li><b>Vender</b>: 25 / 50 / 75 / 100% de lo que tienes.</li>
<li>Comisiones: red Solana + prioridad hasta 0,002 SOL y comisión Kage del 0,75% por operación.</li>
</ol>

<h3>🎯 Sniper</h3>
<p>El sniper detecta tokens nuevos en el momento en que se crean en pump.fun, compra los que pasan tus filtros y luego los vende según tus reglas.</p>
<ol>
<li><b>Billetera de trading.</b> En la pestaña «🎯 Sniper», elige una contraseña y crea una billetera aparte. La clave se cifra con la contraseña y se guarda solo en tu navegador. Pulsa «Exportar clave» enseguida y guárdala: sin contraseña ni clave, pierdes el acceso al dinero.</li>
<li><b>Recarga.</b> Envía una cantidad pequeña a la dirección de la billetera de trading, p. ej. 0,1–0,3 SOL. No guardes ahí más de lo que puedas perder.</li>
<li><b>Filtros.</b> Monto de compra; cuánto de su propio token compró el creador (demasiado: puede venderlo de golpe); solo con redes; omitir creadores en serie; palabras prohibidas; límites de posiciones y compras por hora.</li>
<li><b>Salida.</b> Take profit 1 (p. ej. a 2x vender 50%), take profit 2 (a 4x vender el resto), stop loss (p. ej. −35%) y salida por tiempo (a los 10 minutos). También puedes vender a mano con «Vender».</li>
<li><b>Inicio.</b> Pulsa «▶ Iniciar sniper». Funciona mientras la pestaña esté abierta: mantenla abierta y visible, mejor en una ventana aparte. El feed muestra cada token nuevo y por qué se omitió o se compró.</li>
<li><b>Retiro.</b> «Retirar todo» envía el SOL de vuelta a tu billetera principal.</li>
</ol>
<p>Comisiones del sniper: PumpPortal ~0,5%, Kage 0,75%, red y prioridad. Con honestidad: la mayoría de los tokens recién creados mueren en minutos, y los snipers profesionales son más rápidos por fracciones de segundo. Empieza con 0,01 SOL por operación y mira el «Total de operaciones cerradas», no los aciertos sueltos.</p>

<h3>5. Cómo intentar ganar, con la cabeza fría</h3>
<p>No existe una forma garantizada de "farmear" SOL. Pero hay reglas que filtran la mayor parte de la basura y protegen tu capital:</p>
<ul class="check">
<li>Antes de comprar: 👥 top-10 por debajo del 30%, 🎩 creador por debajo del 5%, 👁 pocos insiders, sin ⚠ rojo, con redes (filtro P2).</li>
<li>Mira la tendencia: crecen holders y operaciones, hay interés real. Muchas operaciones pero holders estancados: probable volumen falso.</li>
<li>Abre "Operaciones": si el creador o un gran holder empieza a vender, no entres; y si ya estás dentro, sal.</li>
<li>Tamaño: una operación, no más del 1–2% de tu capital. Diez intentos pequeños son mejores que uno grande.</li>
<li>Toma ganancias por partes: a 2x vende el 50%; recuperas lo invertido y el resto es "gratis".</li>
<li>No persigas velas de +300–500%: normalmente compras a quienes entraron antes.</li>
<li>Los tokens al 80–99% de la curva pueden subir al graduarse, pero justo después suele venir una caída.</li>
<li>Lleva registro: cuánto entra y cuánto sale. Si vas en pérdida en la semana, para y revisa tus reglas.</li>
</ul>

<h3>6. Riesgos</h3>
<p>Más del 90% de las memecoins pierden casi todo su valor. Hay rug pulls: el creador retira la liquidez. Las insignias muestran señales, no garantías: una auditoría limpia no significa que el precio vaya a subir. Nunca operes con dinero prestado ni guardes en tu billetera de trading más de lo que puedes perder.</p>`;

  G.zh = `
<h2>如何使用 Kage</h2>
<p class="lead">Kage 是一个寻找 pump.fun 上新 Solana Meme 币的终端：刚刚发射的、即将上线 DEX 的、已经上线的以及正在热门的代币。你可以在这里直接查看代币，并用自己的钱包买入或卖出。</p>
<div class="warn">重要：在普通模式下 Kage 不会自动买入，每笔交易都需要你在钱包中确认。只有你开启 <b>🎯 狙击</b> 后，它才会自动买入。大多数 Meme 币最终归零——只投入你能承受损失的资金。本内容不构成投资建议。</div>

<h3>1. 列表</h3>
<ul>
<li><b>热门</b> — 1 小时 / 6 小时 / 24 小时内活跃度增长最快的代币。</li>
<li><b>新币</b> — 刚在 pump.fun 创建。最早，也最危险。</li>
<li><b>即将毕业</b> — 代币的联合曲线已完成 30–99%。达到 100% 后上线 PumpSwap DEX。</li>
<li><b>已上线</b> — 过去 24 小时内上线 DEX 的代币。</li>
<li>筛选：<b>P1</b> — 全部，<b>P2</b> — 仅限有社交媒体（X、网站、Telegram），<b>P3</b> — 仅限市值 $10K 以上。可按名称或地址搜索。</li>
</ul>

<h3>2. 卡片标记</h3>
<p>颜色：<span class="c g">绿色</span> — 良好，<span class="c a">黄色</span> — 注意，<span class="c r">红色</span> — 危险。鼠标悬停可查看说明。</p>
<table>
<tr><td>👥 %</td><td>前 10 持有者占比（不含池子）。超过 30% 有风险，超过 50% 意味着少数钱包就能砸盘。</td></tr>
<tr><td>🎩 %</td><td>创建者（dev）持有量。低于 5% 正常。黄色且发币很多 — 连续发币者。</td></tr>
<tr><td>👁 %</td><td>内部人员占比 — 相互关联的钱包。越高，越可能联合抛售。</td></tr>
<tr><td>👤</td><td>持有者数量。少于 30 — 几乎没人参与。</td></tr>
<tr><td>🎯 %</td><td>pump.fun 曲线进度。100% — 已上线 DEX。</td></tr>
<tr><td>↗ 1h</td><td>1 小时价格变化（提示中显示 5 分钟变化）。</td></tr>
<tr><td>DS</td><td>创建者在 DexScreener 付费购买了资料/加速。说明在投入推广，但不是保证。</td></tr>
<tr><td>⚠ N</td><td>RugCheck 风险，例如创建者可增发代币或冻结你的代币。红色 ⚠ 是不买入的重要理由。</td></tr>
<tr><td>MC / V / TX</td><td>24 小时内的市值、成交额和交易笔数。</td></tr>
</table>

<h3>3. 代币页面</h3>
<p>点击代币图标或名称。页面包含：图表、持有者（谁持有多少）、最新交易、审计、开发者信息、池子和链接 — pump.fun、DexScreener、气泡图（钱包之间的关联）、RugCheck、Solscan、在 X 搜索。</p>

<h3>4. 买入和卖出</h3>
<ol>
<li>点击<b>连接钱包</b>：Phantom、Solflare 或 Backpack。网站只能看到你的地址，私钥始终在你手中。手机上请在钱包内置浏览器中打开网站。</li>
<li><b>⚡ 快速买入</b>：在顶部设置金额（例如 0.01 SOL）。点击卡片上的 ⚡，钱包确认窗口立即弹出。</li>
<li>代币页面的<b>买入</b> — 可选择金额和滑点。注意“价格影响”：超过 5% 说明流动性不足，请减少金额。</li>
<li><b>卖出</b> — 卖出钱包中持有量的 25% / 50% / 75% / 100%。</li>
<li>费用：Solana 网络费 + 优先费（最多 0.002 SOL），以及每笔交易 0.75% 的 Kage 手续费。</li>
</ol>

<h3>🎯 狙击</h3>
<p>狙击器会在 pump.fun 上新币创建的瞬间捕获它们，自动买入通过你筛选条件的代币，然后按你的规则自动卖出。</p>
<ol>
<li><b>交易钱包。</b>在“🎯 狙击”标签页设置密码并创建一个单独的钱包。私钥用密码加密，只保存在你的浏览器中。请立即点击“导出私钥”并妥善保存——没有密码和私钥将无法取回资金。</li>
<li><b>充值。</b>向交易钱包地址转入少量资金，例如 0.1–0.3 SOL。不要存放超过你能承受损失的金额。</li>
<li><b>筛选。</b>买入金额；创建者买了多少自己的代币（太多可能会抛售）；仅限有社交媒体；跳过连续发币者；屏蔽词；持仓数量和每小时买入上限。</li>
<li><b>退出。</b>止盈 1（例如 2 倍时卖出 50%），止盈 2（4 倍时卖出剩余），止损（例如 −35%）以及按时间卖出（10 分钟后）。也可以点击“卖出”手动卖出。</li>
<li><b>启动。</b>点击“▶ 启动狙击”。仅在标签页打开时运行：请保持打开且可见，最好放在单独的窗口。数据流会显示每个新币以及跳过或买入的原因。</li>
<li><b>提取。</b>“全部提取”会把 SOL 转回你的主钱包。</li>
</ol>
<p>狙击费用：PumpPortal 约 0.5%，Kage 0.75%，以及网络费和优先费。坦白说：大多数新创建的代币在几分钟内就会死掉，专业狙击手比我们快零点几秒。建议从每笔 0.01 SOL 开始，关注“已平仓总盈亏”，而不是个别的成功。</p>

<h3>5. 如何尝试盈利 — 保持冷静</h3>
<p>不存在稳赚的 SOL “挖矿”方法。但以下规则能过滤掉大部分垃圾币并保护本金：</p>
<ul class="check">
<li>买入前：👥 前 10 低于 30%，🎩 创建者低于 5%，👁 内部人员少，没有红色 ⚠，有社交媒体（P2 筛选）。</li>
<li>观察趋势：持有者和交易数都在增长 — 说明有真实兴趣。交易很多但持有者不增加 — 可能是刷量。</li>
<li>打开“交易”：如果创建者或大户开始卖出 — 不要进场；如果已持有 — 尽快离场。</li>
<li>仓位：单笔交易不超过本金的 1–2%。十次小尝试胜过一次大赌注。</li>
<li>分批止盈：翻倍时卖出 50%，收回本金，剩下的就是“免费”的。</li>
<li>不要追 +300–500% 的大阳线：你通常是在接早进场者的盘。</li>
<li>曲线进度 80–99% 的代币上线时可能拉升，但之后常常紧接着砸盘。</li>
<li>做好记录：投入多少，取出多少。如果一周下来亏损 — 停下来，重新审视你的规则。</li>
</ul>

<h3>6. 风险</h3>
<p>90% 以上的 Meme 币会损失几乎全部价值。会有 “rug pull” — 创建者撤走流动性。标记只代表信号而非保证：审计干净并不意味着价格会上涨。切勿使用借来的钱交易，交易钱包中不要存放超过你能承受损失的资金。</p>`;

  const css = `
#gdOv{position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:70;display:flex;align-items:flex-start;justify-content:center;padding:4vh 12px;overflow:auto}
#gdOv[hidden]{display:none}
#gd{position:relative;width:min(760px,100%);background:#111215;border:1px solid #26272d;border-radius:14px;padding:22px 24px 26px;color:#d9dbe0;font-size:14px;line-height:1.55}
#gd h2{margin:0 36px 8px 0;font-size:22px;color:#fff}
#gd h3{margin:22px 0 8px;font-size:16px;color:#fff}
#gd .lead{color:#b9bcc4}
#gd .warn{background:rgba(247,166,0,.1);border:1px solid rgba(247,166,0,.35);color:#f3d08a;border-radius:10px;padding:10px 12px;margin:12px 0}
#gd ul,#gd ol{padding-left:20px;margin:6px 0}
#gd li{margin:5px 0}
#gd ul.check{list-style:none;padding-left:0}
#gd ul.check li{padding-left:24px;position:relative}
#gd ul.check li:before{content:"✓";position:absolute;left:4px;color:#22c55e;font-weight:700}
#gd table{width:100%;border-collapse:collapse;margin:8px 0}
#gd td{border-top:1px solid #23242a;padding:7px 8px;vertical-align:top}
#gd td:first-child{white-space:nowrap;font-weight:700;color:#fff;width:92px}
#gd .c{padding:1px 7px;border-radius:6px;font-weight:600}
#gd .c.g{background:rgba(34,197,94,.15);color:#4ade80}
#gd .c.a{background:rgba(247,166,0,.15);color:#fbbf24}
#gd .c.r{background:rgba(239,68,68,.15);color:#f87171}
#gd .gx{position:absolute;top:14px;right:16px;background:none;border:0;color:#8b8f98;font-size:26px;cursor:pointer;line-height:1}
#gdBtn{height:32px;border-radius:8px;background:transparent;border:1px solid #2f3138;color:inherit;font:inherit;font-size:12.5px;font-weight:700;padding:0 10px;cursor:pointer;white-space:nowrap}
#gdBtn:hover{border-color:#4a4d57}
@media (max-width:720px){#gd{padding:18px 16px 22px;font-size:13.5px}#gd td:first-child{width:70px}#gdBtn{height:30px;padding:0 8px}}`;

  const open = () => {
    let ov = document.getElementById("gdOv");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "gdOv"; ov.dataset.notr = "1";
      ov.innerHTML = `<div id="gd" role="dialog" aria-modal="true"><button class="gx" type="button" aria-label="×">×</button><div id="gdBody"></div></div>`;
      ov.addEventListener("click", (e) => { if (e.target === ov || e.target.closest(".gx")) ov.hidden = true; });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") ov.hidden = true; });
      document.body.appendChild(ov);
    }
    document.getElementById("gdBody").innerHTML = G[window.RT_LANG] || G.en;
    ov.hidden = false;
    document.getElementById("gd").scrollIntoView({ block: "start" });
  };
  window.openGuide = open;

  document.addEventListener("DOMContentLoaded", () => {
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const qb = document.querySelector("header.top .qb");
    if (!qb) return;
    const b = document.createElement("button");
    b.id = "gdBtn"; b.type = "button"; b.dataset.notr = "1";
    b.textContent = "📖 " + (BTN[window.RT_LANG] || BTN.en);
    b.addEventListener("click", open);
    qb.parentNode.insertBefore(b, qb);
    // первый визит — показать инструкцию один раз
    try { if (!localStorage.getItem("rt_guide_seen")) { localStorage.setItem("rt_guide_seen", "1"); setTimeout(open, 1200); } } catch { /* нет хранилища */ }
  });
})();

/* ⑥ 溶液深淵：水溶液濃度、酸鹼、氧化還原 */
'use strict';
Object.assign(BT, {
  acid: { name: '酸性', c: '#ff6b6b', glyph: '酸' },
  base: { name: '鹼性', c: '#5b9dff', glyph: '鹼' },
  neu: { name: '中性', c: '#8fdc9a', glyph: '中' },
  ox: { name: '被氧化', c: '#ffb03b', glyph: '氧' },
  red: { name: '被還原', c: '#c79bff', glyph: '還' }
});

Object.assign(CONCEPT, {
  acid: { title: '酸性', lines: [
    '酸在水中解離出 H⁺，例如 HCl → H⁺ + Cl⁻。',
    '酸性溶液的 [H⁺] > [OH⁻]，25 °C 時 pH < 7，使藍色石蕊試紙變紅。',
    '判斷要看水溶液裡的離子，不能只看化學式有沒有 H 或 OH。'
  ], use: '戰鬥：擊破酸性水溶液。探索：解開酸性的障礙。' },
  base: { title: '鹼性', lines: [
    '鹼溶於水後，溶液中的 OH⁻ 增加，例如 NaOH → Na⁺ + OH⁻。',
    '鹼性溶液的 [OH⁻] > [H⁺]，25 °C 時 pH > 7，使紅色石蕊試紙變藍。',
    '氨 NH₃ 的化學式沒有 OH，但它與水反應會產生 OH⁻，水溶液呈鹼性。'
  ], use: '戰鬥：擊破鹼性水溶液。' },
  neu: { title: '中性', lines: [
    '中性溶液的 [H⁺] = [OH⁻]，25 °C 時 pH = 7，石蕊試紙不變色。',
    '中性不代表沒有離子：食鹽水含有許多 Na⁺ 和 Cl⁻，能導電，但仍是中性。',
    '糖和酒精溶於水不解離，水溶液也是中性。'
  ], use: '戰鬥：擊破中性水溶液。' },
  ox: { title: '被氧化', lines: [
    '失去電子就是氧化，例如 Zn → Zn²⁺ + 2e⁻。',
    '早期的定義是「與氧結合」，現在用電子轉移來看，沒有氧也能發生氧化。',
    '被氧化的物質把電子交給別人，讓別人還原，所以它是還原劑。'
  ], use: '戰鬥：擊破反應中「失去電子」的一方。' },
  red: { title: '被還原', lines: [
    '得到電子就是還原，例如 Cu²⁺ + 2e⁻ → Cu。',
    '氧化與還原一定同時發生：有人失去電子，就有人得到電子。',
    '被還原的物質搶走別人的電子，讓別人氧化，所以它是氧化劑。'
  ], use: '戰鬥：擊破反應中「得到電子」的一方。' }
});

(() => {
  const dots = (h, o) => {
    let s = '';
    for (let i = 0; i < h + o; i++) { const a = i < h; s += '<circle cx="' + (62 + (i % 5) * 19) + '" cy="' + (44 + (i / 5 | 0) * 18) + '" r="7.5" fill="' + (a ? '#ff6b6b' : '#5b9dff') + '"/><text x="' + (62 + (i % 5) * 19) + '" y="' + (47 + (i / 5 | 0) * 18) + '" text-anchor="middle" font-size="' + (a ? 8 : 6.5) + '" font-weight="700" fill="#10101a" font-family="IBM Plex Mono">' + (a ? 'H⁺' : 'OH⁻') + '</text>'; }
    return s;
  };
  const beaker = (c, h, o, t) => '<svg class="fig" viewBox="0 0 200 116" role="img" aria-label="' + t + '"><path d="M46 14 V94 H154 V14" fill="none" stroke="#cfd8f0" stroke-width="2.5"/><rect x="48" y="32" width="104" height="61" fill="' + c + '" opacity=".22"/>' + dots(h, o) + '<text x="100" y="110" text-anchor="middle" font-size="11" fill="#cfc4ee">' + t + '</text></svg>';
  const ele = (c, from, to, t) => '<svg class="fig" viewBox="0 0 200 100" role="img" aria-label="' + t + '"><circle cx="56" cy="44" r="26" fill="' + c + '"/><circle cx="150" cy="44" r="20" fill="#5a4f80"/><text x="56" y="49" text-anchor="middle" font-size="14" font-weight="700" fill="#10101a" font-family="IBM Plex Mono">' + from + '</text>' +
    '<path d="' + to + '" stroke="#ffd23f" stroke-width="2.5" fill="none"/><circle cx="105" cy="32" r="7" fill="#ffd23f"/><text x="105" y="35.5" text-anchor="middle" font-size="9" font-weight="700" fill="#10101a">e⁻</text><text x="100" y="92" text-anchor="middle" font-size="11" fill="#cfc4ee">' + t + '</text></svg>';
  Object.assign(FIG, {
    acid: beaker('#ff6b6b', 8, 2, 'H⁺ 比 OH⁻ 多'), base: beaker('#5b9dff', 2, 8, 'OH⁻ 比 H⁺ 多'), neu: beaker('#8fdc9a', 5, 5, 'H⁺ 與 OH⁻ 一樣多'),
    ox: ele('#ffb03b', 'Zn', 'M86 44 H126 M120 38 L127 44 L120 50', '失去電子 → 被氧化'),
    red: ele('#c79bff', 'Cu²⁺', 'M126 44 H88 M94 38 L87 44 L94 50', '得到電子 → 被還原')
  });
})();

FIELDSETS.sol = [['sol', '溶質'], ['ion', '在水中'], ['lit', '石蕊試紙'], ['ph', 'pH（25 °C）'], ['note', '說明']];
FIELDSETS.rdx = [['eq', '反應'], ['who', '觀察對象'], ['chg', '它的變化'], ['ele', '電子'], ['note', '說明']];

Object.assign(SUBST, {
  /* 酸性 */
  s_HCl: { fs: 'sol', name: '胃酸（鹽酸）', f: 'HCl(aq)', type: 'acid', color: '#f6d9a8', hp: 2,
    sol: '氯化氫 HCl', ion: 'HCl → H⁺ + Cl⁻，幾乎完全解離', lit: '藍色變紅色', ph: '約 1.5～2', note: '幫助消化蛋白質',
    claim: '', ev: '解離出大量 H⁺，pH < 7：酸性。', h: ['它在水中解離出哪一種離子？', '解離出 H⁺，pH 小於 7：酸性。'] },
  s_lemon: { fs: 'sol', name: '檸檬汁', f: '檸檬酸(aq)', type: 'acid', color: '#f4ea7a', hp: 2,
    sol: '檸檬酸等', ion: '部分解離出 H⁺', lit: '藍色變紅色', ph: '約 2～3', note: '嚐起來有酸味',
    claim: '', ev: '含檸檬酸，解離出 H⁺：酸性。', h: ['看石蕊試紙的顏色變化。', '藍色石蕊變紅、pH < 7：酸性。'] },
  s_vin: { fs: 'sol', name: '食醋', f: 'CH₃COOH(aq)', type: 'acid', color: '#ecd6b0',
    sol: '醋酸 CH₃COOH', ion: 'CH₃COOH ⇌ CH₃COO⁻ + H⁺，少部分解離', lit: '藍色變紅色', ph: '約 3', note: '家用食醋含醋酸約 5%',
    claim: '我的化學式最後有 OH，所以我是鹼！', mythId: 'm_cooh',
    ev: '醋酸解離出的是 H⁺，不是 OH⁻：酸性。', h: ['看它在水中解離出什麼離子，不要只看化學式。', '解離出 H⁺：酸性。'] },
  s_soda: { fs: 'sol', name: '碳酸飲料', f: 'CO₂(aq)', type: 'acid', color: '#d9c7b8', hp: 2,
    sol: '二氧化碳 CO₂', ion: 'CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻', lit: '藍色變紅色', ph: '約 3～4', note: '打開瓶蓋會冒出 CO₂',
    claim: '', ev: 'CO₂ 溶於水生成碳酸，解離出 H⁺：酸性。', h: ['CO₂ 溶於水會生成什麼？', '生成碳酸 H₂CO₃，解離出 H⁺：酸性。'] },
  s_dil: { fs: 'sol', name: '一再稀釋的鹽酸', f: '極稀 HCl', type: 'acid', color: '#f1f3e8',
    sol: 'HCl，原本 1 × 10⁻³ M，加水稀釋成 100 倍體積', ion: '[H⁺] 約 1 × 10⁻⁵ M，仍大於 [OH⁻]', lit: '變化不明顯', ph: '約 5', note: '每稀釋 10 倍，pH 約增加 1',
    claim: '', ev: '[H⁺] 仍大於 [OH⁻]，pH 約 5：酸性。', h: ['[H⁺] 和 [OH⁻] 哪個比較大？', 'pH 約 5，小於 7：仍然是酸性。'] },
  /* 鹼性 */
  s_NaOH: { fs: 'sol', name: '水管疏通劑', f: 'NaOH(aq)', type: 'base', color: '#dfe9f5', hp: 2,
    sol: '氫氧化鈉 NaOH', ion: 'NaOH → Na⁺ + OH⁻，完全解離', lit: '紅色變藍色', ph: '約 13～14', note: '腐蝕性強，能分解油脂與毛髮',
    claim: '', ev: '解離出大量 OH⁻，pH > 7：鹼性。', h: ['它在水中解離出哪一種離子？', '解離出 OH⁻，pH 大於 7：鹼性。'] },
  s_soap: { fs: 'sol', name: '肥皂水', f: '肥皂(aq)', type: 'base', color: '#e6dcf2', hp: 2,
    sol: '脂肪酸鈉', ion: '脂肪酸根與水作用，產生少量 OH⁻', lit: '紅色變藍色', ph: '約 9～10', note: '摸起來滑滑的',
    claim: '', ev: '溶液中 OH⁻ 較多，pH > 7：鹼性。', h: ['看石蕊試紙的顏色變化。', '紅色石蕊變藍、pH > 7：鹼性。'] },
  s_NH3: { fs: 'sol', name: '氨水', f: 'NH₃(aq)', type: 'base', color: '#cde3f7',
    sol: '氨 NH₃', ion: 'NH₃ + H₂O ⇌ NH₄⁺ + OH⁻', lit: '紅色變藍色', ph: '約 11', note: '有刺激味，可作清潔劑',
    claim: '我的化學式裡沒有 OH，所以我不可能是鹼！', mythId: 'm_nh3base',
    ev: 'NH₃ 與水反應產生 OH⁻：鹼性。', h: ['NH₃ 和水反應後，水中多了什麼離子？', '產生 OH⁻：鹼性。'] },
  s_bak: { fs: 'sol', name: '小蘇打水', f: 'NaHCO₃(aq)', type: 'base', color: '#eef0f4',
    sol: '碳酸氫鈉 NaHCO₃', ion: 'HCO₃⁻ + H₂O ⇌ H₂CO₃ + OH⁻', lit: '紅色慢慢變藍色', ph: '約 8', note: '弱鹼性，可中和過多的胃酸',
    claim: '我的化學式裡有 H，所以我一定是酸！', mythId: 'm_hco3',
    ev: 'HCO₃⁻ 與水作用使 OH⁻ 增加，pH 約 8：鹼性。', h: ['它常被用來中和胃酸，這表示什麼？', 'HCO₃⁻ 與水作用產生 OH⁻：弱鹼性。'] },
  s_lime: { fs: 'sol', name: '澄清石灰水', f: 'Ca(OH)₂(aq)', type: 'base', color: '#f0f3f5', hp: 2,
    sol: '氫氧化鈣 Ca(OH)₂', ion: 'Ca(OH)₂ → Ca²⁺ + 2OH⁻', lit: '紅色變藍色', ph: '約 12', note: '通入 CO₂ 會產生白色 CaCO₃ 沉澱',
    claim: '', ev: '解離出 OH⁻，pH > 7：鹼性。', h: ['解離出哪一種離子？', '解離出 OH⁻：鹼性。'] },
  /* 中性 */
  s_salt: { fs: 'sol', name: '食鹽水', f: 'NaCl(aq)', type: 'neu', color: '#dff1fb',
    sol: '氯化鈉 NaCl', ion: 'NaCl → Na⁺ + Cl⁻，完全解離，能導電', lit: '都不變色', ph: '7', note: '電解質水溶液',
    claim: '我能導電，裡面有很多離子，所以我不是酸就是鹼！', mythId: 'm_elec',
    ev: '有離子，但 [H⁺] = [OH⁻]：中性。能導電不代表是酸或鹼。', h: ['離子很多，但有多出 H⁺ 或 OH⁻ 嗎？', '石蕊不變色、[H⁺] = [OH⁻]：中性。'] },
  s_sug: { fs: 'sol', name: '糖水', f: 'C₁₂H₂₂O₁₁(aq)', type: 'neu', color: '#fbf3df', hp: 2,
    sol: '蔗糖 C₁₂H₂₂O₁₁', ion: '以分子形式溶解，不解離，不導電', lit: '都不變色', ph: '7', note: '非電解質水溶液',
    claim: '', ev: '蔗糖不解離，[H⁺] = [OH⁻]：中性。', h: ['蔗糖在水中會解離嗎？', '不解離、石蕊不變色：中性。'] },
  s_alc: { fs: 'sol', name: '酒精水溶液', f: 'C₂H₅OH(aq)', type: 'neu', color: '#eaf4ff',
    sol: '乙醇 C₂H₅OH', ion: '以分子形式溶解，不解離，不導電', lit: '都不變色', ph: '7', note: '75% 的酒精可用來消毒',
    claim: '我的化學式裡有 OH，和 NaOH 一樣，所以我是鹼！', mythId: 'm_alcoh',
    ev: '乙醇的 –OH 以共價鍵連接，在水中不會放出 OH⁻：中性。', h: ['乙醇在水中會放出 OH⁻ 嗎？', '不解離、石蕊不變色：中性。'] },
  s_pure: { fs: 'sol', name: '純水', f: 'H₂O(l)', type: 'neu', color: '#c9e8ff',
    sol: '沒有溶質', ion: 'H₂O ⇌ H⁺ + OH⁻，[H⁺] = [OH⁻] = 1 × 10⁻⁷ M', lit: '都不變色', ph: '7', note: '極微弱地解離',
    claim: '我是純水，裡面完全沒有 H⁺，也沒有 OH⁻！', mythId: 'm_kw',
    ev: '純水有極少量的 H⁺ 與 OH⁻，而且一樣多：中性。', h: ['[H⁺] 和 [OH⁻] 誰比較大？', '兩者都是 1 × 10⁻⁷ M，一樣多：中性。'] },
  s_mixn: { fs: 'sol', name: '剛好中和的溶液', f: 'HCl＋NaOH', type: 'neu', color: '#e2f3e6',
    sol: '等莫耳數的 HCl 與 NaOH 混合', ion: 'H⁺ + OH⁻ → H₂O，剩下 Na⁺ 與 Cl⁻', lit: '都不變色', ph: '7', note: '混合時會放熱',
    claim: '', ev: 'H⁺ 與 OH⁻ 剛好完全反應成水，剩下的是食鹽水：中性。', h: ['H⁺ 和 OH⁻ 莫耳數相同，反應後剩下什麼？', '剩下 Na⁺、Cl⁻ 與水，就是食鹽水：中性。'] },
  /* 被氧化 */
  r_Mg: { fs: 'rdx', name: '燃燒的鎂帶', f: 'Mg → Mg²⁺', type: 'ox', color: '#e8ebf2', hp: 2,
    eq: '2Mg + O₂ → 2MgO', who: '鎂 Mg', chg: 'Mg 變成 Mg²⁺', ele: '每個 Mg 失去 2 個電子', note: '發出強烈白光',
    claim: '', ev: 'Mg 失去電子變成 Mg²⁺：被氧化。', h: ['Mg 變成 Mg²⁺，電子變多還是變少？', '失去電子：被氧化。'] },
  r_Fe: { fs: 'rdx', name: '生鏽的鐵釘', f: 'Fe → Fe³⁺', type: 'ox', color: '#a3653f', hp: 2,
    eq: '4Fe + 3O₂ → 2Fe₂O₃（簡化）', who: '鐵 Fe', chg: 'Fe 變成 Fe³⁺', ele: '每個 Fe 失去 3 個電子', note: '需要水和氧氣才容易生鏽',
    claim: '', ev: 'Fe 失去電子變成 Fe³⁺：被氧化。', h: ['Fe 變成 Fe³⁺，得到還是失去電子？', '失去電子：被氧化。'] },
  r_Zn: { fs: 'rdx', name: '硫酸銅溶液中的鋅片', f: 'Zn → Zn²⁺', type: 'ox', color: '#b9c3cf', hp: 2,
    eq: 'Zn + Cu²⁺ → Zn²⁺ + Cu', who: '鋅 Zn', chg: 'Zn 變成 Zn²⁺，進入溶液', ele: '每個 Zn 失去 2 個電子', note: '溶液的藍色漸漸變淡',
    claim: '', ev: 'Zn 失去電子變成 Zn²⁺：被氧化，是還原劑。', h: ['Zn 變成 Zn²⁺，電子去哪裡了？', '電子交給 Cu²⁺，Zn 失去電子：被氧化。'] },
  r_Na: { fs: 'rdx', name: '氯氣中的鈉', f: 'Na → Na⁺', type: 'ox', color: '#d6d2c4',
    eq: '2Na + Cl₂ → 2NaCl', who: '鈉 Na', chg: 'Na 變成 Na⁺', ele: '每個 Na 失去 1 個電子', note: '反應中完全沒有氧',
    claim: '這個反應裡根本沒有氧，所以我不可能被氧化！', mythId: 'm_oxy',
    ev: 'Na 失去電子變成 Na⁺：被氧化，不需要有氧參加。', h: ['不要找氧，找電子。', 'Na 失去電子變成 Na⁺：被氧化。'] },
  r_VC: { fs: 'rdx', name: '維生素 C', f: '維生素 C', type: 'ox', color: '#ffd98a',
    eq: '維生素 C + 氧化性物質 → 維生素 C 的氧化產物', who: '維生素 C', chg: '先和氧化性物質反應，保護食物', ele: '失去電子，交給氧化性物質', note: '食品標示上的「抗氧化劑」',
    claim: '我叫做抗氧化劑，所以我自己不會被氧化！', mythId: 'm_anti',
    ev: '抗氧化劑犧牲自己，先失去電子：被氧化。', h: ['它用什麼方法保護食物？', '它自己先失去電子：被氧化。'] },
  /* 被還原 */
  r_Cu: { fs: 'rdx', name: '硫酸銅溶液中的銅離子', f: 'Cu²⁺ → Cu', type: 'red', color: '#5aa9e6', hp: 2,
    eq: 'Zn + Cu²⁺ → Zn²⁺ + Cu', who: '銅離子 Cu²⁺', chg: 'Cu²⁺ 變成 Cu，附著在鋅片上', ele: '每個 Cu²⁺ 得到 2 個電子', note: '藍色來自 Cu²⁺',
    claim: '', ev: 'Cu²⁺ 得到電子變成 Cu：被還原，是氧化劑。', h: ['Cu²⁺ 要變成不帶電的 Cu，需要什麼？', '得到 2 個電子：被還原。'] },
  r_Cl: { fs: 'rdx', name: '與鈉反應的氯氣', f: 'Cl₂ → Cl⁻', type: 'red', color: '#cfe88a', hp: 2,
    eq: '2Na + Cl₂ → 2NaCl', who: '氯 Cl₂', chg: 'Cl₂ 變成 Cl⁻', ele: '每個 Cl 原子得到 1 個電子', note: '電子來自鈉',
    claim: '', ev: 'Cl 得到電子變成 Cl⁻：被還原。', h: ['Cl 變成 Cl⁻，得到還是失去電子？', '得到電子：被還原。'] },
  r_OCl: { fs: 'rdx', name: '漂白水的次氯酸根', f: 'OCl⁻ → Cl⁻', type: 'red', color: '#e8f5d8',
    eq: 'OCl⁻ + 2H⁺ + 2e⁻ → Cl⁻ + H₂O', who: '次氯酸根 OCl⁻', chg: 'OCl⁻ 變成 Cl⁻', ele: '得到 2 個電子（來自色素或細菌）', note: '漂白水不可與鹽酸類清潔劑混用，會產生有毒的氯氣',
    claim: '我是氧化劑，所以在反應裡被氧化的就是我！', mythId: 'm_oxagent',
    ev: '氧化劑讓別人氧化，自己得到電子：被還原。', h: ['氧化劑是「讓別人氧化」。那它自己呢？', '它得到電子：被還原。'] },
  r_Ag: { fs: 'rdx', name: '銅線上的銀離子', f: 'Ag⁺ → Ag', type: 'red', color: '#e6eaf2',
    eq: 'Cu + 2Ag⁺ → Cu²⁺ + 2Ag', who: '銀離子 Ag⁺', chg: 'Ag⁺ 變成 Ag，銅線長出銀色晶體', ele: '每個 Ag⁺ 得到 1 個電子', note: '溶液由無色漸漸變藍',
    claim: '', ev: 'Ag⁺ 得到電子變成 Ag：被還原。', h: ['Ag⁺ 變成 Ag，得到還是失去電子？', '得到 1 個電子：被還原。'] }
});

Object.assign(MYTHS, {
  m_cooh: { wrong: '化學式裡有 OH 的就是鹼，所以醋酸 CH₃COOH 是鹼。', right: '酸鹼要看在水中產生什麼離子。醋酸的 –COOH 在水中放出 H⁺，所以是酸。' },
  m_nh3base: { wrong: '化學式沒有 OH 的物質，不可能是鹼。', right: 'NH₃ 本身沒有 OH，但溶於水時 NH₃ + H₂O ⇌ NH₄⁺ + OH⁻，讓水中的 OH⁻ 增加，水溶液呈鹼性。' },
  m_hco3: { wrong: '化學式有 H 的就是酸，所以小蘇打是酸。', right: 'NaHCO₃ 溶於水後，HCO₃⁻ 會與水作用產生 OH⁻，溶液 pH 約 8，呈弱鹼性，所以可以中和胃酸。CH₄、NH₃ 也有 H，但都不是酸。' },
  m_elec: { wrong: '能導電的水溶液，不是酸性就是鹼性。', right: '能導電是因為有可移動的離子。NaCl 解離出 Na⁺ 與 Cl⁻，但 [H⁺] 和 [OH⁻] 仍然相等，所以食鹽水能導電，卻是中性。' },
  m_alcoh: { wrong: '酒精 C₂H₅OH 有 OH，所以是鹼。', right: 'NaOH 是離子化合物，溶於水放出 OH⁻。乙醇是分子化合物，–OH 以共價鍵連在碳上，在水中不會放出 OH⁻，水溶液是中性。' },
  m_kw: { wrong: '純水裡沒有 H⁺ 也沒有 OH⁻，所以才是中性。', right: '水會極微弱地解離。25 °C 的純水中 [H⁺] = [OH⁻] = 1 × 10⁻⁷ M。中性的意思是兩者「相等」，不是「沒有」。' },
  m_dil: { wrong: '酸加水稀釋夠多次，就會變成鹼性。', right: '加水只會讓 [H⁺] 變小，pH 逐漸接近 7，但不會超過 7。pH 5 的鹽酸再稀釋 1000 倍，也不會變成 pH 8，因為水本身也會提供 H⁺。' },
  m_neut: { wrong: '中和之後，酸和鹼都還在溶液裡，只是互相抵消。', right: '中和是化學反應：H⁺ + OH⁻ → H₂O，酸和鹼已經反應掉，生成水和鹽，並放出熱量。溶液裡剩下的是 Na⁺ 和 Cl⁻。' },
  m_oxy: { wrong: '氧化反應一定要有氧氣參加。', right: '氧化是「失去電子」。2Na + Cl₂ → 2NaCl 沒有氧，但 Na 失去電子，所以 Na 被氧化，Cl₂ 被還原。' },
  m_anti: { wrong: '抗氧化劑自己不會被氧化。', right: '抗氧化劑比食物更容易失去電子，會搶先被氧化，食物才得到保護。它是還原劑，用完就沒了。' },
  m_oxagent: { wrong: '氧化劑就是被氧化的物質。', right: '「劑」是指它讓別人發生什麼事。氧化劑讓別人氧化，自己得到電子被還原；還原劑讓別人還原，自己失去電子被氧化。' },
  m_charge: { wrong: '原子失去電子以後會帶負電。', right: '電子帶負電。失去電子後，質子數比電子數多，所以帶正電：Zn → Zn²⁺ + 2e⁻。得到電子才會帶負電，例如 Cl → Cl⁻。' },
  m_gain: { wrong: '還原就是「得到氧」。', right: '還原是「得到電子」。用氧來看剛好相反：得到氧是氧化，失去氧是還原。例如 CuO + H₂ → Cu + H₂O 中，CuO 失去氧，被還原成 Cu。' }
});

Object.assign(ADV, {
  a_conc: { title: '濃度表示法', text: '重量百分率 = 溶質質量 ÷ 溶液質量 × 100%。體積莫耳濃度 M = 溶質莫耳數 ÷ 溶液體積（L）。百萬分點 ppm = 每 10⁶ 份溶液中的溶質份數，稀薄水溶液的 1 ppm 約等於 1 mg/L。三種的分母都是「溶液」，不是溶劑。稀釋時溶質的量不變，所以 M₁V₁ = M₂V₂。' },
  a_neut: { title: '酸鹼中和', text: '中和的本質是 H⁺ + OH⁻ → H₂O。剛好中和時，酸提供的 H⁺ 莫耳數 = 鹼提供的 OH⁻ 莫耳數。要比的是 H⁺ 與 OH⁻ 的「莫耳數」，不是體積，也不是濃度。H₂SO₄ 每 1 莫耳可提供 2 莫耳 H⁺，計算時要乘以 2。' },
  a_ph: { title: 'pH 值', text: 'pH 用來表示 [H⁺] 的大小：[H⁺] = 1 × 10⁻ⁿ M 時，pH = n。pH 每差 1，[H⁺] 相差 10 倍；pH 愈小，酸性愈強。25 °C 時 [H⁺][OH⁻] = 1 × 10⁻¹⁴，所以中性溶液的 pH = 7。' },
  a_redox: { title: '氧化還原', text: '失去電子是氧化，得到電子是還原，兩者一定同時發生，得失的電子總數相等。被氧化的物質是還原劑，被還原的物質是氧化劑。鋅銅電池把這兩個反應分開進行，讓電子經過導線由鋅極流向銅極，就產生電流。' }
});

Object.assign(PUZ, {
  solP1: { kind: 'choice', eyebrow: '⑥ 溶液深淵', title: '濃度調配台', gate: 'g_solP1', adv: 'a_conc',
    intro: '看清楚分母：是溶液，還是溶劑？',
    qs: [
      { q: '把 10 g 食鹽溶在 90 g 水中，重量百分率濃度是多少？', opts: ['10%', '11.1%', '9%', '90%'], a: 0,
        h: ['分母是溶液的質量，包含溶質和溶劑。', '10 ÷ (10 + 90) = ？'], ex: '溶液共 100 g，10 ÷ 100 = 10%。如果用 10 ÷ 90，就把分母誤當成溶劑了。' },
      { q: '4 g 的 NaOH（式量 40）溶於水，配成 500 mL 溶液。體積莫耳濃度是多少？', opts: ['0.2 M', '0.1 M', '8 M', '0.05 M'], a: 0,
        h: ['先算 4 g 是幾莫耳，再把 500 mL 換成 L。', '0.1 莫耳 ÷ 0.5 L = ？'], ex: '4 ÷ 40 = 0.1 莫耳，0.1 ÷ 0.5 = 0.2 M。' },
      { q: '100 mL 的 2 M 鹽酸加水到總體積 400 mL，濃度變成多少？', opts: ['0.5 M', '0.4 M', '1 M', '8 M'], a: 0,
        h: ['加水以後，HCl 的莫耳數有沒有改變？', '2 × 100 = M × 400。'], ex: '溶質的莫耳數不變：2 × 100 ÷ 400 = 0.5 M。' },
      { q: '1 公斤的水樣中含有 0.05 mg 的鉛，濃度約是多少 ppm？', opts: ['0.05 ppm', '0.5 ppm', '50 ppm', '5 ppm'], a: 0,
        h: ['1 公斤等於幾 mg？', '1 kg = 10⁶ mg，所以 1 mg / kg 就是 1 ppm。'], ex: '0.05 mg ÷ 10⁶ mg × 10⁶ = 0.05 ppm。ppm 適合表示微量成分。' }
    ],
    done: '濃度搞懂了：分母都是溶液，稀釋時溶質的量不變。閘門升起了。' },

  solP2: { kind: 'neut', eyebrow: '⑥ 溶液深淵', title: '酸鹼中和台', gate: 'g_solP2', adv: 'a_neut',
    intro: '燒杯裡是酸，加入適量的鹼，讓溶液剛好中和。先算再加，也可以慢慢試。',
    tasks: [
      { acid: 'HCl', ca: 0.10, va: 20, na: 1, base: 'NaOH', cb: 0.10, ans: 20,
        h: ['H⁺ 有 0.10 × 20 = 2.0 毫莫耳，需要一樣多的 OH⁻。', '0.10 × V = 2.0，V = ？'], ex: '兩邊濃度相同，HCl 和 NaOH 又都是 1 個對 1 個，所以體積也相同：20 mL。' },
      { acid: 'HCl', ca: 0.10, va: 20, na: 1, base: 'NaOH', cb: 0.20, ans: 10,
        h: ['NaOH 變濃了，還需要那麼多體積嗎？', '0.20 × V = 2.0，V = ？'], ex: 'NaOH 濃度是 2 倍，只要一半的體積：10 mL。中和比的是莫耳數，不是體積。' },
      { acid: 'H₂SO₄', ca: 0.10, va: 20, na: 2, base: 'NaOH', cb: 0.10, ans: 40,
        h: ['1 個 H₂SO₄ 能提供幾個 H⁺？', 'H⁺ 有 0.10 × 20 × 2 = 4.0 毫莫耳。'], ex: 'H₂SO₄ 能提供 2 個 H⁺，所以要 2 倍的 NaOH：40 mL。' }
    ],
    done: '三次都剛好中和：H⁺ 的莫耳數 = OH⁻ 的莫耳數。閘門升起了。' },

  solP3: { kind: 'choice', eyebrow: '⑥ 溶液深淵', title: 'pH 解讀台', gate: 'g_solP3', adv: 'a_ph',
    intro: '[H⁺] = 1 × 10⁻ⁿ M 時，pH = n。以下都是 25 °C。',
    qs: [
      { q: '0.01 M 的鹽酸（完全解離），pH 是多少？', opts: ['2', '0.01', '12', '1'], a: 0,
        h: ['0.01 可以寫成 10 的幾次方？', '0.01 = 1 × 10⁻²。'], ex: '[H⁺] = 1 × 10⁻² M，pH = 2。' },
      { q: 'pH 3 的溶液，[H⁺] 是 pH 5 溶液的幾倍？', opts: ['100 倍', '2 倍', '20 倍', '0.6 倍'], a: 0,
        h: ['pH 差 1，[H⁺] 差 10 倍。', '10⁻³ ÷ 10⁻⁵ = ？'], ex: 'pH 差 2，[H⁺] 相差 10 × 10 = 100 倍，而且 pH 小的比較酸。' },
      { q: '某溶液的 [OH⁻] = 1 × 10⁻⁴ M。它的 pH 是多少？', opts: ['10', '4', '7', '14'], a: 0,
        h: ['題目給的是 OH⁻，不是 H⁺。', '[H⁺][OH⁻] = 1 × 10⁻¹⁴，所以 [H⁺] = ？'], ex: '[H⁺] = 10⁻¹⁴ ÷ 10⁻⁴ = 10⁻¹⁰ M，pH = 10，呈鹼性。' }
    ],
    done: 'pH 讀懂了：差 1 就是差 10 倍。閘門升起了。' },

  solP4: { kind: 'choice', eyebrow: '⑥ 溶液深淵', title: '電子追蹤台', gate: 'g_solP4', adv: 'a_redox',
    intro: '跟著電子走，就能分辨氧化與還原。',
    qs: [
      { q: 'Zn + Cu²⁺ → Zn²⁺ + Cu。哪一個是氧化劑？', opts: ['Cu²⁺', 'Zn', 'Zn²⁺', 'Cu'], a: 0,
        h: ['氧化劑讓別人氧化，自己得到電子。', '誰得到電子？'], ex: 'Cu²⁺ 得到電子被還原，讓 Zn 氧化，所以 Cu²⁺ 是氧化劑。' },
      { q: '下列哪一個「不是」氧化還原反應？', opts: ['HCl + NaOH → NaCl + H₂O', '2Mg + O₂ → 2MgO', '2Na + Cl₂ → 2NaCl', 'Zn + 2HCl → ZnCl₂ + H₂'], a: 0,
        h: ['找找看哪一個沒有電子轉移。', '有元素（單質）參加或生成的，通常就有電子轉移。'], ex: '酸鹼中和只是 H⁺ 與 OH⁻ 結合成水，Na⁺ 和 Cl⁻ 都沒變，沒有電子轉移。' },
      { q: '鋅銅電池放電時，電子在導線中怎麼流動？', opts: ['由鋅極流向銅極', '由銅極流向鋅極', '由正極流向負極', '在鹽橋中流動'], a: 0,
        h: ['鋅和銅，哪個比較容易失去電子？', '鋅失去電子，電子從鋅極出發。'], ex: '鋅較容易失去電子，是負極。電子經導線由鋅極流向銅極；鹽橋裡移動的是離子，不是電子。' }
    ],
    done: '電子的去向追到了：有失就有得。閘門升起了。' }
});

const SOL_BOSS = [
  { sub: 's_dil', hide: ['ph'], claim: '一直加水稀釋，我總會變成鹼性！', mythId: 'm_dil' },
  { sub: 's_mixn', hide: ['ph'], claim: '酸和鹼都還在我肚子裡，只是互相抵消而已！', mythId: 'm_neut' },
  { sub: 'r_Zn', hide: ['ele'], claim: '電子跑掉了，所以我會帶負電！', mythId: 'm_charge' },
  { sub: 'r_Ag', hide: ['ele'], claim: '還原就是得到氧，我又沒有碰到氧！', mythId: 'm_gain' }
];

Object.assign(ROOMS, {
  sol1() {
    const r = mk(60, 17);
    shell(r, 60);
    fill(r, 13, 12, 3, 1); fill(r, 19, 15, 3, 2, 2); fill(r, 31, 11, 3, 1); fill(r, 42, 15, 3, 2, 2);
    return Object.assign(r, {
      theme: { top: '#1a1230', bot: '#231a38', glow: '#ff6b6b', tint: '#c9a4e8' }, name: '溶液深淵　酸鹼淺灘',
      doors: [door('back', 3, ['central', 'toSol'], '回中央實驗室'), door('fwd', 56, ['sol2', 'back'], '往中性水道')],
      objs: [altar('acid', 7), altar('base', 23), bench(47, 'solP1', '濃度調配台'), pgate(52, 'g_solP1', '濃度閘門')],
      enemies: [en('s_HCl', 9, 13), en('s_lemon', 13, 18), en('s_NaOH', 25, 29), en('s_soap', 29, 33), en('s_vin', 33, 37), en('s_NH3', 37, 41)],
      clearMsg: '酸鹼淺灘清完了。看離子，不要只看化學式。前方工作台是濃度計算。'
    });
  },
  sol2() {
    const r = mk(67, 17);
    shell(r, 67);
    fill(r, 14, 12, 3, 1); fill(r, 19, 15, 3, 2, 2); fill(r, 32, 11, 3, 1);
    return Object.assign(r, {
      theme: { top: '#0b2222', bot: '#142a30', glow: '#8fdc9a', tint: '#8fdc9a' }, name: '溶液深淵　中性水道',
      doors: [door('back', 3, ['sol1', 'fwd'], '往酸鹼淺灘'), door('fwd', 63, ['sol3', 'back'], '往電子暗流')],
      objs: [altar('neu', 7), bench(47, 'solP2', '酸鹼中和台'), pgate(51, 'g_solP2', '中和閘門'), bench(55, 'solP3', 'pH 解讀台'), pgate(59, 'g_solP3', 'pH 閘門')],
      enemies: [en('s_salt', 9, 13), en('s_sug', 13, 18), en('s_alc', 23, 27), en('s_bak', 27, 31, { hide: ['ph'] }), en('s_pure', 31, 35), en('s_soda', 35, 39, { hide: ['ph'] }), en('s_lime', 39, 43, { hide: ['lit'] })],
      clearMsg: '中性水道清完了。中性是 [H⁺] = [OH⁻]，不是沒有離子。前方有兩座工作台。'
    });
  },
  sol3() {
    const r = mk(69, 17);
    shell(r, 69);
    fill(r, 13, 12, 3, 1); fill(r, 19, 15, 3, 2, 2); fill(r, 32, 11, 3, 1); fill(r, 42, 15, 3, 2, 2);
    return Object.assign(r, {
      theme: { top: '#1c1030', bot: '#2a1a30', glow: '#ffb03b', tint: '#d8a8ff' }, name: '溶液深淵　電子暗流',
      doors: [door('back', 3, ['sol2', 'fwd'], '往中性水道'), door('fwd', 65, ['solB', 'back'], '變色深淵')],
      objs: [altar('ox', 7), altar('red', 23), bench(58, 'solP4', '電子追蹤台'), pgate(62, 'g_solP4', '電子閘門')],
      enemies: [en('r_Mg', 9, 13), en('r_Fe', 13, 18), en('r_Cu', 25, 29), en('r_Zn', 29, 33), en('r_Na', 33, 37), en('r_Cl', 37, 41, { hide: ['ele'] }), en('r_VC', 46, 50), en('r_OCl', 50, 54)],
      clearMsg: '電子暗流清完了。有人失去電子，就有人得到電子。'
    });
  },
  solB() {
    const r = mk(32, 17);
    shell(r, 32);
    fill(r, 5, 11, 4, 1); fill(r, 23, 11, 4, 1);
    return Object.assign(r, {
      theme: { top: '#180d2c', bot: '#281838', glow: '#c79bff', tint: '#c79bff' }, name: '變色深淵',
      doors: [door('back', 2, ['sol3', 'fwd'], '回電子暗流')],
      objs: [], enemies: [],
      boss: { flag: 'b_sol', name: '變色巨釜', taunt: '酸的、鹼的、氧化的、還原的，全都倒進來吧！', phases: SOL_BOSS,
        end: { eyebrow: '區域完成　⑥ 溶液深淵', title: '深淵恢復澄清',
          text: '變色巨釜的四個說法都被你拆穿了：稀釋不會讓酸變鹼、中和是真的反應、失去電子帶正電、還原是得到電子。',
          bullets: ['酸鹼看水中的 [H⁺] 與 [OH⁻]，不看化學式有沒有 H 或 OH。', '中和：H⁺ 莫耳數 = OH⁻ 莫耳數；pH 差 1，[H⁺] 差 10 倍。', '失去電子是氧化，得到電子是還原，兩者同時發生。'],
          next: ['central', 'toSol'], nextLabel: '回中央實驗室',
          after: '溶液深淵完成了！旁邊有一道酸雨簾，用你剛學會的模組解開它，就能前往「⑦ 綠色之城」。' } }
    });
  }
});

Object.assign(INTRO, {
  sol1: '溶液深淵。瓶子裡是水溶液，先判斷它是酸性還是鹼性。按 E 看它在水中產生什麼離子，還有石蕊試紙的顏色。',
  sol2: '這裡多了中性的溶液。有些資料看不到了，試著從其他線索推斷。',
  sol3: '電子暗流。瓶子是反應中的「其中一個角色」，判斷它是被氧化還是被還原。口訣很簡單：失去電子是氧化。',
  solB: '變色巨釜會用到這一區全部五個模組。先看清楚它是溶液，還是反應中的角色。'
});

REGIONS.push({ id: 'sol', no: '⑥', name: '溶液深淵', sub: '濃度、酸鹼與氧化還原', color: '#c79bff',
  rooms: ['sol1', 'sol2', 'sol3', 'solB'],
  mods: ['acid', 'base', 'neu', 'ox', 'red'],
  groups: [['acid', '酸性'], ['base', '鹼性'], ['neu', '中性'], ['ox', '被氧化'], ['red', '被還原']],
  subs: ['s_HCl', 's_lemon', 's_vin', 's_soda', 's_dil', 's_NaOH', 's_soap', 's_NH3', 's_bak', 's_lime', 's_salt', 's_sug', 's_alc', 's_pure', 's_mixn', 'r_Mg', 'r_Fe', 'r_Zn', 'r_Na', 'r_VC', 'r_Cu', 'r_Cl', 'r_OCl', 'r_Ag'],
  myths: ['m_cooh', 'm_nh3base', 'm_hco3', 'm_elec', 'm_alcoh', 'm_kw', 'm_oxy', 'm_anti', 'm_oxagent', 'm_dil', 'm_neut', 'm_charge', 'm_gain'],
  advs: ['a_conc', 'a_neut', 'a_ph', 'a_redox'] });

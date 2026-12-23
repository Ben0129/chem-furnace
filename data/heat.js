/* ⑤ 熱焰迴廊：化學反應與反應熱 */
'use strict';
Object.assign(BT, {
  exo: { name: '放熱反應', c: '#ff7847', glyph: '放' },
  endo: { name: '吸熱反應', c: '#66c8ff', glyph: '吸' },
  phy: { name: '物理變化', c: '#c3b6e8', glyph: '物' }
});

Object.assign(CONCEPT, {
  exo: { title: '放熱反應', lines: [
    '有新物質生成，同時把能量釋放到周圍，周圍溫度上升。',
    '生成物的能量比反應物低，反應熱 ΔH < 0。',
    '例：燃燒、酸鹼中和、鐵粉氧化（暖暖包）、呼吸作用。'
  ], use: '戰鬥：擊破會放熱的「化學反應」。' },
  endo: { title: '吸熱反應', lines: [
    '有新物質生成，同時從周圍吸收能量。',
    '生成物的能量比反應物高，反應熱 ΔH > 0。',
    '例：碳酸鈣受熱分解、水的電解、光合作用。'
  ], use: '戰鬥：擊破會吸收能量的「化學反應」。探索：解開吸收能量的障礙。' },
  phy: { title: '物理變化', lines: [
    '沒有新物質生成，只有狀態或外形改變，化學式不變。',
    '也會伴隨能量變化：熔化、蒸發、昇華要吸熱，凝固、凝結要放熱。',
    '判斷時先問「有沒有新物質」，再問「放熱還是吸熱」。'
  ], use: '戰鬥：擊破只有狀態改變的過程。探索：驅散狀態改變造成的障礙。' }
});

/* 能量圖：exo 往下、endo 往上 */
function heatFig(kind, a, b) {
  const up = kind === 'endo', y1 = up ? 72 : 26, y2 = up ? 26 : 72, c = up ? '#66c8ff' : '#ff7847';
  return '<svg class="fig" viewBox="0 0 200 100" role="img" aria-label="能量圖"><path d="M14 92 L14 8 M10 14 L14 8 L18 14" stroke="#8f86b8" stroke-width="1.5" fill="none"/><text x="22" y="14" font-size="9" fill="#8f86b8">能量</text>' +
    '<path d="M30 ' + y1 + ' H88 M118 ' + y2 + ' H176" stroke="#f0eadc" stroke-width="2.5"/><path d="M88 ' + y1 + ' H150" stroke="#5a4f80" stroke-dasharray="3 3"/>' +
    '<path d="M147 ' + y1 + ' V' + (up ? y2 + 5 : y2 - 5) + ' M142 ' + (up ? y2 + 11 : y2 - 11) + ' L147 ' + (up ? y2 + 4 : y2 - 4) + ' L152 ' + (up ? y2 + 11 : y2 - 11) + '" stroke="' + c + '" stroke-width="2.5" fill="none"/>' +
    '<g font-size="10" fill="#cfc4ee" text-anchor="middle"><text x="59" y="' + (y1 + 15) + '">' + a + '</text><text x="147" y="' + (y2 + 15) + '">' + b + '</text></g></svg>';
}
Object.assign(FIG, {
  exo: heatFig('exo', '反應物', '生成物'),
  endo: heatFig('endo', '反應物', '生成物'),
  phy: '<svg class="fig" viewBox="0 0 200 100"><g fill="#c3b6e8">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => '<circle cx="' + (22 + i % 3 * 13) + '" cy="' + (32 + (i / 3 | 0) * 13) + '" r="6"/>').join('') +
    [[90, 58], [103, 60], [116, 57], [96, 47], [110, 46], [121, 45], [87, 46], [104, 35], [117, 34]].map(a => '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="6"/>').join('') +
    [[156, 22], [184, 34], [160, 52], [186, 64]].map(a => '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="6"/>').join('') +
    '</g><g font-size="11" fill="#cfc4ee" text-anchor="middle"><text x="35" y="90">固</text><text x="104" y="90">液</text><text x="170" y="90">氣</text></g></svg>'
});

FIELDSETS.heat = [['eq', '變化'], ['neu', '新物質'], ['dh', '能量變化'], ['env', '周圍溫度'], ['note', '說明']];

Object.assign(SUBST, {
  /* 放熱反應 */
  h_CH4: { fs: 'heat', name: '甲烷燃燒', f: 'CH₄＋O₂', type: 'exo', color: '#7fb4ff',
    eq: 'CH₄ + 2O₂ → CO₂ + 2H₂O', neu: '有：CO₂ 與 H₂O', dh: 'ΔH = −890 kJ', env: '上升', note: '瓦斯爐的火焰，要先點火才會燒',
    claim: '要先點火加熱我才會燒，所以我是吸熱反應！', mythId: 'm_ignite',
    ev: '有新物質，ΔH < 0：放熱反應。點火只是幫助反應開始。',
    h: ['有沒有新物質？反應後周圍變熱還是變冷？', '生成 CO₂ 與 H₂O，ΔH 是負的：放熱反應。'] },
  h_Fe: { fs: 'heat', name: '暖暖包（鐵粉氧化）', f: 'Fe＋O₂', type: 'exo', color: '#a3653f',
    eq: '4Fe + 3O₂ → 2Fe₂O₃', neu: '有：氧化鐵（鐵鏽的主要成分）', dh: '能量釋放到周圍', env: '慢慢上升', note: '沒有火焰，溫度緩緩升高',
    claim: '我沒有火焰也沒有發光，所以我沒有放熱！', mythId: 'm_noflame',
    ev: '鐵粉和氧氣生成氧化鐵並放出熱量：放熱反應，只是比燃燒慢。',
    h: ['沒有火焰，那周圍溫度呢？', '有新物質、周圍溫度上升：放熱反應。'] },
  h_neu: { fs: 'heat', name: '酸鹼中和', f: 'HCl＋NaOH', type: 'exo', color: '#f7c1d0', hp: 2,
    eq: 'HCl + NaOH → NaCl + H₂O', neu: '有：NaCl 與 H₂O', dh: 'ΔH ≈ −56 kJ', env: '溶液溫度上升', note: '混合後燒杯摸起來變溫',
    claim: '', ev: '有新物質，溶液溫度上升：放熱反應。',
    h: ['溶液溫度怎麼變？', '有新物質、溫度上升：放熱反應。'] },
  h_CaO: { fs: 'heat', name: '生石灰加水', f: 'CaO＋H₂O', type: 'exo', color: '#f3efe2', hp: 2,
    eq: 'CaO + H₂O → Ca(OH)₂', neu: '有：氫氧化鈣（熟石灰）', dh: 'ΔH ≈ −65 kJ', env: '明顯上升，可能冒出蒸氣', note: '可用於自熱式便當',
    claim: '', ev: '生成 Ca(OH)₂ 並放出大量熱：放熱反應。',
    h: ['化學式改變了嗎？溫度呢？', '有新物質、溫度明顯上升：放熱反應。'] },
  h_resp: { fs: 'heat', name: '呼吸作用', f: 'C₆H₁₂O₆＋O₂', type: 'exo', color: '#ffc4a0', hp: 2,
    eq: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O', neu: '有：CO₂ 與 H₂O', dh: 'ΔH ≈ −2800 kJ', env: '釋放的能量用來維持體溫與活動', note: '在細胞內分成許多步驟進行',
    claim: '', ev: '葡萄糖氧化並釋放能量：放熱反應，總反應和燃燒葡萄糖相同。',
    h: ['ΔH 是正還是負？', '有新物質、ΔH < 0：放熱反應。'] },
  /* 吸熱反應 */
  h_CaCO3: { fs: 'heat', name: '石灰石分解', f: 'CaCO₃ △', type: 'endo', color: '#e8e2d0', hp: 2,
    eq: 'CaCO₃ → CaO + CO₂', neu: '有：CaO 與 CO₂', dh: 'ΔH ≈ +178 kJ', env: '需要持續強熱，停止加熱反應就停', note: '用來製造生石灰',
    claim: '', ev: '有新物質，必須持續供應能量，ΔH > 0：吸熱反應。',
    h: ['它需要一直加熱嗎？ΔH 的正負號呢？', '有新物質、ΔH > 0：吸熱反應。'] },
  h_elec: { fs: 'heat', name: '電解水', f: '2H₂O 通電', type: 'endo', color: '#bfe6ff', hp: 2,
    eq: '2H₂O → 2H₂ + O₂', neu: '有：H₂ 與 O₂', dh: 'ΔH ≈ +572 kJ', env: '由電源持續供應能量', note: '是氫氣燃燒的逆反應',
    claim: '', ev: '有新物質，要持續輸入電能，ΔH > 0：吸熱反應。',
    h: ['它有沒有生成新物質？能量是放出還是吸收？', '生成 H₂ 與 O₂，ΔH > 0：吸熱反應。'] },
  h_photo: { fs: 'heat', name: '光合作用', f: 'CO₂＋H₂O', type: 'endo', color: '#8fd48a',
    eq: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', neu: '有：葡萄糖與 O₂', dh: 'ΔH ≈ +2800 kJ', env: '吸收太陽光能', note: '把能量儲存在葡萄糖中',
    claim: '我吸收的是光，又不是熱，所以我不是吸熱反應！', mythId: 'm_photo',
    ev: '生成物能量較高，ΔH > 0：吸熱反應。能量來源是光。',
    h: ['別管能量從哪裡來，看 ΔH 的正負號。', '有新物質、ΔH > 0：吸熱反應。'] },
  h_cold: { fs: 'heat', name: '氫氧化鋇與氯化銨', f: 'Ba(OH)₂＋NH₄Cl', type: 'endo', color: '#dfe9ff', hp: 2,
    eq: 'Ba(OH)₂ + 2NH₄Cl → BaCl₂ + 2NH₃ + 2H₂O', neu: '有：BaCl₂、NH₃ 與 H₂O', dh: '從周圍吸收熱量', env: '明顯下降，能讓燒杯底的水結冰', note: '實驗常用含結晶水的 Ba(OH)₂·8H₂O，會聞到氨味',
    claim: '', ev: '有新物質（聞得到氨味），周圍溫度下降：吸熱反應。不加熱也能進行。',
    h: ['周圍溫度上升還是下降？', '有新物質、周圍溫度下降：吸熱反應。'] },
  /* 物理變化 */
  h_melt: { fs: 'heat', name: '冰熔化', f: 'H₂O 固→液', type: 'phy', color: '#d6f0ff',
    eq: 'H₂O(s) → H₂O(l)', neu: '沒有，化學式仍是 H₂O', dh: '每莫耳吸收約 6 kJ', env: '下降', note: '只有狀態改變',
    claim: '我熔化的時候會吸熱，所以我是吸熱反應！', mythId: 'm_meltrx',
    ev: '沒有新物質，只有狀態改變：物理變化（過程會吸熱）。',
    h: ['先問：有沒有新物質生成？', '化學式都是 H₂O，只有狀態改變：物理變化。'] },
  h_vap: { fs: 'heat', name: '水蒸發', f: 'H₂O 液→氣', type: 'phy', color: '#bfe6ff', hp: 2,
    eq: 'H₂O(l) → H₂O(g)', neu: '沒有，化學式仍是 H₂O', dh: '每莫耳吸收約 44 kJ', env: '下降，流汗後吹風覺得涼', note: '分子之間距離變大',
    claim: '', ev: '沒有新物質，只有狀態改變：物理變化（過程會吸熱）。',
    h: ['化學式有沒有改變？', '仍然是 H₂O：物理變化。'] },
  h_cond: { fs: 'heat', name: '水蒸氣凝結', f: 'H₂O 氣→液', type: 'phy', color: '#e4eef8',
    eq: 'H₂O(g) → H₂O(l)', neu: '沒有，化學式仍是 H₂O', dh: '每莫耳放出約 44 kJ', env: '上升，所以被蒸氣燙傷特別嚴重', note: '冰飲杯外壁的水珠',
    claim: '遇到冷我才會凝結，所以凝結的時候要吸熱！', mythId: 'm_cond',
    ev: '沒有新物質：物理變化。氣體變液體會「放出」熱量。',
    h: ['先看有沒有新物質。', '化學式不變：物理變化。'] },
  h_subl: { fs: 'heat', name: '乾冰昇華', f: 'CO₂ 固→氣', type: 'phy', color: '#eef2f7', hp: 2,
    eq: 'CO₂(s) → CO₂(g)', neu: '沒有，化學式仍是 CO₂', dh: '每莫耳吸收約 25 kJ', env: '下降，空氣中的水氣凝成白霧', note: '白霧是小水滴，不是 CO₂',
    claim: '', ev: '沒有新物質，由固態直接變氣態：物理變化（過程會吸熱）。',
    h: ['化學式有沒有改變？', '前後都是 CO₂：物理變化。'] }
});

Object.assign(MYTHS, {
  m_ignite: { wrong: '需要點火才能開始的反應，就是吸熱反應。', right: '點火只是提供一開始所需的能量，讓反應能夠開始。甲烷燃燒開始後會放出遠比點火更多的熱（ΔH = −890 kJ），是放熱反應。判斷要看整個過程的能量變化。' },
  m_noflame: { wrong: '沒有火焰、沒有發光，就不是放熱反應。', right: '放熱反應有快有慢。暖暖包裡的鐵粉與氧氣緩慢反應，沒有火焰，卻持續放出熱量。酸鹼中和、呼吸作用也一樣。' },
  m_photo: { wrong: '吸熱反應一定是吸收「熱」，吸收光能的不算。', right: '吸熱反應指的是生成物的能量比反應物高（ΔH > 0），能量可以由熱、光或電提供。光合作用把光能轉成化學能，儲存在葡萄糖裡。' },
  m_meltrx: { wrong: '會吸熱的過程，就是吸熱反應。', right: '「反應」要有新物質生成。冰熔化會吸熱，但前後都是 H₂O，只是狀態改變，屬於物理變化。先問有沒有新物質，再問吸熱還是放熱。' },
  m_cond: { wrong: '水蒸氣遇冷才凝結，所以凝結會吸熱。', right: '凝結時水蒸氣把能量放給較冷的周圍，所以是放熱。凝結與蒸發互為相反過程，能量大小相同：蒸發吸收多少，凝結就放出多少。' },
  m_dh: { wrong: 'ΔH 是負的，代表能量消失了。', right: '能量守恆，不會消失。ΔH < 0 表示生成物的能量比反應物低，減少的能量釋放到周圍，讓周圍溫度上升。' },
  m_prodE: { wrong: '吸熱反應要花掉能量，所以生成物的能量比較低。', right: '吸熱反應吸收的能量儲存到生成物裡，所以生成物的能量比反應物「高」，ΔH > 0。放熱反應才是生成物能量較低。' },
  m_boil: { wrong: '水沸騰時，氣泡裡是氫氣和氧氣。', right: '沸騰的氣泡是水蒸氣，仍然是 H₂O 分子，只是分子之間的距離變大，O–H 鍵沒有斷。要把水分解成 H₂ 與 O₂，得用電解之類的化學變化。' }
});

Object.assign(ADV, {
  a_change: { title: '判斷變化的兩個問題', text: '第一問：有沒有新物質生成？沒有就是物理變化（三態變化、溶解食鹽、切割），有就是化學變化。第二問：能量往哪裡走？放到周圍是放熱，從周圍吸收是吸熱。兩個問題彼此獨立，所以「會吸熱」不等於「吸熱反應」。' },
  a_enthalpy: { title: '反應熱 ΔH', text: 'ΔH = 生成物的能量 − 反應物的能量。ΔH < 0 放熱，ΔH > 0 吸熱。反應熱和反應物的量成正比；反應式反過來寫，ΔH 變號；物質的狀態不同，ΔH 也不同，所以熱化學反應式要註明 (s)、(l)、(g)。' },
  a_fuel: { title: '比較燃料的熱值', text: '比較燃料常用「每克放出的熱量」：1 莫耳燃燒放出的熱 ÷ 分子量。氫氣 286 ÷ 2 = 143 kJ/g，遠高於甲烷 890 ÷ 16 ≈ 56 kJ/g，而且燃燒只產生水。不過氫氣密度小，不易儲存運送，製造過程也要耗能。' }
});

Object.assign(PUZ, {
  heatP1: { kind: 'classify', eyebrow: '⑤ 熱焰迴廊', title: '生活變化分類台', gate: 'g_heatP1', adv: 'a_change',
    intro: '先問「有沒有新物質」，再問「放熱還是吸熱」。選錯只會得到提示。',
    refTitle: '變化分類對照表', refHead: ['類別', '新物質', '能量', '例'],
    ref: [['放熱反應', '有', 'ΔH < 0，周圍溫度上升', '燃燒、中和'], ['吸熱反應', '有', 'ΔH > 0，要吸收能量', 'CaCO₃ 分解、電解水'], ['物理變化', '沒有', '可能吸熱，也可能放熱', '三態變化']],
    cats: [['exo', '放熱反應'], ['endo', '吸熱反應'], ['phy', '物理變化']],
    items: [
      { f: 'Mg', n: '鎂帶燃燒', clue: '發出強烈白光，留下白色粉末', a: 'exo', h: ['白色粉末是新物質嗎？', '生成 MgO 並放出光與熱：放熱反應。'] },
      { f: 'H₂O', n: '濕衣服晾乾', clue: '水跑到空氣中', a: 'phy', h: ['水變成別的東西了嗎？', '水蒸發，仍是 H₂O：物理變化。'] },
      { f: 'NaHCO₃', n: '小蘇打受熱分解', clue: '需要加熱，放出 CO₂', a: 'endo', h: ['有新物質 CO₂。能量是吸收還是放出？', '分解需要持續加熱：吸熱反應。'] },
      { f: 'C₁₀H₈', n: '萘丸變小', clue: '放在衣櫃裡慢慢不見，仍聞得到味道', a: 'phy', h: ['聞到的味道是同一種物質嗎？', '固體直接變氣體（昇華）：物理變化。'] },
      { f: 'C₂H₅OH', n: '酒精燈燃燒', clue: '生成 CO₂ 與 H₂O', a: 'exo', h: ['有新物質。燃燒會讓周圍變熱還是變冷？', '燃燒：放熱反應。'] },
      { f: 'H₂O', n: '冬天窗戶起霧', clue: '室內水氣碰到冷玻璃', a: 'phy', h: ['霧是什麼做的？', '水蒸氣凝結成小水滴：物理變化。'] }
    ],
    done: '分類完成。「會吸熱」和「吸熱反應」是兩回事，關鍵在有沒有新物質。閘門升起了。' },

  heatP2: { kind: 'choice', eyebrow: '⑤ 熱焰迴廊', title: '能量圖解讀台', gate: 'g_heatP2', adv: 'a_enthalpy',
    intro: 'ΔH = 生成物的能量 − 反應物的能量。',
    qs: [
      { svg: 'exo', q: '看這張能量圖。這個反應的 ΔH 和周圍溫度會如何？', opts: ['ΔH < 0，周圍溫度上升', 'ΔH > 0，周圍溫度上升', 'ΔH < 0，周圍溫度下降', 'ΔH > 0，周圍溫度下降'], a: 0,
        h: ['生成物的能量比反應物高還是低？', '能量降低，少掉的部分跑到哪裡去了？'], ex: '生成物能量較低，ΔH < 0，減少的能量釋放到周圍，溫度上升。' },
      { q: 'CH₄ 完全燃燒的 ΔH = −890 kJ（每 1 莫耳 CH₄）。燃燒 8 g 甲烷（分子量 16）放出多少熱？', opts: ['445 kJ', '890 kJ', '7120 kJ', '1780 kJ'], a: 0,
        h: ['8 g 甲烷是幾莫耳？', '0.5 莫耳 × 890 = ？'], ex: '8 ÷ 16 = 0.5 莫耳，0.5 × 890 = 445 kJ。反應熱和反應物的量成正比。' },
      { q: '2H₂ + O₂ → 2H₂O(l) 的 ΔH = −572 kJ。那麼 2H₂O(l) → 2H₂ + O₂ 的 ΔH 是多少？', opts: ['+572 kJ', '−572 kJ', '+286 kJ', '0 kJ'], a: 0,
        h: ['反應物和生成物對調了。', '高度差一樣，方向相反。'], ex: '反應逆寫，ΔH 變號：+572 kJ。所以電解水要輸入能量。' },
      { q: '1 莫耳 H₂ 燃燒，生成液態水放熱 286 kJ，生成水蒸氣只放熱 242 kJ。為什麼不一樣？', opts: ['水蒸氣凝結成液態水時，還會再放熱', '水蒸氣的分子比較重', '生成水蒸氣時有能量消失了', '生成水蒸氣時用掉的氫氣比較少'], a: 0,
        h: ['286 − 242 = 44，這個數字在哪裡看過？', '每莫耳水蒸氣凝結放出約 44 kJ。'], ex: '差的 44 kJ 正是 1 莫耳水蒸氣凝結放出的熱。所以寫反應熱要註明物質的狀態。' }
    ],
    done: '能量圖看懂了：往下是放熱，往上是吸熱。閘門升起了。' },

  heatP3: { kind: 'order', eyebrow: '⑤ 熱焰迴廊', title: '燃料熱值排序台', gate: 'g_heatP3', adv: 'a_fuel',
    intro: '哪種燃料每一克放出的熱最多？用「1 莫耳放出的熱 ÷ 分子量」計算，再由低到高依序點選。',
    seqLabel: '每克放熱由低到高',
    items: [
      { f: 'CH₄', val: 55.6, disp: '55.6 kJ/g', note: '1 莫耳放熱 890 kJ　分子量 16' },
      { f: 'C₂H₅OH', val: 29.7, disp: '29.7 kJ/g', note: '1 莫耳放熱 1367 kJ　分子量 46' },
      { f: 'H₂', val: 143, disp: '143 kJ/g', note: '1 莫耳放熱 286 kJ　分子量 2' },
      { f: 'C', val: 32.8, disp: '32.8 kJ/g', note: '1 莫耳放熱 394 kJ　原子量 12' }
    ],
    h: ['1 莫耳放熱最多的，每克不一定最多。記得除以分子量。', '1367 ÷ 46 ≈ 30，394 ÷ 12 ≈ 33，890 ÷ 16 ≈ 56，286 ÷ 2 = 143。'],
    done: '排序正確：C₂H₅OH < C < CH₄ < H₂。氫氣每克放出的熱最多，而且只產生水。閘門升起了。' }
});

const HEAT_BOSS = [
  { sub: 'h_CH4', hide: ['env'], claim: '我的 ΔH 是負的，代表能量被我弄不見了！', mythId: 'm_dh' },
  { sub: 'h_CaCO3', hide: ['env'], claim: '我要花掉能量，所以我的生成物能量一定比較低！', mythId: 'm_prodE' },
  { sub: 'h_vap', hide: ['neu'], claim: '水煮到冒泡，氣泡裡就是氫氣和氧氣，我是化學反應！', mythId: 'm_boil' }
];

Object.assign(ROOMS, {
  heat1() {
    const r = mk(54, 17);
    shell(r, 54);
    fill(r, 13, 12, 3, 1); fill(r, 18, 15, 3, 2, 2); fill(r, 29, 15, 3, 2, 2); fill(r, 34, 12, 3, 1);
    return Object.assign(r, {
      theme: { top: '#260d08', bot: '#331612', glow: '#ff5a2a', tint: '#ff7847' }, name: '熱焰迴廊　放熱區',
      doors: [door('back', 3, ['central', 'toHeat'], '回中央實驗室'), door('fwd', 50, ['heat2', 'back'], '往吸熱區')],
      objs: [altar('exo', 7), bench(41, 'heatP1', '生活變化分類台'), pgate(46, 'g_heatP1', '熱焰閘門')],
      enemies: [en('h_neu', 9, 13), en('h_CH4', 13, 17), en('h_CaO', 22, 25), en('h_Fe', 25, 28), en('h_resp', 33, 39)],
      clearMsg: '放熱區清完了。有火焰、沒火焰，快的、慢的，都可能是放熱反應。'
    });
  },
  heat2() {
    const r = mk(56, 17);
    shell(r, 56);
    fill(r, 14, 12, 3, 1); fill(r, 24, 15, 3, 2, 2); fill(r, 30, 11, 3, 1);
    return Object.assign(r, {
      theme: { top: '#081a2c', bot: '#122434', glow: '#66c8ff', tint: '#66c8ff' }, name: '熱焰迴廊　吸熱區',
      doors: [door('back', 3, ['heat1', 'fwd'], '往放熱區'), door('fwd', 52, ['heat3', 'back'], '往三態區')],
      objs: [
        altar('endo', 7), bench(39, 'heatP2', '能量圖解讀台'), pgate(44, 'g_heatP2', '能量閘門'),
        seal(48, 'endo', 's_heatVine', { label: '光合藤蔓', f: 'CO₂＋H₂O', color: '#8fd48a',
          rows: [['變化', '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂'], ['新物質', '有：葡萄糖與氧氣'], ['能量變化', 'ΔH > 0，吸收光能']],
          h: ['有新物質生成嗎？ΔH 是正還是負？', '有新物質、ΔH > 0：吸熱反應。'], msg: '藤蔓退開了。光合作用吸收光能，把能量存進葡萄糖。' })
      ],
      enemies: [en('h_CaCO3', 9, 13), en('h_neu', 13, 18), en('h_elec', 18, 23), en('h_photo', 28, 33), en('h_cold', 33, 38)],
      clearMsg: '吸熱區清完了。能量可以來自熱、光或電，重點是 ΔH > 0。'
    });
  },
  heat3() {
    const r = mk(56, 17);
    shell(r, 56);
    fill(r, 13, 11, 3, 1); fill(r, 23, 15, 3, 2, 2); fill(r, 31, 12, 3, 1);
    return Object.assign(r, {
      theme: { top: '#17122a', bot: '#221a34', glow: '#c3b6e8', tint: '#c3b6e8' }, name: '熱焰迴廊　三態區',
      doors: [door('back', 3, ['heat2', 'fwd'], '往吸熱區'), door('fwd', 52, ['heatB', 'back'], '永燃魔爐')],
      objs: [
        altar('phy', 7), bench(39, 'heatP3', '燃料熱值排序台'), pgate(44, 'g_heatP3', '燃料閘門'),
        seal(48, 'phy', 's_heatMist', { label: '白霧帷幕', f: 'H₂O', color: '#e4eef8',
          rows: [['變化', 'H₂O(g) → H₂O(l)'], ['新物質', '沒有，都是 H₂O'], ['能量變化', '放出熱量']],
          h: ['它會放熱，但有新物質嗎？', '化學式不變，只有狀態改變：物理變化。'], msg: '白霧散開了：那只是水蒸氣凝結成的小水滴。前方是永燃魔爐。' })
      ],
      enemies: [en('h_melt', 9, 13), en('h_vap', 13, 18), en('h_Fe', 18, 22, { hide: ['dh'] }), en('h_cond', 27, 31), en('h_cold', 31, 35, { hide: ['dh'] }), en('h_subl', 34, 38)],
      clearMsg: '三態區清完了。沒有新物質，就不是「反應」。'
    });
  },
  heatB() {
    const r = mk(32, 17);
    shell(r, 32);
    fill(r, 5, 11, 4, 1); fill(r, 23, 11, 4, 1);
    return Object.assign(r, {
      theme: { top: '#2a0c08', bot: '#36140e', glow: '#ff5a2a', tint: '#ff7847' }, name: '永燃魔爐',
      doors: [door('back', 2, ['heat3', 'fwd'], '回三態區')],
      objs: [], enemies: [],
      boss: { flag: 'b_heat', name: '永燃魔爐', taunt: '能量？我想變多就變多，想弄丟就弄丟！', phases: HEAT_BOSS,
        end: { eyebrow: '區域完成　⑤ 熱焰迴廊', title: '魔爐熄滅了',
          text: '永燃魔爐的三個說法都被你拆穿了：能量不會消失、吸熱反應的生成物能量較高、沸騰的氣泡是水蒸氣。',
          bullets: ['放熱反應：有新物質，ΔH < 0，能量釋放到周圍。', '吸熱反應：有新物質，ΔH > 0，能量存進生成物。', '物理變化：沒有新物質，但三態變化也會吸熱或放熱。'],
          next: ['central', 'toHeat'], nextLabel: '回中央實驗室',
          after: '熱焰迴廊完成了！目前開放的五個區域都走完了。「⑥ 溶液深淵」和「⑦ 綠色之城」還在建造中，可以先翻開圖鑑，補齊還沒解鎖的迷思卡。' } }
    });
  }
});

Object.assign(INTRO, {
  heat1: '熱焰迴廊。這裡的瓶子裝的是「正在發生的變化」。先收下「放熱反應」模組，按 E 看它有沒有新物質、周圍變熱還是變冷。',
  heat2: '吸熱區。放熱和吸熱混在一起了。看 ΔH 的正負號，或看周圍溫度的變化。',
  heat3: '三態區有「物理變化」模組。先問有沒有新物質，再問吸熱還是放熱，順序不要反過來。',
  heatB: '永燃魔爐會說出似是而非的能量觀念。按 E 看資料，別聽它的嘴。'
});

REGIONS.push({ id: 'heat', no: '⑤', name: '熱焰迴廊', sub: '化學反應與反應熱', color: '#ff7847',
  rooms: ['heat1', 'heat2', 'heat3', 'heatB'],
  mods: ['exo', 'endo', 'phy'],
  groups: [['exo', '放熱反應'], ['endo', '吸熱反應'], ['phy', '物理變化']],
  subs: ['h_CH4', 'h_Fe', 'h_neu', 'h_CaO', 'h_resp', 'h_CaCO3', 'h_elec', 'h_photo', 'h_cold', 'h_melt', 'h_vap', 'h_cond', 'h_subl'],
  myths: ['m_ignite', 'm_noflame', 'm_photo', 'm_meltrx', 'm_cond', 'm_dh', 'm_prodE', 'm_boil'],
  advs: ['a_change', 'a_enthalpy', 'a_fuel'] });

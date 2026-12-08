/* ② 週期長廊：原子結構與元素週期表（龍騰 1-4） */
'use strict';
Object.assign(BT, {
  alk: { name: '鹼金族', c: '#ff7a6b', glyph: '1' },
  hal: { name: '鹵素', c: '#e8e05a', glyph: '17' },
  nob: { name: '鈍氣', c: '#ff7bd5', glyph: '18' }
});

/* 電子層小圖：cnt 為各層電子數，mark = 'out'（失去一個）、'in'（得到一個） */
function periodShellFig(sym, z, cnt, col, mark) {
  const R = [16, 28, 40];
  let s = '<svg class="fig" viewBox="0 0 200 100"><g transform="translate(70 50)"><circle r="9" fill="#ff7a3c"/><text y="4" text-anchor="middle" font-size="9" font-weight="700" fill="#10101a" font-family="IBM Plex Mono">+' + z + '</text>';
  cnt.forEach((n, i) => {
    s += '<circle r="' + R[i] + '" fill="none" stroke="#5a4f80" stroke-width="1.2"/>';
    for (let k = 0; k < n; k++) { const a = k / n * 6.2832 - 1.5708; s += '<circle cx="' + (R[i] * Math.cos(a)).toFixed(1) + '" cy="' + (R[i] * Math.sin(a)).toFixed(1) + '" r="3" fill="' + col + '"/>'; }
  });
  s += '</g>';
  if (mark === 'out') s += '<path d="M118 40 L160 22" stroke="' + col + '" stroke-width="2"/><circle cx="166" cy="20" r="4" fill="' + col + '"/><text x="150" y="58" font-size="11" fill="#cfc4ee" font-family="IBM Plex Mono">' + sym + '⁺</text>';
  if (mark === 'in') s += '<path d="M160 22 L120 40" stroke="' + col + '" stroke-width="2"/><circle cx="166" cy="20" r="4" fill="' + col + '"/><text x="150" y="58" font-size="11" fill="#cfc4ee" font-family="IBM Plex Mono">' + sym + '⁻</text>';
  if (mark === 'full') s += '<text x="128" y="54" font-size="11" fill="#cfc4ee" font-family="IBM Plex Mono">最外層已填滿</text>';
  return s + '</svg>';
}

Object.assign(CONCEPT, {
  alk: { title: '鹼金族', lines: [
    '週期表第 1 族（氫除外）：Li、Na、K…，價電子都是 1 個。',
    '容易失去 1 個電子成為 +1 陽離子，活性大，與水反應產生 H₂ 與鹼性溶液，所以要保存在煤油中。',
    '由上往下原子變大，價電子離原子核愈遠、愈容易失去：活性 Li < Na < K。'
  ], use: '戰鬥：擊破第 1 族的鹼金屬元素。' },
  hal: { title: '鹵素', lines: [
    '週期表第 17 族：F、Cl、Br、I…，價電子都是 7 個，以雙原子分子 X₂ 存在。',
    '容易得到 1 個電子成為 −1 陰離子；由上往下原子變大、活性變小：F₂ > Cl₂ > Br₂ > I₂。',
    '常溫下 F₂、Cl₂ 是氣體，Br₂ 是液體，I₂ 是固體。'
  ], use: '戰鬥：擊破第 17 族的鹵素。探索：辨認鹵素構成的結界。' },
  nob: { title: '鈍氣', lines: [
    '週期表第 18 族：He、Ne、Ar、Kr、Xe…，最外層電子已填滿（He 為 2 個，其餘為 8 個）。',
    '化性極不活潑，以單原子分子存在，常溫下都是氣體。',
    '用途：He 填充氣球，Ne 做霓虹燈，Ar 填充燈泡保護燈絲。'
  ], use: '戰鬥：擊破第 18 族的鈍氣。探索：點亮霓虹燈閘與鈍氣燈。' }
});

Object.assign(FIG, {
  alk: periodShellFig('Na', 11, [2, 8, 1], '#ff7a6b', 'out'),
  hal: periodShellFig('Cl', 17, [2, 8, 7], '#e8e05a', 'in'),
  nob: periodShellFig('Ne', 10, [2, 8], '#ff7bd5', 'full')
});

FIELDSETS.elem = [['z', '原子序'], ['cfg', '電子組態'], ['val', '價電子數'], ['state', '常溫狀態'], ['kind', '類別'], ['note', '特性']];

Object.assign(SUBST, {
  /* 鹼金族 */
  Li: { fs: 'elem', unk: '未知元素', name: '鋰', f: 'Li', type: 'alk', color: '#d9dde8', hp: 2,
    z: '3', cfg: '2, 1', val: '1', state: '固態', kind: '金屬', note: '最輕的金屬，可製作鋰電池；與水反應較溫和',
    claim: '', ev: '價電子 1、易失去 1 個電子成 Li⁺：第 1 族鹼金族。',
    h: ['看電子組態：最外層有幾個電子？', '價電子 1 個的金屬：鹼金族。'] },
  Na_p: { fs: 'elem', unk: '未知元素', name: '鈉', f: 'Na', type: 'alk', color: '#d3dbe8', hp: 2,
    z: '11', cfg: '2, 8, 1', val: '1', state: '固態', kind: '金屬', note: '質軟可用小刀切開，要保存在煤油中',
    claim: '', ev: '價電子 1、易失去 1 個電子成 Na⁺：第 1 族鹼金族。',
    h: ['最外層有幾個電子？', '價電子 1 個：鹼金族。'] },
  K: { fs: 'elem', unk: '未知元素', name: '鉀', f: 'K', type: 'alk', color: '#cfc8e0', hp: 2,
    z: '19', cfg: '2, 8, 8, 1', val: '1', state: '固態', kind: '金屬', note: '與水反應劇烈，放出的氫氣會燃燒，焰色為紫色',
    claim: '', ev: '價電子 1：鹼金族。原子比 Na 大，價電子更容易失去，活性更大。',
    h: ['最外層有幾個電子？', '價電子 1 個：鹼金族。'] },
  /* 鹵素 */
  F: { fs: 'elem', unk: '未知元素', name: '氟', f: 'F₂', type: 'hal', color: '#f4f0b0', hp: 2,
    z: '9', cfg: '2, 7', val: '7', state: '氣態（淡黃色）', kind: '非金屬', note: '活性最大的元素，幾乎能與所有元素反應',
    claim: '', ev: '價電子 7、易得 1 個電子成 F⁻：第 17 族鹵素，活性最大。',
    h: ['最外層有幾個電子？差幾個就填滿？', '價電子 7 個：鹵素。'] },
  Cl_p: { fs: 'elem', unk: '未知元素', name: '氯', f: 'Cl₂', type: 'hal', color: '#d8f09a',
    z: '17', cfg: '2, 8, 7', val: '7', state: '氣態（黃綠色）', kind: '非金屬', note: '有毒、有刺激味，可漂白消毒；原子量 35.5',
    claim: '我的原子量是 35.5，所以我的原子核裡有半個中子！', mythId: 'm_aw',
    ev: '價電子 7：第 17 族鹵素。原子量 35.5 是同位素 ³⁵Cl 與 ³⁷Cl 的加權平均。',
    h: ['先別管原子量，看電子組態。', '價電子 7 個：鹵素。'] },
  Br: { fs: 'elem', unk: '未知元素', name: '溴', f: 'Br₂', type: 'hal', color: '#b0452c',
    z: '35', cfg: '2, 8, 18, 7', val: '7', state: '液態（紅棕色）', kind: '非金屬', note: '常溫下唯一呈液態的非金屬元素，易揮發',
    claim: '我們鹵素家族全都是氣體，我當然也是！', mythId: 'm_hal',
    ev: '價電子 7：鹵素。常溫是液體，鹵素並不全是氣體。',
    h: ['看最外層電子數，不要看狀態。', '價電子 7 個：鹵素。'] },
  I_p: { fs: 'elem', unk: '未知元素', name: '碘', f: 'I₂', type: 'hal', color: '#7b5a9a', hp: 2,
    z: '53', cfg: '2, 8, 18, 18, 7', val: '7', state: '固態（紫黑色）', kind: '非金屬', note: '易昇華，遇澱粉呈藍色',
    claim: '', ev: '價電子 7：鹵素。原子最大、活性最小，常溫是固體。',
    h: ['最外層有幾個電子？', '價電子 7 個：鹵素。'] },
  /* 鈍氣 */
  He: { fs: 'elem', unk: '未知元素', name: '氦', f: 'He', type: 'nob', color: '#fff2c4', hp: 2,
    z: '2', cfg: '2', val: '0（只有 K 層，2 個已填滿）', state: '氣態', kind: '非金屬', note: '密度小、不可燃，用於氣球與飛船',
    claim: '', ev: '只有 K 層且已填滿：第 18 族鈍氣，化性極不活潑。',
    h: ['它的電子層填滿了嗎？', '最外層已填滿、極不活潑：鈍氣。'] },
  Ne: { fs: 'elem', unk: '未知元素', name: '氖', f: 'Ne', type: 'nob', color: '#ffb0a0', hp: 2,
    z: '10', cfg: '2, 8', val: '0（最外層 8 個已填滿）', state: '氣態', kind: '非金屬', note: '通電發出紅橙色光，用於霓虹燈',
    claim: '', ev: '最外層 8 個已填滿：鈍氣。',
    h: ['最外層填滿了嗎？', '最外層 8 個、極不活潑：鈍氣。'] },
  Ar: { fs: 'elem', unk: '未知元素', name: '氬', f: 'Ar', type: 'nob', color: '#d6c8ff', hp: 2,
    z: '18', cfg: '2, 8, 8', val: '0（最外層 8 個已填滿）', state: '氣態', kind: '非金屬', note: '空氣中含量最多的鈍氣（約 0.93%），可填充燈泡',
    claim: '', ev: '最外層 8 個已填滿：鈍氣。',
    h: ['最外層填滿了嗎？', '最外層 8 個、極不活潑：鈍氣。'] },
  Xe: { fs: 'elem', unk: '未知元素', name: '氙', f: 'Xe', type: 'nob', color: '#bfe0ff',
    z: '54', cfg: '2, 8, 18, 18, 8', val: '0（最外層 8 個已填滿）', state: '氣態', kind: '非金屬', note: '用於車燈與閃光燈；能與氟形成 XeF₂ 等化合物',
    claim: '我們鈍氣絕對不會和任何東西化合！', mythId: 'm_xe',
    ev: '最外層 8 個已填滿：鈍氣。極不活潑，但不是完全不反應。',
    h: ['看電子組態，最外層填滿了嗎？', '最外層 8 個：鈍氣。'] }
});

Object.assign(MYTHS, {
  m_aw: { wrong: '氯的原子量是 35.5，所以氯原子有半個中子。', right: '自然界的氯有 ³⁵Cl（約 75%）與 ³⁷Cl（約 25%）兩種同位素：35 × 0.75 + 37 × 0.25 = 35.5。原子量是各同位素依天然含量的加權平均，沒有任何一個氯原子的質量是 35.5。' },
  m_hal: { wrong: '鹵素都是氣體。', right: '常溫下 F₂、Cl₂ 是氣體，Br₂ 是紅棕色液體，I₂ 是紫黑色固體。由上往下分子變大，分子間作用力變強，熔點、沸點升高。' },
  m_xe: { wrong: '鈍氣完全不會形成任何化合物。', right: '鈍氣的化性極不活潑，但不是完全不反應：1962 年起已陸續製得 XeF₂、XeF₄、XeO₃ 等氙的化合物。「惰性」是相對的。' },
  m_he: { wrong: '氦只有 2 個價電子，應該排在第 2 族，像鎂一樣活潑。', right: '氦只有 K 層，K 層最多 2 個電子，所以氦的電子層已經填滿，和其他鈍氣一樣穩定、極不活潑，因此排在第 18 族。' },
  m_K: { wrong: '原子愈大、電子愈多，就愈穩定、活性愈小。', right: '鹼金族由上往下原子變大，最外層的價電子離原子核愈遠，愈容易失去，所以活性 Li < Na < K。鉀與水反應劇烈，放出的氫氣甚至會燃燒。' },
  m_hal7: { wrong: '價電子愈多，愈容易失去電子成為陽離子。', right: '價電子 7 個的原子只差 1 個電子就達到 8 個的穩定結構，傾向「得到」1 個電子成為 −1 陰離子，而不是失去 7 個。這正是鹵素的特性。' }
});

Object.assign(ADV, {
  a_atomic: { title: '原子結構', text: '原子由原子核（質子＋中子）與核外電子組成，原子核極小，卻集中了幾乎全部的質量。原子序 = 質子數 = 中性原子的電子數；質量數 = 質子數 + 中子數。同位素：質子數相同、中子數不同，化學性質幾乎相同。原子量是各同位素依天然含量的加權平均。' },
  a_halo: { title: '鹵素的活性', text: '鹵素價電子 7 個，易得 1 個電子成 −1 離子。由上往下原子變大，吸引電子的能力變弱，活性 F₂ > Cl₂ > Br₂ > I₂；熔點、沸點則由上往下升高。活性大的鹵素能把活性小的從鹽類中置換出來，例如 Cl₂ + 2KBr → 2KCl + Br₂。' },
  a_table: { title: '週期表的規律', text: '現代週期表依原子序排列。橫列為週期，週期數等於電子層數；直行為族，同族元素最外層電子數相同，性質相似。第 1 族鹼金族、第 2 族鹼土金屬、第 17 族鹵素、第 18 族鈍氣。金屬在左下，非金屬在右上；同族由上往下，金屬性增強。' }
});

Object.assign(PUZ, {
  perP1: { kind: 'choice', eyebrow: '② 週期長廊', title: '原子結構台', gate: 'g_perP1', adv: 'a_atomic',
    intro: '原子序、質量數、同位素，還有原子核是怎麼被發現的。',
    qs: [
      { q: '³⁵₁₇Cl（質量數 35、原子序 17）的原子核中有幾個中子？',
        opts: ['18 個', '17 個', '35 個', '52 個'], a: 0,
        h: ['質量數 = 質子數 + 中子數。', '35 − 17 = ？'], ex: '中子數 = 質量數 − 原子序 = 35 − 17 = 18。' },
      { q: 'Na 的原子序是 11。Na⁺ 有幾個電子？',
        opts: ['10 個', '11 個', '12 個', '1 個'], a: 0,
        h: ['中性原子的電子數 = 原子序。', 'Na⁺ 帶一個正電荷：失去了 1 個電子。'], ex: 'Na 有 11 個電子，失去 1 個成為 Na⁺，剩 10 個，電子組態 2, 8。' },
      { q: '¹H、²H、³H 互為同位素。它們哪一項不同？',
        opts: ['中子數', '質子數', '電子數', '化學性質'], a: 0,
        h: ['同位素是同一種元素。', '元素種類由質子數決定。'], ex: '同位素的質子數相同（同一種元素），中子數不同，所以質量數不同；化學性質幾乎相同。' },
      { q: '拉塞福用 α 粒子撞擊金箔：大部分 α 粒子直接穿過，極少數以大角度反彈。這說明了什麼？',
        opts: ['原子大部分是空的，正電荷與質量集中在極小的原子核', '原子是實心的硬球', '電子均勻分布在正電荷中', '金箔上有小洞'], a: 0,
        h: ['大部分能直接穿過，代表原子裡大多是什麼？', '極少數反彈，代表撞到了很小又很重、帶正電的東西。'], ex: '拉塞福提出原子核模型：原子核體積極小，卻集中了幾乎全部的質量與正電荷，電子在原子核外。' }
    ],
    done: '原子結構都清楚了：原子序決定元素，中子數決定同位素。閘門升起了。' },

  perP2: { kind: 'order', eyebrow: '② 週期長廊', title: '鹵素活性排序台', gate: 'g_perP2', adv: 'a_halo',
    intro: '鹵素的價電子都是 7 個，傾向「得到」1 個電子。原子愈小，原子核對外來電子的吸引力愈強，活性就愈大。請由活性弱到強，依序點選。',
    seqLabel: '活性由弱到強',
    items: [
      { f: 'I₂', val: 1, disp: '活性最弱', note: '原子序 53　電子層 5 層' },
      { f: 'F₂', val: 4, disp: '活性最強', note: '原子序 9　電子層 2 層' },
      { f: 'Br₂', val: 2, disp: '活性第三', note: '原子序 35　電子層 4 層' },
      { f: 'Cl₂', val: 3, disp: '活性第二', note: '原子序 17　電子層 3 層' }
    ],
    h: ['電子層愈多，原子愈大，原子核愈抓不住外來的電子。', '原子最大的最弱，原子最小的最強。'],
    done: '排序正確：I₂ < Br₂ < Cl₂ < F₂。鹵素活性由上往下遞減，和鹼金族正好相反。閘門升起了。' },

  perP3: { kind: 'choice', eyebrow: '② 週期長廊', title: '週期表台', gate: 'g_perP3', adv: 'a_table',
    intro: '用電子組態找出元素在週期表上的位置。',
    qs: [
      { q: '某元素的電子組態是 2, 8, 6。它位在週期表的哪裡？',
        opts: ['第 3 週期、第 16 族', '第 2 週期、第 6 族', '第 3 週期、第 6 族', '第 6 週期、第 3 族'], a: 0,
        h: ['電子層數 = 週期數。', '價電子 6 個，屬於第 16 族（第 1、2 族之後，第 13 到 18 族的價電子是 3 到 8）。'], ex: '3 層電子 → 第 3 週期；價電子 6 → 第 16 族。它是硫 S。' },
      { q: '為什麼 Na 與 K 的化學性質很相似？',
        opts: ['價電子數相同，都是 1 個', '原子量很接近', '在同一週期', '都是氣體'], a: 0,
        h: ['同一族的元素有什麼共通點？', '比較 Na（2, 8, 1）與 K（2, 8, 8, 1）。'], ex: 'Na 與 K 同屬第 1 族，價電子都是 1 個，所以化學性質相似。' },
      { q: '週期表中，金屬元素主要位在哪裡？',
        opts: ['左側與中間', '右上方', '只在最上面一列', '平均分散在各處'], a: 0,
        h: ['鹼金族在哪一族？', '金屬與非金屬大致以一條階梯狀的線分開。'], ex: '金屬位於週期表左側與中間，非金屬集中在右上方，最右一行是鈍氣。' },
      { q: '現代週期表是依照什麼排列的？',
        opts: ['原子序（質子數）', '原子量', '發現的年代', '密度'], a: 0,
        h: ['門得列夫當年用原子量，後來被修正了。', '決定元素種類的是什麼？'], ex: '現代週期表依原子序排列。門得列夫依原子量排列時，Ar 與 K 等幾處順序對不上，改用原子序後就解決了。' }
    ],
    done: '週期表會用了：週期看電子層數，族看價電子數。閘門升起了。' }
});

const PERIOD_BOSS = [
  { sub: 'He', hide: [], claim: '我只有 2 個價電子，應該排在第 2 族，跟鎂一樣活潑！', mythId: 'm_he' },
  { sub: 'K', hide: ['name', 'z'], claim: '我的原子比鈉大，電子也比較多，所以我比鈉穩定、比較不活潑！', mythId: 'm_K' },
  { sub: 'Cl_p', hide: ['name', 'z'], claim: '我有 7 個價電子，這麼多，一定很容易全部失去，變成陽離子！', mythId: 'm_hal7' }
];

Object.assign(ROOMS, {
  per1() {
    const r = mk(50, 17);
    shell(r, 50);
    fill(r, 13, 12, 3, 1); fill(r, 24, 15, 3, 2, 2); fill(r, 29, 12, 3, 1);
    return Object.assign(r, {
      theme: { top: '#1a0f14', bot: '#24141c', glow: '#ff7a6b', tint: '#ff7a6b' }, name: '週期長廊　第 1 族',
      doors: [door('back', 3, ['central', 'toPeriod'], '回中央實驗室'), door('fwd', 46, ['per2', 'back'], '往第 17 族')],
      objs: [altar('alk', 7), bench(36, 'perP1', '原子結構台'), pgate(41, 'g_perP1', '原子閘門')],
      enemies: [en('Li', 9, 13), en('Na_p', 14, 19), en('K', 19, 23), en('Na_p', 28, 33, { hide: ['name'] })],
      clearMsg: '第 1 族的瓶子都清完了。解開原子結構台，閘門就會升起。'
    });
  },
  per2() {
    const r = mk(54, 17);
    shell(r, 54);
    fill(r, 14, 12, 3, 1); fill(r, 26, 15, 3, 2, 2); fill(r, 31, 11, 3, 1);
    return Object.assign(r, {
      theme: { top: '#1a1a0c', bot: '#22201a', glow: '#e8e05a', tint: '#e8e05a' }, name: '週期長廊　第 17 族',
      doors: [door('back', 3, ['per1', 'fwd'], '往第 1 族'), door('fwd', 50, ['per3', 'back'], '往第 18 族')],
      objs: [
        altar('hal', 7), bench(36, 'perP2', '鹵素活性排序台'), pgate(41, 'g_perP2', '鹵素閘門'),
        seal(45, 'hal', 's_perCl', { label: '黃綠結界', color: '#c8e070',
          rows: [['外觀', '淡黃綠色的氣體'], ['電子組態', '2, 8, 7'], ['性質', '有刺激性氣味，能漂白濕的有色布料']],
          h: ['7 個價電子的元素屬於哪一族？', '價電子 7、易得 1 個電子：鹵素（這是氯氣 Cl₂）。'],
          msg: '氯氣結界被你辨認出來，散去了。鹵素的價電子都是 7 個。' })
      ],
      enemies: [en('F', 9, 13, { hover: true }), en('Cl_p', 13, 18), en('K', 18, 23, { hide: ['name'] }), en('Br', 29, 34), en('I_p', 30, 35, { hover: true })],
      clearMsg: '第 17 族清完了。解開排序台，再用鹵素模組打散結界。'
    });
  },
  per3() {
    const r = mk(54, 17);
    shell(r, 54);
    fill(r, 14, 11, 3, 1); fill(r, 22, 15, 3, 2, 2); fill(r, 30, 12, 3, 1);
    return Object.assign(r, {
      theme: { top: '#1c0c1e', bot: '#241426', glow: '#ff7bd5', tint: '#ff7bd5' }, name: '週期長廊　第 18 族',
      doors: [door('back', 3, ['per2', 'fwd'], '往第 17 族'), door('fwd', 50, ['perB', 'back'], '週期錯置者')],
      objs: [
        altar('nob', 7), bench(37, 'perP3', '週期表台'), pgate(42, 'g_perP3', '週期閘門'),
        seal(46, 'nob', 's_perAr', { label: '氬氣燈幕', color: '#c8b0ff',
          rows: [['填充氣體', '單原子分子，常溫為氣體'], ['電子組態', '2, 8, 8'], ['用途', '填充燈泡，保護燈絲不被氧化']],
          h: ['電子組態 2, 8, 8：最外層是幾個？填滿了嗎？', '最外層 8 個、已填滿、極不活潑：鈍氣（這是氬 Ar）。'],
          msg: '氬氣燈幕亮起後打開了。前方是週期長廊的守關者：週期錯置者。' })
      ],
      enemies: [en('He', 9, 13, { hover: true }), en('Ne', 13, 18), en('Ar', 17, 21), en('Cl_p', 26, 30, { hide: ['name'] }), en('Xe', 30, 35), en('Li', 32, 36, { hide: ['name'] })],
      clearMsg: '第 18 族清完了。解開週期表台，再用鈍氣模組點亮燈幕。'
    });
  },
  perB() {
    const r = mk(32, 17);
    shell(r, 32);
    fill(r, 5, 11, 4, 1); fill(r, 23, 11, 4, 1);
    return Object.assign(r, {
      theme: { top: '#1a0c22', bot: '#26122a', glow: '#c9a0ff', tint: '#c9a0ff' }, name: '週期錯置者',
      doors: [door('back', 2, ['per3', 'fwd'], '回第 18 族')],
      objs: [], enemies: [],
      boss: { flag: 'b_period', name: '週期錯置者', taunt: '週期表？我想排哪就排哪！', phases: PERIOD_BOSS,
        end: { eyebrow: '區域完成　② 週期長廊', title: '週期表歸位了',
          text: '週期錯置者的三個說法都被你拆穿了：氦的電子層已填滿、鉀比鈉更活潑、價電子 7 個的原子傾向得到電子。',
          bullets: ['原子序 = 質子數；質量數 = 質子數 + 中子數；同位素的中子數不同。', '週期數 = 電子層數；同族元素的價電子數相同，性質相似。', '鹼金族由上往下活性增大；鹵素由上往下活性減小；鈍氣最外層已填滿。'],
          next: ['central', 'toPeriod'], nextLabel: '回中央實驗室',
          after: '週期長廊完成了！用鈍氣模組點亮中央實驗室的霓虹燈閘，前往「③ 鍵結熔爐」。' } }
    });
  }
});

Object.assign(INTRO, {
  per1: '週期長廊。這一區的瓶子是元素，名字有時看不到，要從電子組態判斷它在哪一族。先收下「鹼金族」模組。',
  per2: '第 17 族的鹵素在這裡。看最外層電子數，不要被常溫狀態騙了。',
  per3: '第 18 族鈍氣。最外層填滿的元素就是鈍氣。這裡三族的瓶子都有，用 1、2、3 切換。',
  perB: '週期錯置者會把元素放錯位置，名字和原子序也會藏起來。看電子組態就對了。'
});

REGIONS.push({ id: 'period', no: '②', name: '週期長廊', sub: '原子結構與週期表', color: '#c9a0ff',
  rooms: ['per1', 'per2', 'per3', 'perB'],
  mods: ['alk', 'hal', 'nob'],
  groups: [['alk', '鹼金族'], ['hal', '鹵素'], ['nob', '鈍氣']],
  subs: ['Li', 'Na_p', 'K', 'F', 'Cl_p', 'Br', 'I_p', 'He', 'Ne', 'Ar', 'Xe'],
  myths: ['m_aw', 'm_hal', 'm_xe', 'm_he', 'm_K', 'm_hal7'],
  advs: ['a_atomic', 'a_halo', 'a_table'] });

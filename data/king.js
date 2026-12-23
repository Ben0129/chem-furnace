/* 最終關：迷思之王。七個階段各對應一個區域，phase.mods 會把模組列換成那一區的模組。 */
'use strict';
/* 打開大門需要的守關者紀錄 */
const KING_NEED = [['b_atom', '① 原子塔'], ['b_period', '② 週期長廊'], ['boss', '③ 鍵結熔爐'], ['b_calc', '④ 計量工坊'], ['b_heat', '⑤ 熱焰迴廊'], ['b_sol', '⑥ 溶液深淵'], ['b_green', '⑦ 綠色之城']];
function kingDoor(col, S) {
  const left = KING_NEED.filter(([f]) => !S.flags[f]).map(([, n]) => n);
  if (!left.length) return Object.assign(door('toKing', col, ['king1', 'back'], '迷思之王'), { color: '#ffd23f' });
  return Object.assign(ldoor('toKing', col, '迷思之王', '大門還鎖著。還要擊敗這些區域的守關者：' + left.join('、') + '。'), { lockText: '還差 ' + left.length + ' 區' });
}

Object.assign(MYTHS, {
  k_pure: { wrong: '純物質就是只含一種元素的物質。', right: '純物質包含元素和化合物。蔗糖含有 C、H、O 三種元素，但組成固定、性質固定，是純物質中的化合物。' },
  k_mass: { wrong: '原子序是 10，質量數就是 10。', right: '原子序 = 質子數，質量數 = 質子數 + 中子數。氖的原子序是 10，最常見的氖原子有 10 個中子，質量數是 20。' },
  k_flow: { wrong: '金屬能導電，是因為金屬原子在裡面流動。', right: '在金屬中移動的是自由電子。金屬陽離子留在晶格的固定位置附近振動，所以導線通電後，形狀和質量都不會改變。' },
  k_atoms: { wrong: '0.5 莫耳 CO₂ 分子，只含有 0.5 莫耳氧原子。', right: '每個 CO₂ 分子有 2 個氧原子，所以 0.5 莫耳 CO₂ 含有 1 莫耳氧原子和 0.5 莫耳碳原子。要先看清楚問的是分子還是原子。' },
  k_heat: { wrong: '吸熱反應一定要加熱才會發生。', right: '有些吸熱反應在室溫就能進行。氫氧化鋇和氯化銨混合後，會自己從周圍吸熱，冷到讓水結冰。需不需要加熱，和吸熱或放熱是兩回事。' },
  k_weak: { wrong: '弱酸就是濃度很低的酸。', right: '強弱看「解離程度」，濃稀看「溶質的量」。冰醋酸濃度很高，仍是弱酸；0.001 M 的鹽酸很稀，仍是強酸。' },
  k_save: { wrong: '再生能源用不完，所以不需要節約用電。', right: '再生能源會補充，但每個時刻能發的電有限，製造設備也要消耗資源。提高效率和節約能源，仍是最直接的減碳方法。' }
});

PUZ.kingP1 = { kind: 'choice', eyebrow: '最終關', title: '七鎖總複習', gate: 'g_kingP1',
  intro: '七個區域各一題。答錯只會得到提示，全部解開就能見到迷思之王。',
  qs: [
    { q: '① 下列哪一個是混合物？', opts: ['食鹽水', '蒸餾水', '臭氧', '二氧化碳'], a: 0, h: ['哪一個的組成比例可以改變？', '加多一點鹽，它還是叫同一個名字。'], ex: '食鹽水的濃度可以改變，組成不固定，是混合物。' },
    { q: '② ³⁵Cl 與 ³⁷Cl 的差別是什麼？', opts: ['中子數', '質子數', '電子數', '原子序'], a: 0, h: ['同一種元素，原子序一定相同。', '左上角的數字是質量數 = 質子數 + 中子數。'], ex: '兩者是同位素：質子數都是 17，中子數分別是 18 與 20。' },
    { q: '③ 固態不導電，熔化後能導電，熔點又高。它最可能是哪一種？', opts: ['離子化合物', '金屬', '分子化合物', '石墨'], a: 0, h: ['固態時離子能移動嗎？', '熔化後離子可以自由移動。'], ex: '離子化合物固態時離子固定不動，熔化後離子能移動，所以能導電。' },
    { q: '④ 9 g 的水（分子量 18）含有幾莫耳的氫原子？', opts: ['1 莫耳', '0.5 莫耳', '2 莫耳', '9 莫耳'], a: 0, h: ['先算出水分子的莫耳數。', '0.5 莫耳水，每個水分子有 2 個氫原子。'], ex: '9 ÷ 18 = 0.5 莫耳 H₂O，含 0.5 × 2 = 1 莫耳 H 原子。' },
    { q: '⑤ 某反應的生成物能量比反應物低。下列哪一個正確？', opts: ['ΔH < 0，是放熱反應', 'ΔH > 0，是放熱反應', 'ΔH < 0，是吸熱反應', '能量消失了一部分'], a: 0, h: ['ΔH = 生成物 − 反應物。', '少掉的能量跑到周圍去了。'], ex: 'ΔH < 0，減少的能量釋放到周圍，是放熱反應。' },
    { q: '⑥ CuO + H₂ → Cu + H₂O。哪一個物質被還原？', opts: ['CuO', 'H₂', 'Cu', 'H₂O'], a: 0, h: ['還原是得到電子，也可以看誰失去氧。', 'CuO 變成 Cu，氧跑到哪裡去了？'], ex: 'CuO 中的 Cu²⁺ 得到電子變成 Cu，所以 CuO 被還原，H₂ 被氧化。' },
    { q: '⑦ 下列哪一個最符合綠色化學的精神？', opts: ['重新設計反應，不產生副產物', '把煙囪蓋得更高', '加大廢水處理廠', '把廢棄物運到別的地方'], a: 0, h: ['綠色化學的第一原則是預防。', '哪一個從源頭就避免汙染？'], ex: '從設計階段就避免產生廢棄物，才是綠色化學。' }
  ],
  done: '七道鎖都打開了。前面就是迷思之王，牠會用到你學過的每一個單元。' };

const KING_BOSS = [
  { sub: 'Sucrose', hide: [], claim: '純物質只能含有一種元素，我有三種，所以我不是純物質！', mythId: 'k_pure', mods: ['ele', 'cmp', 'mix'] },
  { sub: 'Ne', hide: [], claim: '我的原子序是 10，所以我的質量數也是 10！', mythId: 'k_mass', mods: ['alk', 'hal', 'nob'] },
  { sub: 'Cu', hide: [], claim: '我能導電，是因為銅原子在裡面流來流去！', mythId: 'k_flow', mods: ['ion', 'cov', 'met'] },
  { sub: 'q_CO2', hide: [], claim: '我有 0.5 莫耳，所以氧原子也只有 0.5 莫耳！', mythId: 'k_atoms', mods: ['one', 'two', 'hf'] },
  { sub: 'h_cold', hide: ['env'], claim: '沒有人幫我加熱，所以我不可能是吸熱反應！', mythId: 'k_heat', mods: ['exo', 'endo', 'phy'] },
  { sub: 's_vin', hide: ['ph'], claim: '我是弱酸，弱酸就是很稀的酸，稀到等於中性！', mythId: 'k_weak', mods: ['acid', 'base', 'neu'] },
  { sub: 'e_wind', hide: ['speed'], claim: '風永遠吹不完，大家盡量浪費電吧！', mythId: 'k_save', mods: ['ren', 'nrn'] }
];

Object.assign(ROOMS, {
  king1() {
    const r = mk(36, 17);
    shell(r, 36);
    fill(r, 8, 12, 3, 1); fill(r, 23, 12, 3, 1);
    return Object.assign(r, {
      theme: { top: '#1c1530', bot: '#2a2038', glow: '#ffd23f', tint: '#ffd98a' }, name: '王座前廳',
      doors: [door('back', 3, ['central', 'toKing'], '回中央實驗室'), door('fwd', 31, ['kingB', 'back'], '迷思王座')],
      objs: [bench(16, 'kingP1', '七鎖總複習'), pgate(27, 'g_kingP1', '七重鎖', ['這道門有七個鎖。前面的工作台可以打開它。', '走到「七鎖總複習」前，按 ↓ 作答。'])],
      enemies: []
    });
  },
  kingB() {
    const r = mk(32, 17);
    shell(r, 32);
    fill(r, 5, 11, 4, 1); fill(r, 23, 11, 4, 1);
    return Object.assign(r, {
      theme: { top: '#1a1028', bot: '#301c34', glow: '#ffd23f', tint: '#ffd23f' }, name: '迷思王座',
      doors: [door('back', 2, ['king1', 'fwd'], '回王座前廳')],
      objs: [], enemies: [],
      boss: { flag: 'b_king', name: '迷思之王', taunt: '只要聽起來有道理，大家就會相信我！', phases: KING_BOSS, king: true,
        end: { eyebrow: '全部完成　高一化學', title: '迷思之王倒下了',
          text: '七個單元、七個聽起來很有道理的說法，全都被你用證據拆穿了。實驗室恢復了平靜，學長也可以下班了。',
          bullets: ['先看資料，再下判斷：性質、離子、莫耳數、能量、電子。', '名稱和字面常會誤導人：抗氧化劑、弱酸、吸熱，都要回到定義。', '圖鑑裡還沒解鎖的迷思卡，就是下次複習的重點。'],
          next: ['central', 'toKing'], nextLabel: '回中央實驗室',
          after: '恭喜你完成全部區域！按 C 翻開圖鑑，看看還有哪些迷思卡沒有解鎖。考前也可以再回來複習。' } }
    });
  }
});

Object.assign(INTRO, {
  king1: '王座前廳。七道鎖對應七個區域，慢慢來，答錯不扣任何東西。',
  kingB: '迷思之王有七個階段，每個階段的模組會自動換成對應單元的。先按 E 看牠現在是什麼，再選模組。'
});

REGIONS.push({ id: 'king', no: '終', name: '迷思之王', sub: '七個單元總複習', color: '#ffd23f', last: true,
  rooms: ['king1', 'kingB'], mods: [], groups: [], subs: [], advs: [],
  myths: ['k_pure', 'k_mass', 'k_flow', 'k_atoms', 'k_heat', 'k_weak', 'k_save'] });

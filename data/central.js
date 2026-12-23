/* 中央實驗室：連接所有區域的大廳 */
'use strict';
Object.assign(ROOMS, {
  central(S) {
    const r = mk(60, 17);
    shell(r, 60);
    fill(r, 9, 11, 2, 1); fill(r, 29, 11, 3, 1); fill(r, 35, 9, 2, 1); fill(r, 41, 11, 3, 1); fill(r, 47, 9, 2, 1);
    return Object.assign(r, {
      theme: { top: '#121626', bot: '#1d1a2c', glow: '#7fb4ff', tint: '#a8b4d8' }, name: '中央實驗室',
      mods: ['mix', 'nob', 'hf', 'phy', 'acid'], // 只列出打開這裡的封印會用到的模組
      doors: [
        door('start', 2, null, '', true),
        Object.assign(door('toAtom', 6, ['atom1', 'back'], '① 原子塔'), { color: '#6fd3ff' }),
        Object.assign(door('toPeriod', 16, ['per1', 'back'], '② 週期長廊'), { color: '#c9a0ff' }),
        Object.assign(door('toBond', 26, ['hall', 'start'], '③ 鍵結熔爐'), { color: '#ff7a3c' }),
        Object.assign(door('toCalc', 32, ['calc1', 'back'], '④ 計量工坊'), { color: '#ffc857' }),
        Object.assign(door('toHeat', 40, ['heat1', 'back'], '⑤ 熱焰迴廊'), { color: '#ff7847' }),
        Object.assign(door('toSol', 46, ['sol1', 'back'], '⑥ 溶液深淵'), { color: '#c79bff' }),
        Object.assign(door('toGreen', 51, ['green1', 'back'], '⑦ 綠色之城'), { color: '#3fd6b0' }),
        kingDoor(56, S)
      ],
      objs: [
        seal(12, 'mix', 's_hubMix', { label: '混合霧牆', color: '#b8c4cf',
          rows: [['成分', '水氣、塵埃、氮氣與氧氣'], ['組成比例', '不固定，隨溼度與地點改變'], ['分離', '靜置、過濾就能讓霧氣散開']],
          h: ['它由幾種成分構成？比例固定嗎？', '組成不固定、各成分能用物理方法分開：混合物。'],
          msg: '霧牆散開了：它只是水氣、塵埃和空氣混在一起。前面是「② 週期長廊」。' }),
        seal(22, 'nob', 's_hubNob', { label: '霓虹燈閘', color: '#ff9ad5',
          rows: [['燈管內氣體', '單原子分子，常溫為氣體'], ['電子組態', '2, 8（最外層已填滿）'], ['化性', '極不活潑，通電發出紅橙色光']],
          h: ['最外層電子填滿，代表它屬於哪一族？', '最外層填滿、化性極不活潑：第 18 族鈍氣（這是氖 Ne）。'],
          msg: '氖氣被點亮，燈閘打開了。前面是「③ 鍵結熔爐」，化學鍵的區域。' }),
        seal(36, 'hf', 's_hubCoal', { label: '碳粉牆 6 g', f: 'C', color: '#8a8f9c',
          rows: [['樣品', '6 g 的碳粉'], ['原子量', 'C = 12'], ['規則', '用對應莫耳數的模組才能打碎']],
          h: ['莫耳數 = 質量 ÷ 原子量。這個模組在「④ 計量工坊」。', '6 ÷ 12 = ？'],
          msg: '碳粉牆散開了：6 ÷ 12 = 0.5 莫耳。前面是「⑤ 熱焰迴廊」。' }),
        seal(43, 'phy', 's_hubIce', { label: '融冰水幕', f: 'H₂O', color: '#bfe6ff',
          rows: [['變化', 'H₂O(s) → H₂O(l)'], ['新物質', '沒有，都是 H₂O'], ['能量變化', '吸收熱量']],
          h: ['有沒有新物質生成？需要的模組在「⑤ 熱焰迴廊」。', '化學式不變，只有狀態改變：物理變化。'],
          msg: '水幕散開了：冰熔化只是狀態改變。前面是「⑥ 溶液深淵」。' }),
        seal(49, 'acid', 's_hubRain', { label: '酸雨簾', f: 'pH 4.2', color: '#d8c46a',
          rows: [['成分', '雨水，溶有 SO₂ 與氮氧化物'], ['石蕊試紙', '藍色變紅色'], ['pH', '4.2（正常雨水約 5.6）']],
          h: ['看 pH 和石蕊試紙。需要的模組在「⑥ 溶液深淵」。', 'pH 小於 7：酸性。'],
          msg: '酸雨停了。它來自 SO₂ 與氮氧化物，不是 CO₂。前面是「⑦ 綠色之城」。' })
      ],
      enemies: []
    });
  }
});
Object.assign(INTRO, {
  central: '歡迎來到中央實驗室，我是學長。高一化學的七個區域都從這裡出發。先走進左邊的「① 原子塔」，站在門前按 ↓。卡關時按 H 找我，答錯不會扣任何東西。'
});

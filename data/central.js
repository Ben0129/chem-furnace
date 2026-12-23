/* 中央實驗室：連接所有區域的大廳 */
'use strict';
Object.assign(ROOMS, {
  central() {
    const r = mk(60, 17);
    shell(r, 60);
    fill(r, 9, 11, 2, 1); fill(r, 29, 11, 3, 1); fill(r, 35, 9, 2, 1); fill(r, 41, 11, 3, 1); fill(r, 47, 9, 2, 1);
    return Object.assign(r, {
      theme: { top: '#121626', bot: '#1d1a2c', glow: '#7fb4ff', tint: '#a8b4d8' }, name: '中央實驗室',
      mods: ['mix', 'nob', 'hf'], // 只列出打開這裡的封印會用到的模組
      doors: [
        door('start', 2, null, '', true),
        Object.assign(door('toAtom', 6, ['atom1', 'back'], '① 原子塔'), { color: '#6fd3ff' }),
        Object.assign(door('toPeriod', 16, ['per1', 'back'], '② 週期長廊'), { color: '#c9a0ff' }),
        Object.assign(door('toBond', 26, ['hall', 'start'], '③ 鍵結熔爐'), { color: '#ff7a3c' }),
        Object.assign(door('toCalc', 32, ['calc1', 'back'], '④ 計量工坊'), { color: '#ffc857' }),
        Object.assign(door('toHeat', 40, ['heat1', 'back'], '⑤ 熱焰迴廊'), { color: '#ff7847' }),
        ldoor('toSol', 46, '⑥ 溶液深淵', '「溶液深淵」（濃度、酸鹼、氧化還原）還在建造中，下一批開放。'),
        ldoor('toGreen', 51, '⑦ 綠色之城', '「綠色之城」（化學與能源、永續）還在建造中，下一批開放。'),
        ldoor('toKing', 56, '迷思之王', '七個區域都完成後，迷思之王的大門才會打開。')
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
          msg: '碳粉牆散開了：6 ÷ 12 = 0.5 莫耳。前面是「⑤ 熱焰迴廊」。' })
      ],
      enemies: []
    });
  }
});
Object.assign(INTRO, {
  central: '歡迎來到中央實驗室，我是學長。高一化學的七個區域都從這裡出發。先走進左邊的「① 原子塔」，站在門前按 ↓。卡關時按 H 找我，答錯不會扣任何東西。'
});

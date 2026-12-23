/* 怪物的動作模組：依物質的性質決定瓶子怎麼動。
   ACTS[id] = { name, c(顏色), why(化學原因), tip(應對方法), subs(屬於這一類的物質) }；動作邏輯在 js/engine.js 的 ACT。
   新增物質時，把它的 key 加進其中一類的 subs。 */
'use strict';
const ACTS = {
  brittle: { name: '脆晶衝撞', c: '#4db8ff', why: '離子晶體硬而脆，受力後層與層錯位，同電荷離子互斥而裂開。', tip: '引它衝撞。撞停後晶體裂開，這時命中威力加倍。',
    subs: ['NaCl', 'KCl', 'MgO', 'CaO', 'CaCl2', 'NaOH', 'NH4Cl', 'NaCl_m'] },
  hard: { name: '網狀硬殼', c: '#a8f0ff', why: '原子以共價鍵連成整片立體網，非常堅硬。', tip: '硬殼閉合時打不動，等它張開再攻擊。',
    subs: ['C_dia', 'SiO2'] },
  slide: { name: '層狀滑移', c: '#9aa6ba', why: '石墨呈層狀，層與層之間作用力弱，容易滑動。', tip: '它停一下、滑一段，趁停頓時攻擊。',
    subs: ['C_gra'] },
  soft: { name: '軟晶融化', c: '#bfe6ff', why: '分子晶體靠微弱的分子間作用力聚集，質軟、熔點較低。', tip: '每次命中都會讓它變軟、變慢。',
    subs: ['H2O', 'Glu', 'S8', 'Sucrose'] },
  sublime: { name: '昇華隱形', c: '#b79be0', why: '分子間作用力弱，固態能直接變成氣態。', tip: '變成蒸氣時會穿過攻擊，等它凝回固態再打。',
    subs: ['CO2', 'I2', 'I_p'] },
  drift: { name: '氣體飄散', c: '#cfe9e0', why: '常溫是氣體，粒子之間距離大，會四處擴散。', tip: '它忽高忽低，等它飄低，或跳起來打。',
    subs: ['HCl', 'CH4', 'NH3', 'O2_m', 'O3', 'CO2_m'] },
  flow: { name: '液體流動', c: '#7fc4ff', why: '常溫是液體，沒有固定形狀，會流動。', tip: '它壓扁後會往前湧，抓準落地的時機。',
    subs: ['EtOH', 'Hg', 'H2O_m'] },
  conduct: { name: '導電脈衝', c: '#ffd23f', why: '金屬有自由電子，固態就能導電。', tip: '它會沿地面送出電子脈衝，跳過去。',
    subs: ['Fe', 'Cu', 'Al', 'Zn', 'Ag', 'Au', 'W', 'Cu_m', 'Alloy'] },
  react: { name: '活潑爆衝', c: '#ff7a6b', why: '鹼金屬容易失去價電子，活性大：Li < Na < K。', tip: '活性愈大，跳得愈快愈急。',
    subs: ['Na', 'Li', 'Na_p', 'K'] },
  grab: { name: '搶電子追擊', c: '#e8e05a', why: '還差 1 個電子就填滿最外層，容易得到電子：F > Cl > Br。', tip: '靠近就會被追。活性愈大，追得愈快。',
    subs: ['F', 'Cl_p', 'Br'] },
  inert: { name: '惰性漂浮', c: '#ff7bd5', why: '最外層電子已填滿，極不活潑。', tip: '它不理你，碰到也沒有反應，慢慢瞄準就好。',
    subs: ['He', 'Ne', 'Ar', 'Xe'] },
  separate: { name: '分離重組', c: '#9ee37d', why: '各成分只是混在一起，可以用物理方法分開。', tip: '它會分成兩份再合起來，打哪一份都有效。',
    subs: ['Air', 'Brine', 'Mineral', 'Muddy'] }
};
for (const id in ACTS) for (const s of ACTS[id].subs) SUBST[s].act = id;

/* 活性等級：數字愈大，動作愈快 */
const ACT_LV = { Li: 1, Na: 2, Na_p: 2, K: 3, Br: 1, Cl_p: 2, F: 3 };
/* 常溫是氣體，追擊時用飄的 */
const ACT_FLY = ['F', 'Cl_p'];
/* 分離成兩份時，第二份的顏色 */
const ACT_SPLIT = { Air: '#8fb8f0', Brine: '#ffffff', Mineral: '#e9dcc0', Muddy: '#cfeaf5' };

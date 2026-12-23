/* 怪物的動作模組：依物質的性質決定瓶子怎麼動。
   ACTS[id] = { name, c(顏色), why(化學原因), tip(應對方法), subs(屬於這一類的物質) }；動作邏輯在 js/engine.js 的 ACT。
   新增物質時，把它的 key 加進其中一類的 subs。 */
'use strict';
const ACTS = {
  brittle: { name: '脆晶衝撞', c: '#4db8ff', why: '離子晶體硬而脆，受力後層與層錯位，同電荷離子互斥而裂開。', tip: '引它衝撞。撞停後晶體裂開，這時命中威力加倍。',
    subs: ['NaCl', 'KCl', 'MgO', 'CaO', 'CaCl2', 'NaOH', 'NH4Cl', 'NaCl_m', 'q_NaCl', 'q_NaOH'] },
  hard: { name: '網狀硬殼', c: '#a8f0ff', why: '原子以共價鍵連成整片立體網，非常堅硬。', tip: '硬殼閉合時打不動，等它張開再攻擊。',
    subs: ['C_dia', 'SiO2'] },
  slide: { name: '層狀滑移', c: '#9aa6ba', why: '石墨呈層狀，層與層之間作用力弱，容易滑動。', tip: '它停一下、滑一段，趁停頓時攻擊。',
    subs: ['C_gra', 'q_C'] },
  soft: { name: '軟晶融化', c: '#bfe6ff', why: '分子晶體靠微弱的分子間作用力聚集，質軟、熔點較低。', tip: '每次命中都會讓它變軟、變慢。',
    subs: ['H2O', 'Glu', 'S8', 'Sucrose'] },
  sublime: { name: '昇華隱形', c: '#b79be0', why: '分子間作用力弱，固態能直接變成氣態。', tip: '變成蒸氣時會穿過攻擊，等它凝回固態再打。',
    subs: ['CO2', 'I2', 'I_p'] },
  drift: { name: '氣體飄散', c: '#cfe9e0', why: '常溫是氣體，粒子之間距離大，會四處擴散。', tip: '它忽高忽低，等它飄低，或跳起來打。',
    subs: ['HCl', 'CH4', 'NH3', 'O2_m', 'O3', 'CO2_m', 'q_CO2', 'q_O2', 'q_O2n', 'q_N2', 'q_H2', 'q_NH3'] },
  flow: { name: '液體流動', c: '#7fc4ff', why: '常溫是液體，沒有固定形狀，會流動。', tip: '它壓扁後會往前湧，抓準落地的時機。',
    subs: ['EtOH', 'Hg', 'H2O_m', 'q_H2O', 'q_H2On', 's_lemon', 's_vin', 's_soda', 's_dil', 's_soap', 's_NH3', 's_bak', 's_salt', 's_sug', 's_alc', 's_pure', 's_mixn'] },
  conduct: { name: '導電脈衝', c: '#ffd23f', why: '金屬有自由電子，固態就能導電。', tip: '它會沿地面送出電子脈衝，跳過去。',
    subs: ['Fe', 'Cu', 'Al', 'Zn', 'Ag', 'Au', 'W', 'Cu_m', 'Alloy', 'q_Al'] },
  react: { name: '活潑爆衝', c: '#ff7a6b', why: '鹼金屬容易失去價電子，活性大：Li < Na < K。', tip: '活性愈大，跳得愈快愈急。',
    subs: ['Na', 'Li', 'Na_p', 'K'] },
  grab: { name: '搶電子追擊', c: '#e8e05a', why: '還差 1 個電子就填滿最外層，容易得到電子：F > Cl > Br。', tip: '靠近就會被追。活性愈大，追得愈快。',
    subs: ['F', 'Cl_p', 'Br'] },
  inert: { name: '惰性漂浮', c: '#ff7bd5', why: '最外層電子已填滿，極不活潑。', tip: '它不理你，碰到也沒有反應，慢慢瞄準就好。',
    subs: ['He', 'Ne', 'Ar', 'Xe', 'q_He'] },
  separate: { name: '分離重組', c: '#9ee37d', why: '各成分只是混在一起，可以用物理方法分開。', tip: '它會分成兩份再合起來，打哪一份都有效。',
    subs: ['Air', 'Brine', 'Mineral', 'Muddy'] },
  burst: { name: '放熱噴焰', c: '#ff7847', why: '反應把能量釋放到周圍，周圍溫度上升。', tip: '它震動後會向兩側噴出熱浪，跳起來躲開。',
    subs: ['h_CH4', 'h_Fe', 'h_neu', 'h_CaO', 'h_resp'] },
  chill: { name: '吸熱降溫', c: '#66c8ff', why: '反應從周圍吸收能量。', tip: '靠近它時能量被吸走，你會變慢。保持距離攻擊。',
    subs: ['h_CaCO3', 'h_elec', 'h_photo', 'h_cold'] },
  phase: { name: '三態變換', c: '#c3b6e8', why: '只有狀態改變，粒子還是同一種。', tip: '它在固、液、氣之間變換，怎麼變都打得到。',
    subs: ['h_melt', 'h_vap', 'h_cond', 'h_subl'] },
  corrode: { name: '腐蝕滴液', c: '#e6d36a', why: '強酸與強鹼幾乎完全解離，H⁺ 或 OH⁻ 濃度高，腐蝕性強。', tip: '它會在地上留下腐蝕液，跳過去，或等它乾掉。',
    subs: ['s_HCl', 's_NaOH', 's_lime'] },
  give: { name: '釋出電子', c: '#ffb03b', why: '被氧化的物質會失去電子。', tip: '它震動後往兩側送出電子，跳起來躲開。',
    subs: ['r_Mg', 'r_Fe', 'r_Zn', 'r_Na', 'r_VC'] },
  take: { name: '吸引電子', c: '#c79bff', why: '被還原的物質會得到電子。', tip: '靠近時會被慢慢拉過去，往反方向走就能掙脫。',
    subs: ['r_Cu', 'r_Cl', 'r_OCl', 'r_Ag'] },
  renew: { name: '持續補充', c: '#6fd36a', why: '再生能源能在短時間內不斷補充。', tip: '停手太久它就會恢復，要連續命中。',
    subs: ['e_solar', 'e_wind', 'e_hydro', 'e_geo', 'e_bio'] },
  deplete: { name: '愈用愈少', c: '#b08968', why: '非再生能源存量有限，用掉就難以補充。', tip: '它每噴一次能量就縮小一點，用完就只能慢慢走。',
    subs: ['e_coal', 'e_oil', 'e_gas', 'e_nuc', 'e_ice'] },
  clean: { name: '零廢棄', c: '#3fd6b0', why: '從源頭減少廢棄物，不留下有害物質。', tip: '它不會留下任何東西，碰到也沒事。',
    subs: ['g_add', 'g_h2o2', 'g_eoN', 'g_sco2', 'g_ibu', 'g_enz'] },
  waste: { name: '沿路排放', c: '#d6a03f', why: '製程產生副產物或有害廢液。', tip: '它邊走邊留下廢液，看準空隙跳過去。',
    subs: ['g_dcm', 'g_eoO', 'g_treat', 'g_h2'] }
};
for (const id in ACTS) for (const s of ACTS[id].subs) SUBST[s].act = id;

/* 活性等級：數字愈大，動作愈快 */
const ACT_LV = { Li: 1, Na: 2, Na_p: 2, K: 3, Br: 1, Cl_p: 2, F: 3 };
/* 常溫是氣體，追擊時用飄的 */
const ACT_FLY = ['F', 'Cl_p'];
/* 分離成兩份時，第二份的顏色 */
const ACT_SPLIT = { Air: '#8fb8f0', Brine: '#ffffff', Mineral: '#e9dcc0', Muddy: '#cfeaf5' };

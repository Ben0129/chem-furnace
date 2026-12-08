/* 共用資料登錄表與房間工具。各區域的資料檔（data/*.js）把內容加進這些表，js/engine.js 最後載入。 */
'use strict';
const T = 32, FLOOR = 15 * T;

/* 模組（攻擊方式）：{ name, c(顏色), glyph(彈丸上的字) } */
const BT = {};
/* 取得模組時的概念卡 */
const CONCEPT = {};
/* 試劑瓶（敵人）物質資料。fs 指定觀察欄位組（FIELDSETS 的 key），type 是能擊破它的模組 */
const SUBST = {};
/* 迷思卡 { wrong, right } */
const MYTHS = {};
/* 筆記 { title, text } */
const ADV = {};
/* 工作台謎題 */
const PUZ = {};
/* 房間：ROOMS[id](S) 回傳房間物件 */
const ROOMS = {};
/* 第一次進房間時學長說的話 */
const INTRO = {};
/* 場景物件的觀察資料 */
const OBJINFO = {};
/* 概念卡上的小圖（SVG 字串） */
const FIG = {};
/* 觀察欄位組：[[欄位, 標題], ...] */
const FIELDSETS = {};
/* 區域：{ id, name, color, rooms, mods, groups, subs, myths, advs } */
const REGIONS = [];

function mk(w, h) { return { w, h, g: new Uint8Array(w * h) }; }
function fill(r, c, rw, cw, ch, v = 1) {
  for (let y = rw; y < rw + ch; y++) for (let x = c; x < c + cw; x++) if (x >= 0 && x < r.w && y >= 0 && y < r.h) r.g[y * r.w + x] = v;
}
function shell(r, w) { fill(r, 0, 0, w, 3); fill(r, 0, 15, w, 2); fill(r, 0, 0, 1, 17); fill(r, w - 1, 0, 1, 17); }
function door(id, col, to, label, hidden) { return { id, x: col * T, y: FLOOR - 64, w: 40, h: 64, to, label, hidden: !!hidden }; }
/* 尚未開放的門：互動時只顯示訊息 */
function ldoor(id, col, label, msg) { return Object.assign(door(id, col, null, label), { locked: msg || '這一區還在建造中，下一批開放。' }); }
function altar(mod, col) { return { t: 'altar', mod, x: col * T, y: FLOOR - 56, w: 40, h: 56 }; }
function anchor(col, row) { return { t: 'anchor', x: col * T, y: row * T, type: 'cov' }; }
function bench(col, puz, label) { return { t: 'bench', puz, label, x: col * T, y: FLOOR - 48, w: 48, h: 48 }; }
function crest(col, flag, label, msg) { return { t: 'crest', flag, label, msg, x: col * T, y: FLOOR - 60, w: 36, h: 60 }; }
function pgate(col, flag, label, hints) {
  return { t: 'gate', x: col * T, y: 3 * T, w: T, h: 12 * T, type: null, flag, label, amt: 0,
    info: { name: label, f: '', type: null, rows: [['狀態', '封鎖中'], ['解法', '解開前方的工作台或讓電子躍遷到目標能階']], h: hints || ['這道閘門不會被攻擊打開。看看前方有沒有工作台或氫原子。', '走到工作台前按 ↓ 操作；氫原子則用光子模組激發。'] } };
}
/* 封印：用正確的模組攻擊才會解開。need 是正確模組，col 是封印的顏色（只是外觀） */
function seal(col, need, flag, o) {
  return { t: 'seal', x: col * T, y: 3 * T, w: T, h: 12 * T, need, flag, label: o.label, msg: o.msg, col: o.color || '#9aa0b0', amt: 0,
    info: { name: o.label, f: o.f || '', type: need, rows: o.rows, h: o.h } };
}
function hatom(col, n0, goal, flag) { return { t: 'hatom', x: (col + 0.5) * T, y: FLOOR - 50, r: 54, n0, n: n0, goal, flag, timer: 0, ion: 0, done: false }; }
function en(sub, c0, c1, o = {}) { return Object.assign({ sub, c0, c1 }, o); }

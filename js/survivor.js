/* 化學倖存者：俯視角的倖存者引擎。題材來自 data/*.js，關卡設定在 data/sv_*.js。 */
(() => {
'use strict';
const ORDER = ['atom', 'period', 'bond', 'calc', 'heat', 'sol', 'green', 'king', 'endless'];
let ST = SV_STAGES.bond;
/* 每個模組屬於哪個單元、和誰一組（作答時只列同一組）、武器設定 */
const UNIT = {}, GROUP = {}, WEAPON = {}, QS = {};
for (const id of ORDER) { const u = SV_STAGES[id]; if (u.mix) continue; u.mods.forEach(m => { UNIT[m] = u; WEAPON[m] = u.weapon[m]; }); u.groups.forEach(g => g.forEach(m => { GROUP[m] = g; })); Object.assign(QS, u.qs); }
const poolOf = m => [...new Set(UNIT[m].easy[m].concat(UNIT[m].trick.filter(k => SUBST[k].type === m)))];
const bossDef = u => { const b = ROOMS[u.boss]({ flags: {} }).boss; return b; };
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const quote = t => '「' + String(t).replace(/「/g, '『').replace(/」/g, '』') + '」';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
if (touch) document.documentElement.classList.add('touch');
const LABEL = k => (UNIT[SUBST[k].type].label || {})[k] || SUBST[k].f;
const flat = k => LABEL(k).replace('|', ' ');
/* 頭目有時會把名字藏起來，要從資料判斷 */
const hidden = k => !!(boss && boss.sub === k && (boss.def.phases[boss.ph].hide || []).includes('name'));
const NAME = k => hidden(k) ? SUBST[k].unk || '未知物質' : SUBST[k].name;
const FORM = k => hidden(k) ? '？' : SUBST[k].f;
const FS = k => SUBST[k].fs || 'bond', askOf = k => SV_ASK[FS(k)];

/* ============ 存檔與音效 ============ */
const KEY = 'chem-survivor-v1';
let save = { seen: {}, miss: {}, st: {}, stage: 'atom', muted: false, pace: 'mid' };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
if (!SV_PACE[save.pace]) save.pace = 'mid';
if (!SV_STAGES[save.stage]) save.stage = 'atom';
/* 試作版的紀錄併到化學鍵 */
if (save.runs) { save.st.bond = save.st.bond || { runs: save.runs, best: save.best || 0 }; save.stage = 'bond'; delete save.runs; delete save.best; }
const rec = () => save.st[ST.id] = save.st[ST.id] || { runs: 0, best: 0 };
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
let ac = null, lastBeep = {};
function initAudio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} }
function beep(f, d = .1, type = 'square', v = .03, slide = 0) {
  if (save.muted || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d);
}
/* 同一種音效有最短間隔，敵人多時才不會吵成一片 */
function snd(k, gap, ...a) { const n = performance.now(); if (n - (lastBeep[k] || 0) < gap) return; lastBeep[k] = n; beep(...a); }
const tune = (fs, gap = 80) => fs.forEach((f, i) => setTimeout(() => beep(f, .15, 'triangle', .045), i * gap));

/* ============ 狀態 ============ */
const WAVE = 18, RANGE = 370;
let WAVES = 8, puds = [], scene = 'title', G, P, foes, shots, eshots, gems, fx, boss, tgt = null, focus = null, J = null, time = 0, shake = 0, ghostT = 0, sideT = 0, dlgLock = 0;
const keys = {};
let stick = null;

/* 出場順序：優先放沒看過與之前判斷錯的物質，並讓每個模組都輪得到 */
const weigh = k => Math.random() + (save.miss[k] || 0) * .5 + (save.seen[k] ? 0 : .35);
const heavy = list => { const w = {}; list.forEach(k => { w[k] = weigh(k); }); return list.slice().sort((a, b) => w[b] - w[a]); };
function makeOrder(st) {
  const used = {}, out = []; st.mods.forEach(m => { used[m] = 0; });
  const add = k => { out.push(k); used[SUBST[k].type]++; };
  const least = list => { const c = list.filter(k => !out.includes(k)), low = Math.min(...c.map(k => used[SUBST[k].type])); return c.filter(k => used[SUBST[k].type] === low); };
  if (!rec().runs) st.first.forEach(add);
  else for (const m of shuffle(st.mods).slice(0, 3)) add(heavy(st.easy[m])[0]);
  const easy = [].concat(...st.mods.map(m => st.easy[m])); add(heavy(least(easy))[0]);
  const tail = []; while (tail.length < 4) { const k = heavy(least(st.trick))[0]; tail.push(k); add(k); }
  /* 後段相鄰兩波盡量不同類 */
  const t = shuffle(tail); for (let i = 1; i < 3; i++) if (SUBST[t[i]].type === SUBST[t[i - 1]].type) [t[i], t[i + 1]] = [t[i + 1], t[i]];
  return out.slice(0, 4).concat(t);
}
/* 總複習：每個單元一波，用上該單元全部的模組，每波最多 3 種不同類的物質 */
function makeMix(st) {
  return st.mix.map(id => { const u = SV_STAGES[id], mods = u.mods, subs = shuffle(mods).slice(0, 3).map(m => heavy(poolOf(m))[0]); return { mods, subs }; });
}
/* ============ 無盡模式：每一輪七個單元各一波，最後迷思之王出場一次 ============ */
const haste = () => ST.endless ? 1.1 + Math.min(.5, Math.max(0, G.wave) * .016) : 1;
/* 這場判斷錯過的優先，常出現的往後排 */
const seek = list => { const w = {}; list.forEach(k => { w[k] = weigh(k) + (G.miss[k] || 0) * .5 - (G.times[k] || 0) * .35; }); const k = list.slice().sort((a, b) => w[b] - w[a])[0]; G.times[k] = (G.times[k] || 0) + 1; return k; };
function nextEndless() {
  if (!G.queue.length) {
    if (G.wave >= 0 && !G.kinged) { G.kinged = true; startBoss(); return; }
    G.kinged = false; G.queue = shuffle(ST.mix); if (G.queue[0] === G.lastU) G.queue.push(G.queue.shift());
  }
  const u = SV_STAGES[G.lastU = G.queue.shift()], subs = shuffle(u.mods).slice(0, 3).map(m => seek(poolOf(m)));
  G.mix.push({ mods: u.mods, subs }); G.order.push(subs[0]); G.think = u.think || 1;
  G.next = G.t + Math.max(8, 11.5 - G.lap * .8) * Math.sqrt(G.think); startWave(G.wave + 1);
}
/* 從所有守關者的迷思裡挑一個，先挑這場錯過的，用完才重複 */
function endlessBoss() {
  const all = [].concat(...ST.mix.concat('king').map(id => bossDef(SV_STAGES[id]).phases)); let c = all.filter(p => !G.kings.includes(p.mythId)); if (!c.length) { G.kings = []; c = all; }
  const bad = c.filter(p => G.miss[p.sub] || G.qmiss[p.mythId] || Object.keys(G.miss).some(k => SUBST[k].mythId === p.mythId)), p = pick(bad.length ? bad : c), u = UNIT[SUBST[p.sub].type];
  G.kings.push(p.mythId); G.think = u.think || 1; return Object.assign({}, bossDef(ST), { phases: [Object.assign({}, p, { mods: p.mods || u.mods })] });
}
function lapDone(id) {
  boss = null; foes = []; tgt = focus = null; J = null; G.lap++; if (G.downs > G.eased) G.eased++; G.next = G.t + .3; G.grace = 9; G.active = []; hudBoss(); $('side').hidden = true; sideT = 0; hudTarget(); bank(); persist();
  openDlg('dlg', { k: 'level', q: { t: 'myth', id, head: '迷思之王退場了' }, bad: [], tip: '', ord: shuffle([0, 1, 2]) }); dlgLock = performance.now() + 600;
}
const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const bank = () => { const r = rec(); r.best = Math.max(r.best, G.kills); if (ST.endless) { r.t = Math.max(r.t || 0, Math.floor(G.t)); r.run = Math.max(r.run || 0, G.runMax); } return r; };
/* 無盡模式的地板跟著單元換 */
const look = () => ST.endless && scene !== 'title' ? UNIT[G.mods[0]] : ST;
const paint = () => { floorPat = null; document.documentElement.style.setProperty('--ember', look().color); };

function newGame() {
  const mix = ST.endless ? [] : ST.mix ? makeMix(ST) : null; WAVES = mix ? mix.length : 8;
  G = { pace: SV_PACE[save.pace], t: 0, wave: -1, hp: 5, max: 5, xp: 0, need: 6, lv: 1, kills: 0, mods: mix && mix[0] ? mix[0].mods : ST.mods, mix, sel: null, mod: {}, evo: {}, pas: {}, miss: {}, qmiss: {}, met: {}, rts: [], quick: 0, downs: 0,
    order: mix ? mix.map(w => w.subs[0]) : makeOrder(ST), active: [], spawnT: 0, grace: 2.5, cd: 0, asked: {}, tut: !mix && !rec().runs, pulse: 0, pud: 0, over: false, think: ST.think || 1, all: ST.endless ? 2 : 1, allEvo: false,
    queue: [], times: {}, kings: [], next: 0, lap: 0, eased: 0, run: 0, runMax: 0 };
  if (ST.endless) G.need = 14;
  G.sel = G.mods[0]; Object.keys(WEAPON).forEach(m => { G.mod[m] = G.all; }); Object.keys(SV_PASSIVE).forEach(k => { G.pas[k] = 0; });
  P = { x: 0, y: 0, vx: 0, vy: 0, face: 1, aim: 0, inv: 0, step: 0, gx: -40, gy: -30, recoil: 0, px: 0, py: 0, cold: 0 };
  foes = []; shots = []; eshots = []; gems = []; fx = []; puds = []; boss = null; tgt = focus = null; J = null; shake = 0;
}

/* ============ 敵人 ============ */
/* 難度進度，第一波 0，最後一波 9 */
const prog = () => ST.endless ? Math.min(9, 2.5 + Math.max(0, G.wave) * .4) : Math.max(0, G.wave) * 9 / (WAVES - 1);
function spawnAt(sub, x, y, o = {}) {
  const s = SUBST[sub], w = prog(), hp = 17 * (1 + w * (ST.mods.length > 3 ? .13 : .17)) * (ST.endless ? 1 + clamp(G.wave - 14, 0, 40) * .03 : 1);
  foes.push(Object.assign({ sub, type: s.type, act: s.act || 'soft', x, y, vx: 0, vy: 0, r: 19, hp, max: hp, v: (rnd(42, 54) + w * 1.3) * ((ST.endless ? UNIT[s.type].v : ST.v) || 1), sz: 1, off: 0, last: -9, dir0: rnd(0, 6.283), t: Math.random() * 6, tm: rnd(.6, 2.4), st: 'move', hurt: 0, slow: 0, hold: 0, dir: 1, ph: Math.random() * 6.3 }, o));
}
const ring = a => { const d = Math.hypot(V.w, V.h) / 2 + 40; const c = Math.cos(a), s = Math.sin(a), k = Math.min(1, Math.min((V.w / 2 + 50) / Math.max(.001, Math.abs(c) * d), (V.h / 2 + 60) / Math.max(.001, Math.abs(s) * d))); return [P.x + c * d * k, P.y + s * d * k]; };
function cluster(sub, n) { const a = rnd(0, 6.283), [x, y] = ring(a); for (let i = 0; i < n; i++) spawnAt(sub, x + rnd(-90, 90) + Math.cos(a) * 60, y + rnd(-90, 90) + Math.sin(a) * 60); }
function setMods(mods) {
  if (G.mods === mods) return; G.mods = mods;
  /* 換單元：上一個單元的瓶子已經打不到，直接清掉 */
  foes.forEach(e => burstFx(e.x, e.y - 20, '#9aa0b0', 5)); foes = []; shots = []; puds = []; tgt = focus = null;
  if (!mods.includes(G.sel)) G.sel = mods[0]; J = null; hudMods(); hudTarget(); if (ST.endless) paint();
}
function startWave(i) {
  G.wave = i; const k = G.order[i];
  if (G.mix) {
    setMods(G.mix[i].mods); const n = i < 1 && !ST.endless ? 2 : G.pace.three > 9 ? 2 : 3; G.active = G.mix[i].subs.slice(0, n); G.active.forEach(x => { G.met[x] = true; });
    if (ST.endless) { const u = UNIT[SUBST[k].type]; G.grace = .4; sideCard(k, 5); fx.push({ k: 'big', s: u.no + ' ' + u.name, c: u.color, t: 1.5 }); beep(520, .12, 'triangle', .04, 200); if (!i) say('模組會跟著單元換，愈打愈快。想停就按暫停，選「結束這場」。', 7); return; }
    G.grace = 1.8; sideCard(k); say(UNIT[SUBST[k].type].no + ' ' + UNIT[SUBST[k].type].name + '：模組換成' + G.mods.map(m => BT[m].name).join('、') + '。', 5); return;
  }
  const prev = G.order.slice(0, i), other = shuffle(prev).sort((a, b) => (G.miss[b] || 0) - (G.miss[a] || 0));
  const diff = other.filter(x => SUBST[x].type !== SUBST[k].type);
  G.active = i < G.pace.two ? [k] : i < G.pace.three ? [k, diff[0]] : [k, diff[0], diff.find(x => SUBST[x].type !== SUBST[diff[0]].type) || other.find(x => x !== diff[0])];
  G.grace = i < 3 ? 1.8 : 1; G.met[k] = true;
  if (G.tut && i < 3) openIntro(k); else sideCard(k);
}
function chooseSub() { const a = G.active; if (a.length === 1) return a[0]; const r = Math.random(); return r < .5 ? a[0] : a.length === 2 || r < .76 ? a[1] : a[2]; }
/* 護盾用完過幾次，之後的敵人就少一點、慢一點 */
const ease = () => Math.min(.5, (G.downs - G.eased) * .13);
function updateSpawn(dt) {
  if (boss) {
    boss.add = (boss.add || 3) - dt;
    /* 小怪和頭目同一類：判斷對了，兩邊一起打 */
    if (boss.add <= 0 && foes.length < 9) { boss.add = 7; const all = poolOf(boss.type).filter(k => k !== boss.sub), same = all.filter(k => G.met[k]); cluster(pick(same.length ? same : all), 4); }
    return;
  }
  if (G.grace > 0) { G.grace -= dt; if (G.grace <= 0 && ST.endless) G.active.forEach(k => cluster(k, Math.round((3 + prog() * .4) * G.pace.cap))); else if (G.grace <= 0) cluster(G.order[G.wave], Math.round((8 + prog()) * Math.sqrt(G.pace.cap))); return; }
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    const w = prog(); G.spawnT = (ST.endless ? Math.max(.34, .85 - w * .055) : Math.max(.5, 1.2 - w * .065)) * G.pace.iv;
    const cap = Math.min(60, 20 + w * 4.4) * G.pace.cap * (1 - ease());
    if (foes.length < cap) { const n = 1 + Math.floor(w / 3); if (Math.random() < (G.active.length > 1 ? .5 : .22)) cluster(chooseSub(), n + 4); else for (let i = 0; i < n; i++) { const [x, y] = ring(rnd(0, 6.283)); spawnAt(chooseSub(), x, y); } }
  }
}
/* 依物質性質移動：沿用動作圖鑑的分類 */
function moveFoe(e, dt) {
  e.t += dt; e.tm -= dt; e.hurt = Math.max(0, e.hurt - dt); e.slow = Math.max(0, e.slow - dt); e.hold = Math.max(0, e.hold - dt);
  const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  let v = e.v * G.pace.v * haste() * (1 - ease() * .5), mx = ux, my = uy; e.ghost = false; e.guard = false; e.sq = 0;
  switch (e.act) {
    case 'brittle':
      if (e.st === 'move') { if (e.tm <= 0 && d < 185) { e.st = 'wind'; e.tm = .6; } }
      else if (e.st === 'wind') { v = 0; if (e.tm <= 0) { e.st = 'dash'; e.tm = .55; e.dx = ux; e.dy = uy; } }
      else if (e.st === 'dash') { mx = e.dx; my = e.dy; v = 245; if (e.tm <= 0) { e.st = 'crack'; e.tm = 1.5; burstFx(e.x, e.y, '#dfeeff', 5); } }
      else { v = 0; if (e.tm <= 0) { e.st = 'move'; e.tm = rnd(1.5, 3); } }
      break;
    case 'hard': if (e.tm <= 0) { e.st = e.st === 'shut' ? 'move' : 'shut'; e.tm = e.st === 'shut' ? 1.2 : 2.6; } e.guard = e.st === 'shut'; v *= e.guard ? .35 : .85; break;
    case 'slide': if (e.tm <= 0) { e.st = e.st === 'slide' ? 'move' : 'slide'; e.tm = e.st === 'slide' ? .55 : 1; } v = e.st === 'slide' ? 165 : 16; break;
    case 'soft': v *= .55 + .45 * e.hp / e.max; e.sq = (1 - e.hp / e.max) * .3; break;
    case 'sublime': if (e.tm <= 0) { e.st = e.st === 'gas' ? 'move' : 'gas'; e.tm = e.st === 'gas' ? 1.1 : 2.6; } e.ghost = e.st === 'gas'; v *= e.ghost ? 1.7 : .8; break;
    case 'drift': { const s = Math.sin(e.t * 2.1 + e.ph) * .95; mx = ux - uy * s; my = uy + ux * s; v *= 1.05; break; }
    case 'flow': { const s = Math.max(0, Math.sin(e.t * 3.2)); v *= .35 + 1.5 * s; e.sq = .16 * (1 - s); break; }
    case 'conduct':
      if (e.st === 'wind') { v = 0; if (e.tm <= 0) { e.st = 'move'; e.tm = rnd(4, 7); eshots.push({ k: 'e', x: e.x, y: e.y - 12, vx: ux * 135, vy: uy * 135, r: 7, life: 3 }); } }
      else if (e.tm <= 0 && d < 290 && d > 90 && G.pulse <= 0) { e.st = 'wind'; e.tm = .6; G.pulse = 1.1; }
      break;
    case 'grab':
      if (e.st === 'dash') { v *= 1.9 + .35 * (ACT_LV[e.sub] || 1); if (e.tm <= 0) { e.st = 'move'; e.tm = rnd(1.6, 2.4); } }
      else if (e.tm <= 0 && d < 190) { e.st = 'dash'; e.tm = .75; }
      break;
    case 'inert': mx = Math.cos(e.dir0 + Math.sin(e.t * .4) * .5); my = Math.sin(e.dir0 + Math.sin(e.t * .4) * .5); if (d > 330) { mx = ux; my = uy; e.dir0 = Math.atan2(uy, ux); } v *= .8; break;
    case 'separate': e.off = 27 * clamp(Math.sin(e.t * 1.5 + e.ph) * 2, 0, 1); break;
    case 'burst':
      if (e.st === 'wind') { v = 0; if (e.tm <= 0) { e.st = 'move'; e.tm = rnd(3.5, 6); for (let i = 0; i < 6; i++) { const a = i * 1.0472 + e.ph; eshots.push({ k: 'h', x: e.x, y: e.y - 14, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 8, life: .6 }); } } }
      else if (e.tm <= 0 && d < 210 && G.pulse <= 0) { e.st = 'wind'; e.tm = .7; G.pulse = 1; }
      break;
    case 'chill': if (d < 96) P.cold = .12; break;
    case 'phase': { const q = Math.floor((e.t + e.ph) / 1.7) % 3; e.form = q; if (q === 0) v *= .6; else if (q === 1) { e.sq = .14; } else { const s = Math.sin(e.t * 2.4) * .8; mx = ux - uy * s; my = uy + ux * s; v *= 1.15; } break; }
    case 'corrode': case 'waste': if (e.tm <= 0) { e.tm = rnd(2, 3.4); if (G.pud <= 0 && d < 420) { G.pud = .4; puds.push({ x: e.x, y: e.y, r: 21, t: 3.6, c: e.act === 'waste' ? '#9a8a3c' : '#a8e04e' }); if (puds.length > 14) puds.shift(); } } v *= e.act === 'waste' ? .9 : 1; break;
    case 'give':
      if (e.st === 'wind') { v = 0; if (e.tm <= 0) { e.st = 'move'; e.tm = rnd(4, 7); const a0 = Math.atan2(uy, ux); for (const q of [-.3, .3]) eshots.push({ k: 'e', x: e.x, y: e.y - 12, vx: Math.cos(a0 + q) * 135, vy: Math.sin(a0 + q) * 135, r: 7, life: 2.4 }); } }
      else if (e.tm <= 0 && d < 280 && d > 80 && G.pulse <= 0) { e.st = 'wind'; e.tm = .6; G.pulse = 1.2; }
      break;
    case 'take': if (d < 150) { P.px -= ux * 34; P.py -= uy * 34; } break;
    case 'renew': if (time - e.last > 1.3 && e.hp < e.max) { e.hp = Math.min(e.max, e.hp + e.max * .4 * dt); if (Math.random() < dt * 5) fx.push({ k: 'txt', x: e.x + rnd(-14, 14), y: e.y - 50, s: '+', c: '#8fe88a', t: .5 }); } break;
    case 'deplete': if (e.tm <= 0 && e.sz > .66 && d < 260 && G.pulse <= 0) { e.tm = rnd(2.5, 4); G.pulse = .8; e.sz -= .12; eshots.push({ k: 's', x: e.x, y: e.y - 14, vx: ux * 95, vy: uy * 95, r: 9, life: 2 }); } v *= .4 + .6 * e.sz; break;
    case 'react': if (e.st === 'hop') { v = 185; e.air = Math.sin(clamp(e.tm / .42, 0, 1) * Math.PI) * 16; if (e.tm <= 0) { e.st = 'move'; e.tm = rnd(.5, .9); e.air = 0; } } else { v = 10; if (e.tm <= 0) { e.st = 'hop'; e.tm = .42; } } break;
  }
  /* 無盡模式：從畫面外快速進場，不用等 */
  if (ST.endless && d > 390) v = Math.max(v, 230);
  if (e.hold > 0) v = 0; if (e.slow > 0) v *= .5;
  const m = Math.hypot(mx, my) || 1;
  e.x += (mx / m * v + e.vx) * dt; e.y += (my / m * v + e.vy) * dt; e.vx *= Math.pow(.02, dt); e.vy *= Math.pow(.02, dt);
  if (Math.abs(dx) > 8) e.dir = Math.sign(dx);
  /* 離太遠的從另一側繞回來 */
  if (Math.abs(dx) > V.w * .5 + 170 || Math.abs(dy) > V.h * .5 + 190) { const [x, y] = ring(rnd(0, 6.283)); e.x = x; e.y = y; }
  if (!e.ghost && e.act !== 'inert' && e.act !== 'clean') { const q = e.off ? Math.min(Math.hypot(P.x - e.x - e.off, dy), Math.hypot(P.x - e.x + e.off, dy)) : d; if (q < 7 + e.r * e.sz) hurtPlayer(e.x, e.y); }
}
function separate() {
  /* 上下的間距比左右大，後面瓶子的標籤才不會被前面的蓋住 */
  const Q = .72;
  for (let i = 0; i < foes.length; i++) {
    const a = foes[i];
    for (let j = i + 1; j < foes.length; j++) {
      const b = foes[j], dx = b.x - a.x, dy = (b.y - a.y) * Q, m = a.r + b.r + 8;
      if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
      const d = Math.hypot(dx, dy) || 1; if (d >= m) continue;
      const k = (m - d) / d * .22; a.x -= dx * k; a.y -= dy / Q * k; b.x += dx * k; b.y += dy / Q * k;
    }
  }
}

/* ============ 頭目 ============ */
function startBoss() {
  const def = ST.endless ? endlessBoss() : bossDef(ST); foes.forEach(e => { burstFx(e.x, e.y, '#9aa0b0', 5); }); foes = []; eshots = []; puds = [];
  const [x, y] = [P.x, P.y - V.h / 2 - 90];
  boss = { boss: true, def, ph: 0, x, y, r: 48, hp: 1, max: 1, t: 0, atk: 3, inv: 1.5, hurt: 0, vx: 0, vy: 0, slow: 0, hold: 0 };
  bossPhase(0); if (ST.endless) fx.push({ k: 'big', s: def.name, c: '#ffd23f', t: 1.6 }); else say(def.name + '出現了：「' + def.taunt + '」看清楚牠現在是什麼物質。', 6); tune([220, 185, 147], 160);
}
/* 直向手機放不下說明、資料卡和頭目，破階段時改成暫停說明 */
const narrow = () => V.ph > V.pw && V.pw < 600;
function bossPhase(i) {
  const n = boss.def.phases.length, ph = boss.def.phases[i], s = SUBST[ph.sub], hp = ST.endless ? 320 + 70 * Math.min(8, G.lap) : Math.round(270 * Math.pow(3 / n, .95));
  if (ph.mods) setMods(ph.mods);
  Object.assign(boss, { ph: i, sub: ph.sub, type: s.type, hp, max: hp, inv: 1.4, atk: 2.4, add: 4 }); hudBoss(); sideCard(ph.sub, Math.min(V.pw, V.ph) > 520 ? 9999 : 12 * G.think, ph.hide || []);
}
function updateBoss(dt) {
  const b = boss; b.t += dt; b.inv = Math.max(0, b.inv - dt); b.hurt = Math.max(0, b.hurt - dt); b.atk -= dt;
  const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy) || 1;
  const v = d > 420 ? 130 : 38; b.x += dx / d * v * dt; b.y += dy / d * v * dt;
  if (b.atk <= 0) {
    const lvl = ST.endless ? Math.min(2, G.lap * .5) : b.ph / (b.def.phases.length - 1) * 2; b.atk = (2.9 - lvl * .3) / G.pace.v; const n = Math.round(8 + lvl * 2), a0 = rnd(0, 1);
    for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; eshots.push({ k: '?', x: b.x, y: b.y - 20, vx: Math.cos(a) * 112, vy: Math.sin(a) * 112, r: 11, life: 5 }); }
    snd('nova', 100, 160, .25, 'sawtooth', .04, -80);
  }
  if (d < b.r + 12) hurtPlayer(b.x, b.y);
}
function bossDown() {
  burstFx(boss.x, boss.y - 30, BT[boss.type].c, 40); shake = .4; eshots = []; tune([523, 659, 784, 1047]);
  foes.forEach(e => burstFx(e.x, e.y - 20, '#9aa0b0', 5)); foes = [];
  const ph = boss.def.phases[boss.ph], m = MYTHS[ph.mythId];
  if (ST.endless) lapDone(ph.mythId);
  else if (boss.ph < boss.def.phases.length - 1) { bossPhase(boss.ph + 1); if (narrow()) openDlg('dlg', { k: 'phase', m }); else say(m.right, 9); }
  else { boss = null; foes = []; G.over = true; G.win = 1.6; hudBoss(); say(m.right, 9); }
}

/* ============ 玩家與攻擊 ============ */
const rate = () => (ST.endless ? .4 : .5) * Math.pow(.88, G.pas.rate), power = m => 10 * (1 + .3 * (G.mod[m] - 1)) * (1 + .25 * G.pas.conc) * (G.evo[m] ? 1.35 : 1);
function hurtPlayer(x, y) {
  if (P.inv > 0 || G.over) return;
  P.inv = 1.4; G.hp--; G.hits = (G.hits || 0) + 1; shake = .22; snd('hurt', 50, 110, .2, 'square', .05, -40); hudHp();
  const d = Math.hypot(P.x - x, P.y - y) || 1; P.vx = (P.x - x) / d * 210; P.vy = (P.y - y) / d * 210;
  if (G.hp <= 0) openDown();
}
function selectMod(m) {
  if (!m || G.sel === m || !G.mods.includes(m)) return;
  G.sel = m; if (J) { J.miss = false; J.wrong = 0; J.sw = true; }
  hudMods(); beep(420 + G.mods.indexOf(m) * 110, .06, 'triangle', .04);
}
function findTarget() {
  const ok = e => e && e.hp > 0 && (e.boss || foes.includes(e)) && Math.hypot(e.x - P.x, e.y - P.y) < RANGE + (e.boss ? 90 : 0);
  if (focus && !ok(focus)) focus = null;
  if (focus) return focus;
  /* 最近的優先；正在打的那種物質多給一點距離優惠，才能一群一群處理 */
  let best = null, bs = 1e9, near = 1e9;
  for (const e of foes) {
    if (e.ghost) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > RANGE) continue;
    near = Math.min(near, d); const sc = d - (e === tgt ? 45 : 0) - (J && e.sub === J.sub ? G.pace.stick : 0);
    if (sc < bs) { bs = sc; best = e; }
  }
  if (boss && ok(boss) && near > (tgt === boss ? 85 : 120)) return boss;
  return best;
}
/* J 記錄目前這次判斷：多久換對、有沒有判斷錯 */
function judgeTarget() {
  const id = tgt ? (tgt.boss ? 'b' + tgt.ph : tgt.sub) : null;
  if (!id || (J && J.id === id)) return;
  J = { id, sub: tgt.sub, type: tgt.type, t0: time, wrong: 0, miss: false, any: false, done: false, need: G.sel !== tgt.type };
  hudTarget();
}
/* 五種武器樣式的數值，依等級 1 到 4 */
const N = { spray: [3, 4, 4, 6], wave: [22, 28, 34, 40], split: [2, 3, 4, 5], chain: [2, 3, 4, 6], burst: [54, 70, 88, 104] };
function fire() {
  const m = G.sel, st = WEAPON[m].style, lv = G.mod[m], ty = tgt.y - (tgt.boss ? 40 : 20), oy = P.y - 18, a = Math.atan2(ty - oy, tgt.x - P.x);
  P.aim = a; P.recoil = .1; P.face = Math.cos(a) >= 0 ? 1 : -1;
  const n = st === 'spray' ? N.spray[lv - 1] : 1, sp = st === 'spray' ? 620 : st === 'wave' ? 400 : 520;
  for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .13; shots.push({ m, st, tb: tgt.boss, x: P.x + Math.cos(b) * 20, y: oy + Math.sin(b) * 20, vx: Math.cos(b) * sp, vy: Math.sin(b) * sp, life: st === 'wave' ? 1 : .8, r: st === 'wave' ? N.wave[lv - 1] : 0, dmg: power(m) * (st === 'spray' ? .62 : st === 'wave' ? .95 : 1), pierce: st === 'spray' ? (lv >= 3 ? 3 : 2) : st === 'wave' ? 99 : 0, hit: [] }); }
  snd('fire', 60, st === 'burst' ? 520 : st === 'chain' ? 390 : st === 'wave' ? 300 : st === 'split' ? 460 : 720, .07, 'sawtooth', .018, -180);
}
function damage(e, dmg, m, kx = 0, ky = 0) {
  if (e.type !== m || e.hp <= 0) return false;
  if (e.boss && e.inv > 0) return true;
  if (e.guard) { if (Math.random() < .3) text(e.x, e.y - 62, '外殼閉合', '#a8f0ff'); return true; }
  if (e.st === 'crack') dmg *= 2;
  e.hp -= dmg; e.hurt = .12; e.last = time; e.vx += kx; e.vy += ky;
  if (e.hp <= 0) { if (e.boss) bossDown(); else kill(e); } else if (e.boss) hudBoss();
  return true;
}
function kill(e) {
  foes.splice(foes.indexOf(e), 1); G.kills++; save.seen[e.sub] = 1;
  burstFx(e.x, e.y - 20, SUBST[e.sub].color, 7); burstFx(e.x, e.y - 20, BT[e.type].c, 5);
  gems.push({ x: e.x, y: e.y, k: Math.random() < .022 && G.hp < G.max ? 'heal' : 'xp', t: Math.random() * 6 });
  if (gems.length > 170) { gems.shift(); }
  snd('kill', 45, 560 + Math.random() * 160, .08, 'triangle', .035, 240);
}
function onHit(b, e) {
  if (e.type !== b.m) { wrongHit(b, e); b.hit.push(e); return b.st === 'wave' ? 'go' : 'stop'; }
  if (J && e.sub === J.sub && !J.done) {
    J.done = true; const rt = time - J.t0;
    if (J.need && !J.any) { G.run++; G.runMax = Math.max(G.runMax, G.run); if (ST.endless && G.run % 10 === 0) { text(P.x, P.y - 94, '連對 ' + G.run + (G.hp < G.max ? '，護盾 +1' : ''), '#ffd23f'); G.hp = Math.min(G.max, G.hp + 1); hudHp(); tune([660, 880], 70); } }
    if (J.need) { G.rts.push(rt); if (rt < 2.2 * G.think && !J.any) { G.quick++; text(P.x, P.y - 74, '判斷正確 ' + rt.toFixed(1) + ' 秒', '#8fe3c4'); if (G.quick % 3 === 0) addXp(2); } }
  }
  const lv = G.mod[b.m], l = Math.hypot(b.vx, b.vy), kx = b.vx / l * 46, ky = b.vy / l * 46;
  if (b.st === 'burst') { damage(e, b.dmg, b.m, kx, ky); boom(e.x, e.y, N.burst[lv - 1], b.dmg * .7, e, b.m); return 'stop'; }
  if (b.st === 'split') { damage(e, b.dmg, b.m, kx, ky); bits(e, b, N.split[lv - 1], b.dmg * .62, G.evo[b.m] ? 1 : 0); return 'stop'; }
  if (b.st === 'chain') {
    let from = e, left = N.chain[lv - 1], dm = b.dmg; const done = [e]; damage(e, dm, b.m, kx, ky); if (G.evo[b.m]) e.hold = 1;
    while (left-- > 0) { let n = null, nd = 150; for (const f of foes) if (f.type === b.m && !f.ghost && !done.includes(f)) { const d = Math.hypot(f.x - from.x, f.y - from.y); if (d < nd) { nd = d; n = f; } } if (!n) break; fx.push({ k: 'link', x: from.x, y: from.y - 22, x2: n.x, y2: n.y - 22, c: BT[b.m].c, t: .22 }); done.push(n); dm *= .88; damage(n, dm, b.m); if (G.evo[b.m]) n.hold = 1; from = n; }
    return 'stop';
  }
  damage(e, b.dmg, b.m, kx * .5, ky * .5); b.hit.push(e); return b.pierce-- > 0 ? 'go' : 'stop';
}
function boom(x, y, r, dmg, skip, m) {
  fx.push({ k: 'boom', x, y: y - 20, r, m, t: .28 });
  for (const f of foes.slice()) if (f !== skip && f.type === m) { const d = Math.hypot(f.x - x, f.y - y); if (d < r + 12) damage(f, dmg, m, (f.x - x) / (d || 1) * 120, (f.y - y) / (d || 1) * 120); }
  if (boss && boss !== skip && boss.type === m && Math.hypot(boss.x - x, boss.y - y) < r + boss.r) damage(boss, dmg, m);
  if (G.evo[m]) for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; shots.push({ m, st: 'shard', x: x + Math.cos(a) * 16, y: y - 20 + Math.sin(a) * 16, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, life: .32, r: 0, dmg: dmg * .8, pierce: 0, hit: [skip] }); }
}
/* 分裂：每一份飛向附近同類的目標，沒有就往四周散開 */
function bits(e, b, n, dmg, again) {
  const near = foes.filter(f => f !== e && f.type === b.m && !f.ghost && Math.hypot(f.x - e.x, f.y - e.y) < 200).sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y)), y = e.y - (e.boss ? 40 : 20);
  for (let i = 0; i < n; i++) { const f = near[i], a = f ? Math.atan2(f.y - 20 - y, f.x - e.x) : Math.random() * 6.283; shots.push({ m: b.m, st: 'bit', again, x: e.x + Math.cos(a) * 14, y: y + Math.sin(a) * 14, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, life: .46, r: 0, dmg, pierce: 0, hit: [e] }); }
}
function wrongHit(b, e) {
  if (time - (e.noT || -9) > .5) { e.noT = time; text(e.x, e.y - 62, '無效', '#b9b2c9'); }
  burstFx(b.x, b.y, '#9aa0b0', 2); snd('bad', 170, 150, .1, 'square', .022, -50);
  if (b.m !== G.sel || !J || e.sub !== J.sub || J.miss || time - (J.lw || -9) < .2) return;
  J.lw = time; J.wrong++;
  /* 換成錯的模組馬上算一次。沒有換的話可能只是還在看，先給提示，拖太久才算 */
  const wait = time - J.t0, s = SUBST[J.sub];
  if (J.sw || wait > 4.5 * G.think) {
    J.miss = J.any = true; G.run = 0; const n = (G.miss[J.sub] = (G.miss[J.sub] || 0) + 1) + (J.tip ? 1 : 0);
    say(NAME(J.sub) + '：' + (n < 3 ? s.h[n - 1] : '答案是' + BT[s.type].name + '。' + s.ev), 6);
  } else if (wait > 2.4 * G.think && !J.tip) { J.tip = true; say(NAME(J.sub) + '：' + s.h[0], 6); }
}
const small = b => b.st === 'shard' || b.st === 'bit';
function updateShots(dt) {
  for (const b of shots.slice()) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0) { if (b.st === 'wave' && G.evo[b.m] && !b.back) { b.back = true; b.vx *= -1; b.vy *= -1; b.life = 1; b.hit = []; } else continue; }
    const list = boss ? (b.tb ? [boss] : [boss, ...foes]) : foes;
    for (const e of list.slice()) {
      if (e.ghost || b.hit.includes(e)) continue;
      const cy = e.boss ? e.y - 40 : e.y - 20, q = (e.boss ? 48 : e.r + 5) + (b.r || 0) * .8, dx = Math.abs(b.x - e.x);
      if ((e.off ? Math.min(Math.abs(b.x - e.x - e.off), Math.abs(b.x - e.x + e.off)) : dx) < q && Math.abs(b.y - cy) < q + 6) {
        if (small(b)) { if (e.type !== b.m) { b.hit.push(e); continue; } damage(e, b.dmg, b.m); if (b.again) bits(e, b, 2, b.dmg * .7, 0); b.life = 0; break; }
        if (onHit(b, e) === 'stop') { b.life = 0; break; }
        if (b.st !== 'wave') break;
      }
    }
  }
  shots = shots.filter(b => b.life > 0);
  for (const b of eshots) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (Math.hypot(b.x - P.x, b.y - (P.y - 16)) < b.r + 9) { b.life = 0; hurtPlayer(b.x, b.y); } }
  eshots = eshots.filter(b => b.life > 0);
  for (const q of puds) { q.t -= dt; if (q.t < 3.2 && Math.abs(P.x - q.x) < q.r + 2 && Math.abs(P.y - q.y) < q.r * .62) hurtPlayer(q.x, q.y); }
  puds = puds.filter(q => q.t > 0);
}
const hasAura = () => G.evo[G.sel] && WEAPON[G.sel].style === 'spray';
function updatePlayer(dt) {
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (stick && stick.on) { mx = stick.dx; my = stick.dy; }
  if (G.bot) [mx, my] = G.bot();
  const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
  P.cold = Math.max(0, (P.cold || 0) - dt); const v = (ST.endless ? 192 : 168) * (1 + .12 * G.pas.heat) * (P.cold > 0 ? .6 : 1), pl = Math.hypot(P.px, P.py), pk = pl > 62 ? 62 / pl : 1;
  P.x += P.px * pk * dt; P.y += P.py * pk * dt; P.px = P.py = 0;
  P.x += (mx * v + P.vx) * dt; P.y += (my * v + P.vy) * dt; P.vx *= Math.pow(.004, dt); P.vy *= Math.pow(.004, dt);
  P.moving = l > .1; if (P.moving) { P.step += dt * 11; if (!tgt) P.face = mx < 0 ? -1 : mx > 0 ? 1 : P.face; }
  P.inv = Math.max(0, P.inv - dt); P.recoil = Math.max(0, P.recoil - dt);
  P.gx += (P.x - P.face * 34 - P.gx) * Math.min(1, dt * 4); P.gy += (P.y - 34 - P.gy) * Math.min(1, dt * 4);
  tgt = findTarget(); judgeTarget(); if (!tgt && J) { J = null; hudTarget(); }
  G.cd -= dt; if (tgt && G.cd <= 0) { G.cd = rate(); fire(); }
  if (hasAura()) { G.aura = (G.aura || 0) - dt; if (G.aura <= 0) { G.aura = .3; for (const f of foes.slice()) if (f.type === G.sel && Math.hypot(f.x - P.x, f.y - P.y) < 105) damage(f, power(G.sel) * .55, G.sel); } }
}
function updateGems(dt) {
  const R = 74 * (1 + .45 * G.pas.mag);
  for (const g of gems) {
    g.t += dt; const dx = P.x - g.x, dy = P.y - 10 - g.y, d = Math.hypot(dx, dy) || 1;
    if (g.pull || d < R) { g.pull = true; g.v = Math.min(560, (g.v || 90) + 700 * dt); g.x += dx / d * g.v * dt; g.y += dy / d * g.v * dt; }
    if (d < 16) { g.got = true; if (g.k === 'heal') { G.hp = Math.min(G.max, G.hp + 1); hudHp(); text(P.x, P.y - 60, '護盾 +1', '#8fd0ff'); snd('heal', 50, 700, .15, 'triangle', .05, 300); } else { addXp(1); snd('gem', 35, 880, .04, 'triangle', .02, 200); } }
  }
  gems = gems.filter(g => !g.got);
}
function addXp(n) { G.xp += n * G.pace.xp * (ST.xp || 1); }
function update(dt) {
  time += dt; G.t += dt; G.pulse -= dt; G.pud -= dt; shake = Math.max(0, shake - dt);
  if (G.win) { G.win -= dt; if (G.win <= 0) { G.win = 0; openEnd(); return; } }
  else if (ST.endless) { if (!boss && G.t >= G.next) nextEndless(); }
  else if (!boss && !G.over) { const w = Math.floor(G.t / WAVE); if (w >= WAVES) startBoss(); else if (w > G.wave) { startWave(w); if (scene !== 'play') return; } }
  if (!G.over) updateSpawn(dt);
  updatePlayer(dt); if (scene !== 'play') return;
  for (const e of foes.slice()) moveFoe(e, dt);
  if (scene !== 'play') return;
  separate(); if (boss) updateBoss(dt); if (scene !== 'play') return;
  updateShots(dt); if (scene !== 'play') return;
  updateGems(dt);
  if (ghostT > 0 && (ghostT -= dt) <= 0) $('ghost').hidden = true;
  if (sideT > 0 && (sideT -= dt) <= 0) $('side').hidden = true;
  if (G.xp >= G.need && !G.over) { G.xp -= G.need; G.need = ST.endless ? Math.round(G.need * 1.12 + 6) : Math.round(G.need * 1.1 + 2); G.lv++; openLevel(); }
}
function updateFx(dt) { for (const f of fx) { f.t -= dt; if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 260 * dt; } if (f.k === 'txt') f.y -= 28 * dt; } fx = fx.filter(f => f.t > 0); if (fx.length > 420) fx.splice(0, fx.length - 420); }
function burstFx(x, y, c, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = rnd(40, 190); fx.push({ k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, c, t: rnd(.25, .6), s: rnd(2, 5) }); } }
function text(x, y, s, c) { fx.push({ k: 'txt', x, y, s, c, t: .95 }); }

/* ============ HUD ============ */
function say(s, sec) { $('ghost').querySelector('p').textContent = s; $('ghost').hidden = false; ghostT = sec; }
const rowsHtml = (k, fs, hide = []) => '<dl class="rows">' + FIELDSETS[FS(k)].filter(([f]) => !fs || fs.includes(f)).map(([f, l]) => '<dt>' + esc(l) + '</dt><dd>' + (hide.includes(f) ? '標籤脫落，看不清楚' : esc(SUBST[k][f])) + '</dd>').join('') + '</dl>';
/* 名稱裡已經有化學式或數量的，就不重複列 */
const head = k => { const n = NAME(k), f = FORM(k); return esc(n) + (n === f || hidden(k) || FS(k) === 'mole' || FS(k) === 'ene' ? '' : '<code>' + esc(f) + '</code>'); };
function sideCard(k, sec, hide) {
  const s = SUBST[k]; $('side').className = boss ? 'b' : '';
  $('side').innerHTML = '<div class="new">' + (boss ? '看資料判斷' : '新的試劑瓶') + '</div><h3>' + head(k) + '</h3>' + rowsHtml(k, SV_BRIEF[FS(k)], hide) + (s.claim && !boss ? '<div class="say">' + esc(quote(s.claim)) + '</div>' : ''); $('side').hidden = false; sideT = sec || 9 * G.think;
}
function hudHp() { $('hp').className = G.max > 5 ? 'many' : ''; let h = ''; for (let i = 0; i < G.max; i++) h += '<svg viewBox="0 0 22 24"><path d="M2 5 Q11 1 20 5 V13 Q18 20 11 23 Q4 20 2 13 Z" fill="' + (i < G.hp ? '#8fd0ff' : 'rgba(255,255,255,.08)') + '" stroke="' + (i < G.hp ? '#dff1ff' : 'rgba(255,255,255,.28)') + '" stroke-width="1.5"/></svg>'; $('hp').innerHTML = h; }
function hudMods() { $('mods').className = G.mods.length > 3 || G.mods.some(m => BT[m].name.length > 3) ? 'many' : ''; $('mods').innerHTML = G.mods.map((m, i) => '<button class="mod' + (G.sel === m ? ' on' : '') + '" data-m="' + m + '" style="--c:' + BT[m].c + '" tabindex="-1"><i>' + (i + 1) + '</i><span>' + BT[m].name + '</span><small>' + [1, 2, 3, 4].map(n => '<u class="' + (G.mod[m] >= n ? 'on' : '') + '"></u>').join('') + (G.evo[m] ? '<u class="on" style="width:18px"></u>' : '') + '</small></button>').join(''); }
function hudTarget() { const t = $('tgt'); if (!J) { t.hidden = true; return; } const s = SUBST[J.sub], x = s[SV_PILL[FS(J.sub)]]; t.hidden = false; t.innerHTML = '目標　<b>' + (x ? esc(NAME(J.sub)) : head(J.sub)) + '</b>' + (x ? '<small>' + esc(x) + '</small>' : ''); }
function hudBoss() { const b = $('bossbar'); b.hidden = !boss; if (!boss) return; const ph = boss.def.phases; b.querySelector('b').textContent = boss.def.name + '：' + NAME(boss.sub); b.querySelector('div').innerHTML = ph.map((_, i) => '<u><i style="width:' + (i < boss.ph ? 0 : i > boss.ph ? 100 : clamp(boss.hp / boss.max * 100, 0, 100)) + '%"></i></u>').join(''); b.querySelector('p').textContent = quote(ph[boss.ph].claim); }
let hudT = '';
function hudTick() {
  const s = boss ? '頭目' : mmss(ST.endless ? G.t : Math.max(0, WAVE * WAVES - G.t)), nx = ST.endless && !boss && G.wave >= 0 && G.next - G.t < 2.5 ? SV_STAGES[G.queue[0]] || SV_STAGES.king : null;
  const sub = nx ? '接著　' + (nx.mix ? '迷思之王' : nx.no + ' ' + nx.name) : '擊破 ' + G.kills + (ST.endless ? '　連對 ' + G.run : ''), k = s + G.lv + '|' + G.xp + '|' + sub; if (k === hudT) return; hudT = k;
  $('clock').innerHTML = '<b>' + s + '</b><span' + (nx ? ' class="nx"' : '') + '>' + sub + '</span>'; $('lv').textContent = (G.mix ? UNIT[G.mods[0]].no : ST.no) + ' ' + (G.mix ? UNIT[G.mods[0]].name : ST.name) + '　等級 ' + G.lv; $('xp').firstElementChild.style.width = clamp(G.xp / G.need * 100, 0, 100) + '%';
}
function hudAll() { hudT = ''; hudHp(); hudMods(); hudTarget(); hudBoss(); hudTick(); }

/* 速度選擇，標題和結算畫面共用 */
const paceHtml = () => '<div class="seg" role="group" aria-label="速度"><span>速度</span>' + Object.keys(SV_PACE).map(k => '<button data-p="' + k + '" aria-pressed="' + (save.pace === k) + '">' + SV_PACE[k].name + '</button>').join('') + '</div>';
function setPace(k) { if (!SV_PACE[k]) return; save.pace = k; persist(); drawPace(); if (D && D.k === 'end') renderDlg(); }
function drawPace() { $('pace').innerHTML = paceHtml() + '<p>' + SV_PACE[save.pace][ST.endless ? 'end' : ST.mix ? 'mix' : 'text'] + '</p>'; }
const stepPace = d => { const a = Object.keys(SV_PACE); setPace(a[clamp(a.indexOf(save.pace) + d, 0, a.length - 1)]); };
$('pace').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { setPace(b.dataset.p); if (ev.detail) document.activeElement.blur(); else $('pace').querySelector('[aria-pressed=true]').focus(); } });

/* ============ 視窗：開場判斷、升級、觀察、暫停、結算 ============ */
let D = null;
function openDlg(sc, d) { scene = sc; D = d; dlgLock = performance.now() + 260; stick = null; for (const k in keys) keys[k] = false; $('dlg').hidden = false; renderDlg(); $('dlg').firstElementChild.scrollTop = 0; }
function closeDlg() { $('dlg').hidden = true; D = null; scene = 'play'; last = performance.now(); P.inv = Math.max(P.inv, .8); }
/* 選項的數字和戰鬥中的按鍵一致 */
const optMods = k => GROUP[SUBST[k].type].map((m, i) => [m, (G.mods.includes(m) ? G.mods.indexOf(m) : i) + 1]);
const modOpts = k => '<div class="opts three">' + optMods(k).map(([m, n]) => '<button class="opt" style="--c:' + BT[m].c + '" data-o="' + m + '"' + (D.bad.includes(m) ? ' disabled' : '') + '><i>' + n + '</i>' + BT[m].name + '</button>').join('') + '</div>';
const tipHtml = () => D.tip ? '<div class="tip">' + esc(D.tip) + '</div>' : '';
const evidence = k => SUBST[k].ev + (SUBST[k].mythId ? MYTHS[SUBST[k].mythId].right : '');
function openIntro(k) { openDlg('dlg', { k: 'intro', sub: k, bad: [], tip: G.wave === 0 ? '先看資料，再選模組。' : '' }); }
function openLevel() {
  tune([523, 659, 784]);
  /* 無盡模式升級不答題，題目集中在迷思之王退場時 */
  if (ST.endless) { const ups = upgrades(3); if (ups.length) { openDlg('dlg', { k: 'level', q: null, done: true, bad: [], ups }); dlgLock = performance.now() + 500; } else { G.hp = Math.min(G.max, G.hp + 1); hudHp(); text(P.x, P.y - 74, '護盾 +1', '#8fd0ff'); } return; }
  /* 先預告下一波的物質；沒有的話，優先問這場答錯過的 */
  const next = G.order[G.wave + 1], missed = Object.keys(G.miss).filter(k => SUBST[k].act && (!G.asked[k] || G.asked[k] < 2)).sort((a, b) => G.miss[b] - G.miss[a]);
  const my = k => SUBST[k].mythId && QS[SUBST[k].mythId] && !G.asked[SUBST[k].mythId] ? SUBST[k].mythId : null;
  const pool = ST.mix ? ST.mix.map(id => Object.keys(SV_STAGES[id].qs).find(k => k.startsWith('k_'))) : Object.keys(ST.qs);
  let q = null; const wantMyth = G.lv % 2 === 1;
  const mk = missed.map(my).find(Boolean) || (ST.mix ? null : Object.keys(G.met).map(my).find(Boolean)) || shuffle(pool.filter(k => !G.asked[k]))[0];
  if (!wantMyth && next && !G.asked[next]) q = { t: 'sub', sub: next, pre: '下一波會遇到它。' };
  else if (wantMyth && mk) q = { t: 'myth', id: mk };
  else if (missed.length) q = { t: 'sub', sub: missed[0], pre: '剛才這一瓶判斷錯過，再想一次。' };
  else if (mk) q = { t: 'myth', id: mk };
  else q = { t: 'sub', sub: pick(ST.mix ? G.active : ST.trick), pre: '' };
  const id = q.t === 'sub' ? q.sub : q.id; G.asked[id] = (G.asked[id] || 0) + 1;
  openDlg('dlg', { k: 'level', q, bad: [], tip: '', ord: q.t === 'myth' ? shuffle([0, 1, 2]) : null });
}
function upgrades(n) {
  const mods = [], pas = [];
  if (G.mix) {
    /* 總複習每波換模組，所以一次強化全部 */
    if (G.all < 4) mods.push({ id: 'a:all', c: ST.color, name: '全部模組', lv: '等級 ' + G.all + ' → ' + (G.all + 1), text: '七個單元的模組一起升級，範圍與傷害提高。' });
    else if (!G.allEvo) mods.push({ id: 'a:evo', c: ST.color, name: '全部進化', lv: '模組進化', text: '七個單元的模組同時進化。', evo: true });
  } else for (const m of G.mods) {
    const w = WEAPON[m], lv = G.mod[m], y = SV_STYLE[w.style];
    if (lv < 4) mods.push({ id: 'm:' + m, c: BT[m].c, name: BT[m].name, lv: '等級 ' + lv + ' → ' + (lv + 1), text: w.why, eff: y.lv[lv - 1] });
    else if (!G.evo[m]) mods.push({ id: 'e:' + m, c: BT[m].c, name: w.evo[0], lv: BT[m].name + '進化', text: w.evo[1], eff: y.evo, evo: true });
  }
  for (const k in SV_PASSIVE) if (G.pas[k] < SV_PASSIVE[k].max) pas.push({ id: 'p:' + k, c: '#cfc4ee', name: SV_PASSIVE[k].name, lv: '等級 ' + G.pas[k] + ' → ' + (G.pas[k] + 1), text: SV_PASSIVE[k].text });
  const a = shuffle(mods).sort((x, y) => (y.evo ? 1 : 0) - (x.evo ? 1 : 0)), b = shuffle(pas), out = a.splice(0, 2).concat(b.splice(0, 1));
  for (const x of shuffle(a.concat(b))) if (out.length < n) out.push(x);
  return out.slice(0, n);
}
function takeUp(id) {
  const [t, k] = id.split(':');
  if (t === 'm') G.mod[k]++; else if (t === 'e') { G.evo[k] = true; say(WEAPON[k].evo.join('：'), 6); }
  else if (t === 'a') { if (k === 'all') { G.all++; for (const m in WEAPON) G.mod[m] = G.all; } else { G.allEvo = true; for (const m in WEAPON) G.evo[m] = true; } }
  else { G.pas[k]++; if (k === 'gog') { G.max++; G.hp = G.max; } }
  closeDlg(); hudAll(); tune([660, 990], 70);
}
function answer(o) {
  const q = D.k === 'intro' ? { t: 'sub', sub: D.sub } : D.q, right = q.t === 'sub' ? o === SUBST[q.sub].type : +o === 0;
  if (D.done || D.bad.includes(o)) return;
  dlgLock = performance.now() + 200;
  if (right) {
    D.done = true; D.tip = '';
    if (D.k === 'intro') { selectMod(o); closeDlg(); hudAll(); say(G.wave === 0 ? '判斷正確。你會自動攻擊有箭頭的目標，箭頭換到別的物質時，記得重新判斷。' : '判斷正確。' + SUBST[D0.sub].ev, 8); return; }
    D.ups = upgrades(D.bad.length ? 3 : 4); beep(880, .15, 'triangle', .05); dlgLock = performance.now() + 420;
  } else {
    D.bad.push(o); beep(150, .15, 'square', .03, -50);
    if (q.t === 'sub') { D.tip = SUBST[q.sub].h[Math.min(D.bad.length - 1, 1)]; G.miss[q.sub] = (G.miss[q.sub] || 0) + 1; }
    else { D.tip = QS[q.id].h; G.qmiss[q.id] = (G.qmiss[q.id] || 0) + 1; }
  }
  renderDlg(); if (D.done) $('dlg').firstElementChild.scrollTop = 0;
}
let D0 = null;
function openObs() {
  const list = [...new Set((boss ? [boss.sub] : []).concat(tgt ? [tgt.sub] : [], foes.filter(e => Math.abs(e.x - P.x) < V.w / 2 && Math.abs(e.y - P.y) < V.h / 2).map(e => e.sub), G.active))].slice(0, 6);
  openDlg('dlg', { k: 'obs', list, i: 0, hint: {} });
}
function openDown() {
  if (scene !== 'play') return;
  G.downs++; G.hp = G.max; hudHp(); P.inv = 2.5; eshots = []; puds = [];
  for (const e of foes) { const d = Math.hypot(e.x - P.x, e.y - P.y) || 1; if (d < 330) { e.x += (e.x - P.x) / d * (330 - d); e.y += (e.y - P.y) / d * (330 - d); } }
  const w = Object.keys(G.miss).sort((a, b) => G.miss[b] - G.miss[a])[0];
  openDlg('dlg', { k: 'down', sub: w || (tgt && tgt.sub) || G.order[Math.max(0, G.wave)], any: !!w });
}
function openEnd() {
  const list = Object.keys(G.miss).sort((a, b) => G.miss[b] - G.miss[a]), met = Object.keys(G.met).length;
  bank().runs++;
  for (const k in G.met) if (!G.miss[k] && save.miss[k]) save.miss[k]--;
  for (const k of list) save.miss[k] = Math.min(5, (save.miss[k] || 0) + G.miss[k]);
  persist(); tune([523, 659, 784, 1047, 1319], 110);
  openDlg('end', { k: 'end', list, met });
}
function renderDlg() {
  D0 = D; let h = '';
  if (D.k === 'intro') { const s = SUBST[D.sub]; h = '<h2>' + head(D.sub) + '</h2>' + rowsHtml(D.sub) + (s.claim ? '<div class="say">' + esc(quote(s.claim)) + '</div>' : '') + '<p style="margin-top:.9em">這一波是' + esc(s.name) + '。' + askOf(D.sub) + '</p>' + modOpts(D.sub) + tipHtml(); }
  else if (D.k === 'level' && !D.done) {
    const q = D.q;
    if (q.t === 'sub') { const s = SUBST[q.sub]; h = '<h2>' + head(q.sub) + '</h2><p class="lead">升到等級 ' + G.lv + '。' + q.pre + askOf(q.sub) + '</p>' + rowsHtml(q.sub) + (s.claim ? '<div class="say">' + esc(quote(s.claim)) + '</div>' : '') + modOpts(q.sub) + tipHtml(); }
    else { const m = QS[q.id]; h = '<h2>' + (q.head || '升到等級 ' + G.lv) + '</h2><p style="font-size:18px">' + esc(m.q) + '</p><div class="opts">' + D.ord.map((o, i) => '<button class="opt" data-o="' + o + '"' + (D.bad.includes(String(o)) ? ' disabled' : '') + '><i>' + (i + 1) + '</i>' + esc(m.o[o]) + '</button>').join('') + '</div>' + tipHtml(); }
  } else if (D.k === 'level') {
    const q = D.q, ex = !q ? '' : q.t === 'sub' ? BT[SUBST[q.sub].type].name + '。' + evidence(q.sub) : MYTHS[q.id].right;
    h = '<h2>選一項強化</h2>' + (!q ? '' : '<div class="tip ok"><b>' + (D.bad.length ? '答對了' : '一次答對，多一個選項') + '</b>　' + esc(ex) + '</div>') + '<div class="ups">' + D.ups.map((u, i) => '<button class="up' + (u.evo ? ' evo' : '') + '" style="--c:' + u.c + '" data-u="' + u.id + '"><b>' + (i + 1) + '　' + esc(u.name) + '</b><em>' + esc(u.lv) + '</em><span>' + esc(u.text) + (u.eff ? '<br><u>' + esc(u.eff) + '</u>' : '') + '</span></button>').join('') + '</div>';
    if (!D.ups.length) h += '<div class="acts"><button class="btn" data-a="close">繼續</button></div>';
  } else if (D.k === 'obs') {
    const k = D.list[D.i], s = SUBST[k], a = ACTS[s.act], n = D.hint[k] || 0, hide = boss && boss.sub === k ? boss.def.phases[boss.ph].hide || [] : [];
    h = '<div class="tabs">' + D.list.map((x, i) => '<button data-t="' + i + '" class="' + (i === D.i ? 'on' : '') + '">' + esc(hidden(x) ? '？' : flat(x)) + '</button>').join('') + '</div><h2>' + head(k) + '</h2>' + rowsHtml(k, null, hide) + (a ? '<p class="lead">動作：' + esc(SV_MOVES[s.act]) + (n >= 3 ? esc(a.why) : '') + '</p>' : '') + (s.claim ? '<div class="say">' + esc(quote(s.claim)) + '</div>' : '') +
      '<div class="opts three' + (G.mods.length > 3 ? ' many' : '') + '">' + G.mods.map((m, i) => '<button class="opt' + (G.sel === m ? ' sel' : '') + '" style="--c:' + BT[m].c + '" data-m="' + m + '"><i>' + (i + 1) + '</i>' + BT[m].name + '</button>').join('') + '</div>' + (n ? '<div class="tip">' + esc(n < 3 ? s.h[n - 1] : '答案是' + BT[s.type].name + '。' + s.ev) + '</div>' : '') +
      '<div class="acts"><button class="btn q" data-a="hint">向學長求助</button><button class="btn" data-a="close">回到戰鬥</button></div>';
  } else if (D.k === 'down') {
    const s = SUBST[D.sub]; h = '<h2>先喘口氣</h2><p>護盾用完了，學長幫你把瓶子推開，護盾也補滿了，繼續就好。</p><h3>' + (D.any ? '這場最常判斷錯的是' : '目前遇到的是') + head(D.sub) + '</h3>' + rowsHtml(D.sub, SV_BRIEF[FS(D.sub)].concat('note'), hidden(D.sub) ? boss.def.phases[boss.ph].hide : []) + '<div class="tip">' + esc(s.h[1]) + '</div><div class="acts">' + (ST.endless ? '<button class="btn q" data-a="quit">結束這場</button>' : '') + '<button class="btn" data-a="close">繼續</button></div>';
  } else if (D.k === 'phase') h = '<h2>打破一個迷思</h2><div class="say">' + esc(quote(D.m.wrong)) + '</div><p>' + esc(D.m.right) + '</p><p class="lead">頭目換了樣子，看清楚牠現在是什麼物質。</p><div class="acts"><button class="btn" data-a="close">繼續</button></div>';
  else if (D.k === 'pause') h = '<h2>暫停</h2><p class="lead">' + (touch ? '拖曳畫面移動，點下方按鈕換模組，點瓶子指定目標。' : '移動 WASD 或方向鍵，數字鍵換模組，E 查看物質資料，點瓶子指定目標。') + '</p><div class="acts"><button class="btn q" data-a="mute">音效 ' + (save.muted ? '關' : '開') + '</button><button class="btn q" data-a="quit">結束這場</button><button class="btn" data-a="close">繼續</button></div>';
  else if (D.k === 'end') {
    const rt = G.rts.length ? (G.rts.reduce((a, b) => a + b, 0) / G.rts.length).toFixed(1) + ' 秒' : '—', clean = Object.keys(G.met).filter(k => !G.miss[k]).length, qm = Object.keys(G.qmiss);
    h = '<h2>' + ST.no + ' ' + ST.name + '：' + (G.quit ? '這場先到這裡' : '實驗室恢復平靜') + '</h2><div class="stats">' + (ST.endless ? '<div><b>' + mmss(G.t) + '</b><span>這場的時間</span></div><div><b>' + G.runMax + '</b><span>最長連續判斷正確</span></div>' : '') + '<div><b>' + G.kills + '</b><span>擊破的試劑瓶</span></div>' + (ST.endless ? '' : '<div><b>' + clean + ' / ' + D.met + '</b><span>沒有判斷錯的物質</span></div>') + '<div><b>' + rt + '</b><span>換對模組的平均時間</span></div>' + (ST.endless ? '' : '<div><b>' + G.downs + '</b><span>重新補滿護盾的次數</span></div>') + '</div>' +
      '<h3>' + (D.list.length || qm.length ? '這場要複習的' : '這場全部判斷正確') + '</h3><div class="rev">' + D.list.slice(0, 8).map(k => { const s = SUBST[k]; return '<article style="--c:' + BT[s.type].c + '"><header><b>' + head(k) + '</b><em>' + BT[s.type].name + '</em><span>判斷錯 ' + G.miss[k] + ' 次</span></header><p>' + esc(evidence(k)) + '</p></article>'; }).join('') +
      qm.filter(id => !D.list.some(k => SUBST[k].mythId === id)).map(id => '<article><header><b>' + esc(QS[id].q) + '</b></header><p>' + esc(MYTHS[id].right) + '</p></article>').join('') + (D.list.length || qm.length ? '' : '<p class="lead">下一場會換上你還沒看過的物質。</p>') + '</div>' +
      '<div class="acts stick">' + paceHtml() + '<button class="btn q" data-a="title">回標題</button><button class="btn" data-a="again">再玩一場</button></div>';
  }
  const keep = $('dlg').firstElementChild ? $('dlg').firstElementChild.scrollTop : 0;
  $('dlg').innerHTML = '<div class="sheet">' + h + '</div>'; $('dlg').firstElementChild.scrollTop = keep;
}
function dlgAct(a) {
  if (a === 'close') { closeDlg(); hudAll(); }
  else if (a === 'hint') { const k = D.list[D.i]; D.hint[k] = Math.min(3, (D.hint[k] || 0) + 1); renderDlg(); }
  else if (a === 'mute') { save.muted = !save.muted; persist(); renderDlg(); }
  else if (a === 'quit') { G.quit = true; if (boss) boss = null; hudBoss(); openEnd(); }
  else if (a === 'again') start();
  else if (a === 'title') showTitle();
}
$('dlg').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || !D || performance.now() < dlgLock) return;
  const d = b.dataset;
  if (d.p) setPace(d.p); else if (d.o !== undefined) answer(d.o); else if (d.u) takeUp(d.u); else if (d.a) dlgAct(d.a); else if (d.t) { D.i = +d.t; renderDlg(); } else if (d.m) { selectMod(d.m); renderDlg(); }
});
function dlgKey(code) {
  if (performance.now() < dlgLock) return;
  const n = /^(Digit|Numpad)[1-5]$/.test(code) ? +code.slice(-1) - 1 : -1;
  if (D.k === 'intro' || (D.k === 'level' && !D.done)) { if (D.ord) { if (n >= 0 && n < 3) answer(String(D.ord[n])); } else { const o = optMods(D.sub || D.q.sub).find(x => x[1] === n + 1); if (o) answer(o[0]); } }
  else if (D.k === 'level') { if (n >= 0 && D.ups[n]) takeUp(D.ups[n].id); else if (!D.ups.length && code === 'Enter') dlgAct('close'); }
  else if (D.k === 'obs') { if (G.mods[n]) { selectMod(G.mods[n]); renderDlg(); } else if (code === 'KeyE' || code === 'Escape' || code === 'Enter') dlgAct('close'); else if (code === 'KeyH') dlgAct('hint'); else if (code === 'ArrowRight' || code === 'KeyD') { D.i = (D.i + 1) % D.list.length; renderDlg(); } else if (code === 'ArrowLeft' || code === 'KeyA') { D.i = (D.i + D.list.length - 1) % D.list.length; renderDlg(); } }
  else if (D.k === 'down' || D.k === 'phase') { if (code === 'Enter' || code === 'Space') dlgAct('close'); }
  else if (D.k === 'pause') { if (['Enter', 'Escape', 'KeyP'].includes(code)) dlgAct('close'); }
  else if (D.k === 'end') { if (code === 'Enter') dlgAct('again'); else if (code === 'ArrowLeft') stepPace(-1); else if (code === 'ArrowRight') stepPace(1); }
}

/* ============ 輸入 ============ */
addEventListener('keydown', ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const c = ev.code; if (/^(Arrow|Space)/.test(c)) ev.preventDefault();
  if (ev.repeat) return;
  if (scene === 'title') {
    if (c === 'ArrowLeft') stepPace(-1); else if (c === 'ArrowRight') stepPace(1);
    else if (c === 'Enter') { const a = document.activeElement; if (!/^(A|BUTTON)$/.test(a.tagName) || a.id === 'bStart') { ev.preventDefault(); start(); } }
    return;
  }
  if (D) { if (c === 'Enter') ev.preventDefault(); dlgKey(c); return; }
  keys[c] = true;
  if (/^(Digit|Numpad)[1-5]$/.test(c)) selectMod(G.mods[+c.slice(-1) - 1]);
  else if (c === 'KeyQ') selectMod(G.mods[(G.mods.indexOf(G.sel) + 1) % G.mods.length]);
  else if (c === 'KeyE') openObs(); else if (c === 'KeyP' || c === 'Escape') openDlg('dlg', { k: 'pause' });
  else if (c === 'KeyM') { save.muted = !save.muted; persist(); }
});
addEventListener('keyup', ev => { keys[ev.code] = false; });
/* 拖曳是搖桿，輕點瓶子是指定目標 */
cv.addEventListener('pointerdown', ev => { if (scene !== 'play' || stick) return; stick = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0, on: false, t: performance.now(), touch: ev.pointerType !== 'mouse' }; try { cv.setPointerCapture(ev.pointerId); } catch (e) {} });
cv.addEventListener('pointermove', ev => { if (!stick || ev.pointerId !== stick.id) return; stick.x = ev.clientX; stick.y = ev.clientY; const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy); if (d > 9) stick.on = true; const k = Math.min(1, d / 46); stick.dx = d ? dx / d * k : 0; stick.dy = d ? dy / d * k : 0; if (d > 62) { stick.x0 = stick.x - dx / d * 62; stick.y0 = stick.y - dy / d * 62; } });
const endStick = ev => { if (!stick || ev.pointerId !== stick.id) return; if (!stick.on && scene === 'play') tapFoe(ev.clientX, ev.clientY); stick = null; };
cv.addEventListener('pointerup', endStick); cv.addEventListener('pointercancel', () => { stick = null; });
function tapFoe(sx, sy) { const x = (sx - V.pw / 2) / V.s + P.x + camX, y = (sy - V.ph / 2) / V.s + P.y - 16 + camY; let b = null, bd = 44; for (const e of foes) { const d = Math.hypot(e.x - x, e.y - 22 - y); if (d < bd) { bd = d; b = e; } } if (boss && Math.hypot(boss.x - x, boss.y - 45 - y) < 70) b = boss; if (b) { focus = b; beep(620, .05, 'triangle', .04); } }
$('mods').addEventListener('pointerdown', ev => { const b = ev.target.closest('button'); if (b && scene === 'play') { ev.preventDefault(); selectMod(b.dataset.m); } });
$('bObs').onclick = () => { if (scene === 'play') openObs(); };
$('bPause').onclick = () => { if (scene === 'play') openDlg('dlg', { k: 'pause' }); };
$('bStart').onclick = () => start();
$('bMute').onclick = () => { save.muted = !save.muted; persist(); $('bMute').textContent = '音效 ' + (save.muted ? '關' : '開'); };
const autoPause = () => { if (scene === 'play') openDlg('dlg', { k: 'pause' }); };
addEventListener('blur', autoPause); document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });

/* ============ 畫面 ============ */
const V = { w: 960, h: 600, s: 1, pw: 960, ph: 600, dpr: 1 };
let light = null, sprites = {}, floorPat = null;
function fit() {
  V.pw = innerWidth; V.ph = innerHeight; V.dpr = Math.min(2, devicePixelRatio || 1);
  /* 看得到的面積固定，直式與橫式的難度才會一樣 */
  V.s = Math.sqrt(V.pw * V.ph / (V.pw * V.ph < 400000 ? 500000 : 590000)); V.w = V.pw / V.s; V.h = V.ph / V.s;
  cv.width = Math.round(V.pw * V.dpr); cv.height = Math.round(V.ph * V.dpr);
  sprites = {}; light = document.createElement('canvas'); light.width = Math.ceil(V.pw / 4); light.height = Math.ceil(V.ph / 4);
  const c = light.getContext('2d'), g = c.createRadialGradient(light.width / 2, light.height / 2, Math.min(light.width, light.height) * .2, light.width / 2, light.height / 2, Math.hypot(light.width, light.height) * .52);
  g.addColorStop(0, 'rgba(12,8,22,0)'); g.addColorStop(.55, 'rgba(12,8,22,.28)'); g.addColorStop(1, 'rgba(8,5,16,.82)'); c.fillStyle = g; c.fillRect(0, 0, light.width, light.height);
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; };
/* 試劑瓶：每種物質畫一次，之後直接貼圖。標籤印在瓶身上 */
function jar(sub, big, mask) {
  const id = sub + (big ? 'B' : '') + (mask ? '?' : ''); if (sprites[id]) return sprites[id];
  const k = V.s * V.dpr * (big ? 2.1 : 1), c = document.createElement('canvas'), x = c.getContext('2d'), s = SUBST[sub], col = s.color;
  c.width = Math.ceil(60 * k); c.height = Math.ceil(70 * k); x.scale(k, k); x.translate(30, 67);
  const body = () => { x.beginPath(); x.moveTo(-9, -48); x.lineTo(-9, -44); x.quadraticCurveTo(-23, -41, -23, -31); x.lineTo(-23, -5); x.quadraticCurveTo(-23, 0, -18, 0); x.lineTo(18, 0); x.quadraticCurveTo(23, 0, 23, -5); x.lineTo(23, -31); x.quadraticCurveTo(23, -41, 9, -44); x.lineTo(9, -48); x.closePath(); };
  body(); x.fillStyle = 'rgba(205,225,255,.24)'; x.fill();
  x.save(); body(); x.clip(); x.fillStyle = col; x.fillRect(-23, -39, 46, 40); x.fillStyle = shade(col, -.28); x.fillRect(10, -39, 14, 40); x.fillStyle = shade(col, .35); x.beginPath(); x.ellipse(0, -39, 21, 3.4, 0, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.5)'; rr(x, -19, -35, 4, 13, 2); x.fill(); x.restore();
  body(); x.strokeStyle = 'rgba(232,242,255,.85)'; x.lineWidth = 1.8; x.stroke();
  x.fillStyle = '#8a5a3a'; rr(x, -11, -58, 22, 11, 2.5); x.fill(); x.fillStyle = '#b07a50'; x.fillRect(-9, -57, 12, 3);
  const F = '"IBM Plex Mono","Noto Sans TC",monospace', fs = (mask ? '？' : LABEL(sub)).includes('|') ? 11.5 : 13, rows = (mask ? '？' : LABEL(sub)).split('|'), two = rows.length > 1;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const size = rows.map(t => { x.font = '700 ' + fs + 'px ' + F; return fs * Math.min(1, 52 / x.measureText(t).width); }), font = i => { x.font = '700 ' + size[i] + 'px ' + F; };
  const w = Math.min(56, Math.max(47, ...rows.map((t, i) => { font(i); return x.measureText(t).width + 5; }))), ly = two ? -24 : -18.5, lh = two ? 23 : 15;
  x.fillStyle = '#f7f1df'; x.fillRect(-w / 2, ly, w, lh); x.fillStyle = 'rgba(0,0,0,.1)'; x.fillRect(-w / 2, ly + lh - 2, w, 2);
  x.fillStyle = '#1a1426'; rows.forEach((t, i) => { font(i); x.fillText(t, 0, ly + lh / 2 + .5 + (two ? (i ? 5.6 : -5.6) : 0)); });
  for (const e of [-8, 8]) { x.save(); if (two) x.translate(0, -4.5); x.fillStyle = '#fff'; x.beginPath(); x.arc(e, -27, 5.4, 0, 7); x.fill(); x.fillStyle = '#16111f'; x.beginPath(); x.arc(e * .8, -26, 2.7, 0, 7); x.fill(); x.strokeStyle = '#16111f'; x.lineWidth = 2; x.beginPath(); x.moveTo(e * 1.7, -34.5); x.lineTo(e * .4, -31.5); x.stroke(); x.restore(); }
  return sprites[id] = c;
}
function makeFloor() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), th = look().theme;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const f = th.floor[(i * 7 + j * 5 + i * j) % 4]; x.fillStyle = f; x.fillRect(i * 64, j * 64, 64, 64); x.fillStyle = 'rgba(255,255,255,.022)'; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 2); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(i * 64 + 2, j * 64 + 60, 60, 2); x.strokeStyle = th.grout; x.lineWidth = 2; x.strokeRect(i * 64, j * 64, 64, 64); }
  return c;
}
/* 地板上的大圖樣，每個單元一種 */
const MOTIF = {
  atom(x, y) { for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(x, y, 42, 15, k * 1.0472, 0, 7); ctx.stroke(); } ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.stroke(); },
  period(x, y) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if (j || i === 0 || i === 3) ctx.strokeRect(x - 44 + i * 22, y - 33 + j * 22, 18, 18); },
  bond(x, y) { for (const q of [38, 27]) { ctx.beginPath(); for (let k = 0; k <= 6; k++) ctx.lineTo(x + Math.cos(k * 1.0472) * q, y + Math.sin(k * 1.0472) * q); ctx.stroke(); } },
  calc(x, y) { ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.lineTo(x, y - 24); ctx.moveTo(x - 38, y - 14); ctx.lineTo(x + 38, y - 24); ctx.moveTo(x - 16, y + 30); ctx.lineTo(x + 16, y + 30); ctx.stroke(); for (const [a, b] of [[-38, -14], [38, -24]]) { ctx.beginPath(); ctx.arc(x + a, y + b + 14, 14, 0, Math.PI); ctx.closePath(); ctx.stroke(); } },
  heat(x, y) { for (const q of [40, 27, 14]) { ctx.beginPath(); ctx.arc(x, y, q, 0, 7); ctx.stroke(); } },
  sol(x, y) { ctx.beginPath(); ctx.moveTo(x - 9, y - 36); ctx.lineTo(x - 9, y - 12); ctx.lineTo(x - 32, y + 30); ctx.lineTo(x + 32, y + 30); ctx.lineTo(x + 9, y - 12); ctx.lineTo(x + 9, y - 36); ctx.moveTo(x - 22, y + 11); ctx.lineTo(x + 22, y + 11); ctx.stroke(); },
  green(x, y) { ctx.beginPath(); ctx.moveTo(x - 34, y + 26); ctx.quadraticCurveTo(x - 34, y - 30, x + 34, y - 28); ctx.quadraticCurveTo(x + 32, y + 28, x - 34, y + 26); ctx.lineTo(x + 14, y - 12); ctx.stroke(); },
  endless(x, y) { for (const q of [-19, 19]) { ctx.beginPath(); ctx.arc(x + q, y, 19, 0, 7); ctx.stroke(); } },
  king(x, y) { ctx.beginPath(); ctx.moveTo(x - 36, y + 22); ctx.lineTo(x - 40, y - 18); ctx.lineTo(x - 17, y); ctx.lineTo(x, y - 28); ctx.lineTo(x + 17, y); ctx.lineTo(x + 40, y - 18); ctx.lineTo(x + 36, y + 22); ctx.closePath(); ctx.stroke(); }
};
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function drawFloor(cx, cy) {
  floorPat = floorPat || makeFloor(); const LK = look();
  const x0 = cx - V.w / 2, y0 = cy - V.h / 2;
  for (let x = Math.floor(x0 / 256) * 256; x < x0 + V.w; x += 256) for (let y = Math.floor(y0 / 256) * 256; y < y0 + V.h; y += 256) ctx.drawImage(floorPat, x, y, 256.5, 256.5);
  for (let i = Math.floor(x0 / 210) - 1; i <= (x0 + V.w) / 210 + 1; i++) for (let j = Math.floor(y0 / 210) - 1; j <= (y0 + V.h) / 210 + 1; j++) {
    const h = hash(i, j), x = i * 210 + hash(j, i + 9) * 130 + 40, y = j * 210 + hash(i + 5, j) * 130 + 40;
    if (h < .13) { /* 排水格柵，透出爐火 */ ctx.fillStyle = '#0c0814'; rr(ctx, x - 34, y - 24, 68, 48, 5); ctx.fill(); const g = ctx.createRadialGradient(x, y, 2, x, y, 90); g.addColorStop(0, LK.theme.glow + '55'); g.addColorStop(1, LK.theme.glow + '00'); ctx.fillStyle = g; ctx.fillRect(x - 90, y - 90, 180, 180); ctx.fillStyle = LK.theme.glow; for (let k = 0; k < 5; k++) { rr(ctx, x - 28 + k * 12, y - 18, 6, 36, 2); ctx.fill(); } }
    else if (h < .27) { ctx.save(); ctx.globalAlpha = .17; ctx.strokeStyle = LK.color; ctx.lineWidth = 4; MOTIF[LK.id](x, y); ctx.restore(); }
    else if (h < .42) { ctx.fillStyle = ['rgba(77,184,255,.12)', 'rgba(255,93,143,.11)', 'rgba(255,210,63,.09)', 'rgba(110,220,160,.1)'][Math.floor(h * 1000) % 4]; ctx.beginPath(); ctx.ellipse(x, y, 40, 22, h * 9, 0, 7); ctx.ellipse(x + 34, y + 14, 14, 9, 0, 0, 7); ctx.fill(); }
    else if (h < .53) { ctx.fillStyle = 'rgba(205,225,255,.28)'; for (let k = 0; k < 6; k++) { const a = k * 2.4 + h * 20, q = 8 + k * 6; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); ctx.lineTo(x + Math.cos(a) * q + 9, y + Math.sin(a) * q + 3); ctx.lineTo(x + Math.cos(a) * q + 2, y + Math.sin(a) * q + 8); ctx.fill(); } }
    else if (h < .59) { ctx.save(); ctx.translate(x, y); ctx.rotate(h > .56 ? 0 : 1.5708); for (let k = 0; k < 7; k++) { ctx.fillStyle = k % 2 ? 'rgba(20,14,30,.6)' : 'rgba(255,180,60,.2)'; ctx.beginPath(); ctx.moveTo(-70 + k * 20, 7); ctx.lineTo(-60 + k * 20, -7); ctx.lineTo(-40 + k * 20, -7); ctx.lineTo(-50 + k * 20, 7); ctx.fill(); } ctx.restore(); }
  }
}
const shadow = (x, y, w) => { ctx.fillStyle = 'rgba(5,3,12,.45)'; ctx.beginPath(); ctx.ellipse(x + 5, y + 1, w, w * .36, 0, 0, 7); ctx.fill(); };
function drawFoe(e) {
  if (e.off > 3) { const q = e.off; e.off = 0; for (const k of [-1, 1]) drawFoe(Object.assign(Object.create(e), { x: e.x + k * q, sz: .82 })); e.off = q; return; }
  const im = jar(e.sub), wob = e.hold > 0 ? 0 : Math.sin(e.t * 7 + e.ph) * .06, sq = e.sq || 0, air = e.air || 0;
  let x = e.x, y = e.y - air; if (e.st === 'wind') x += Math.sin(time * 60) * 2;
  if (e.act === 'drift' || e.act === 'inert' || e.form === 2) y -= 7 + Math.sin(e.t * 3) * 4;
  if (e.act === 'chill') { const near = Math.hypot(P.x - e.x, P.y - e.y) < 130; ctx.fillStyle = near ? 'rgba(120,205,255,.1)' : 'rgba(120,205,255,.035)'; ctx.strokeStyle = near ? 'rgba(150,220,255,.4)' : 'rgba(150,220,255,.07)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(e.x, e.y - 6, 92, 70, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  if (e.act === 'take') { ctx.strokeStyle = 'rgba(200,160,255,.4)'; ctx.lineWidth = 2; const q = 1 - (e.t * .8 + e.ph) % 1; ctx.beginPath(); ctx.ellipse(e.x, e.y - 8, 24 + q * 60, 18 + q * 44, 0, 0, 7); ctx.stroke(); }
  ctx.save(); ctx.globalAlpha = e.ghost ? .32 : e.form === 2 ? .72 : 1; ctx.translate(x, y); ctx.rotate(wob); ctx.scale(e.sz * (1 + sq * .6), e.sz * (1 - sq) * (1 + Math.abs(Math.sin(e.t * 7 + e.ph)) * .03)); ctx.drawImage(im, -30, -67, 60, 70);
  if (e.hurt > 0) { ctx.globalCompositeOperation = 'source-atop'; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(255,255,255,.6)'; rr(ctx, -23, -43, 46, 43, 8); ctx.fill(); }
  if (e.st === 'crack') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-14, -42); ctx.lineTo(-4, -32); ctx.lineTo(-11, -23); ctx.lineTo(3, -14); ctx.lineTo(-3, -2); ctx.moveTo(-4, -32); ctx.lineTo(12, -28); ctx.stroke(); }
  if (e.guard) { ctx.strokeStyle = '#a8f0ff'; ctx.fillStyle = 'rgba(168,240,255,.22)'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(Math.cos(i * 1.0472) * 34, -26 + Math.sin(i * 1.0472) * 34); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (e.hold > 0) { ctx.strokeStyle = '#ff9dbb'; ctx.lineWidth = 2; ctx.strokeRect(-26, -46, 52, 48); ctx.beginPath(); ctx.moveTo(-26, -46); ctx.lineTo(26, 2); ctx.moveTo(26, -46); ctx.lineTo(-26, 2); ctx.stroke(); }
  if (e.act === 'inert' || e.act === 'clean') { ctx.strokeStyle = e.act === 'inert' ? 'rgba(255,160,230,.55)' : 'rgba(120,240,200,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -28, 33, 36, 0, 0, 7); ctx.stroke(); }
  if (e.act === 'burst' && e.st === 'wind') { ctx.fillStyle = '#ff8a3c'; for (const q of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(q - 6, -58); ctx.quadraticCurveTo(q - 5, -68, q, -76 - Math.random() * 6); ctx.quadraticCurveTo(q + 5, -68, q + 6, -58); ctx.fill(); } }
  if ((e.act === 'conduct' || e.act === 'give') && e.st === 'wind') { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 9; i++) ctx.lineTo(-26 + i * 6.5, -50 + (i % 2 ? -7 : 2)); ctx.stroke(); }
  if ((e.act === 'brittle' && e.st === 'wind') || (e.act === 'grab' && e.st === 'dash')) { ctx.fillStyle = '#ffdf70'; ctx.font = '900 22px "Noto Sans TC",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', 0, -64); }
  ctx.restore();
}
function drawBoss(b) {
  shadow(b.x, b.y, 52); const im = jar(b.sub, true, hidden(b.sub)), s = 2.1;
  ctx.save(); ctx.translate(b.x, b.y - Math.abs(Math.sin(b.t * 3)) * 5); ctx.rotate(Math.sin(b.t * 3) * .04); if (b.inv > 0 && Math.floor(time * 12) % 2) ctx.globalAlpha = .55;
  ctx.fillStyle = '#4b3d70'; for (const k of [-1, 1]) { ctx.save(); ctx.translate(k * 52, -52); ctx.rotate(k * (-.3 + Math.sin(b.t * 3) * .25)); rr(ctx, -9, -4, 18, 46, 8); ctx.fill(); ctx.fillStyle = '#6a5a96'; ctx.beginPath(); ctx.arc(0, 44, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#4b3d70'; ctx.restore(); }
  ctx.drawImage(im, -30 * s, -67 * s, 60 * s, 70 * s);
  if (b.def.king) { ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30, -112); ctx.lineTo(-34, -146); ctx.lineTo(-15, -130); ctx.lineTo(0, -154); ctx.lineTo(15, -130); ctx.lineTo(34, -146); ctx.lineTo(30, -112); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (b.hurt > 0) { ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(ctx, -48, -90, 96, 90, 14); ctx.fill(); }
  ctx.restore();
}
function drawPlayer() {
  const c = BT[G.sel].c, run = P.moving ? Math.sin(P.step) : 0, bob = P.moving ? Math.abs(Math.cos(P.step)) * 2.5 : Math.sin(time * 2.5) * .8;
  shadow(P.x, P.y, 15); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(P.x, P.y, 20, 8, 0, 0, 7); ctx.stroke();
  if (hasAura()) { ctx.strokeStyle = c + '66'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(P.x, P.y - 10, 105, 92, 0, 0, 7); ctx.stroke(); ctx.fillStyle = c; for (let i = 0; i < 9; i++) { const a = time * 2.6 + i * .698; ctx.beginPath(); ctx.arc(P.x + Math.cos(a) * 104, P.y - 10 + Math.sin(a) * 91, 5, 0, 7); ctx.fill(); } }
  ctx.save(); ctx.globalAlpha = P.inv > 0 && Math.floor(time * 14) % 2 ? .5 : 1; ctx.translate(P.x, P.y); ctx.scale(P.face, 1);
  ctx.fillStyle = '#2f2747'; rr(ctx, -8 + run * 3, -10, 7, 11, 3); ctx.fill(); rr(ctx, 1 - run * 3, -10, 7, 11, 3); ctx.fill();
  ctx.translate(0, -bob);
  ctx.fillStyle = '#f4efe3'; ctx.beginPath(); ctx.moveTo(-9, -28); ctx.lineTo(9, -28); ctx.lineTo(14, -5); ctx.lineTo(-14, -5); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#cfc6d8'; ctx.beginPath(); ctx.moveTo(-9, -28); ctx.lineTo(-3, -28); ctx.lineTo(-7, -5); ctx.lineTo(-14, -5); ctx.fill();
  ctx.fillStyle = '#5a4f80'; ctx.beginPath(); ctx.moveTo(2, -28); ctx.lineTo(9, -28); ctx.lineTo(6, -18); ctx.fill();
  ctx.fillStyle = '#f2c9a2'; ctx.beginPath(); ctx.arc(1, -37, 11.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#3b2a4a'; ctx.beginPath(); ctx.arc(0, -40, 12.5, 2.7, 6.5); ctx.quadraticCurveTo(4, -44, -4, -41); ctx.quadraticCurveTo(-9, -39, -11, -33); ctx.fill();
  ctx.strokeStyle = '#1b1626'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-11, -38); ctx.lineTo(12, -38); ctx.stroke();
  ctx.fillStyle = '#e9f6ff'; rr(ctx, 0, -43, 13, 10, 4); ctx.fill(); ctx.fillStyle = c; rr(ctx, 2, -41, 9, 6, 2.5); ctx.fill(); ctx.fillStyle = '#1b1626'; ctx.fillRect(6, -40, 2.4, 4);
  ctx.restore();
  ctx.save(); ctx.translate(P.x, P.y - 18 - bob); ctx.rotate(P.aim); const k = P.recoil * 40; ctx.fillStyle = '#3a3155'; rr(ctx, 4 - k, -5, 20, 10, 4); ctx.fill(); ctx.fillStyle = c; rr(ctx, 10 - k, -3, 9, 6, 2); ctx.fill(); ctx.fillStyle = '#d8d0ea'; ctx.fillRect(22 - k, -4, 5, 8); ctx.restore();
}
function drawGhost() {
  const x = P.gx, y = P.gy + Math.sin(time * 2.3) * 4; ctx.save(); ctx.translate(x, y); ctx.globalAlpha = .9; ctx.fillStyle = '#dff1ff'; ctx.beginPath(); ctx.moveTo(-10, 12); ctx.lineTo(-10, -4); ctx.arc(0, -4, 10, Math.PI, 0); ctx.lineTo(10, 12); ctx.lineTo(6.7, 8); ctx.lineTo(3.3, 12); ctx.lineTo(0, 8); ctx.lineTo(-3.3, 12); ctx.lineTo(-6.7, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#19142a'; ctx.beginPath(); ctx.arc(-3 + P.face * 1.5, -4, 1.9, 0, 7); ctx.arc(4 + P.face * 1.5, -4, 1.9, 0, 7); ctx.fill(); ctx.restore();
}
function drawShot(b) {
  const a = Math.atan2(b.vy, b.vx), c = BT[b.m].c, g = WEAPON[b.m].g || BT[b.m].glyph; ctx.save(); ctx.translate(b.x, b.y);
  const glyph = (x, y, z) => { ctx.font = '700 ' + (g.length > 2 ? z * .8 : z) + 'px "IBM Plex Mono","Noto Sans TC",monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#10101a'; ctx.fillText(g, x, y + .5); };
  if (small(b)) { ctx.rotate(a); ctx.fillStyle = c; ctx.fillRect(-7, -3, 14, 6); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(1, -2, 5, 4); }
  else if (b.m === 'ion') { const o = time * 14; ctx.font = '700 12px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (const [s, q, k] of [['+', c, 0], ['−', '#ffb4c7', Math.PI]]) { const x = Math.cos(o + k) * 7, y = Math.sin(o + k) * 7; ctx.fillStyle = q; ctx.beginPath(); ctx.arc(x, y, 7.5, 0, 7); ctx.fill(); ctx.fillStyle = '#10101a'; ctx.fillText(s, x, y + .5); } }
  else if (b.st === 'spray') { ctx.save(); ctx.rotate(a); ctx.globalAlpha = .5; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(0, 0); ctx.stroke(); ctx.restore(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, g === 'e⁻' ? 5.5 : 8.5, 0, 7); ctx.fill(); if (g === 'e⁻') { ctx.fillStyle = '#10101a'; ctx.fillRect(-3, -1, 6, 2); } else glyph(0, 0, 12); }
  else if (b.st === 'chain') { ctx.save(); ctx.rotate(a); ctx.fillStyle = c + 'aa'; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.6; for (const k of [-6, 6]) { ctx.beginPath(); ctx.arc(k, 0, 9, 0, 7); ctx.fill(); ctx.stroke(); } ctx.restore(); if (b.m === 'cov') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -3, 2.2, 0, 7); ctx.arc(0, 3, 2.2, 0, 7); ctx.fill(); } else glyph(0, 0, 12); }
  else if (b.st === 'wave') { ctx.save(); ctx.rotate(a); ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) { ctx.globalAlpha = 1 - k * .33; ctx.strokeStyle = c; ctx.lineWidth = 6 - k * 1.6; ctx.beginPath(); ctx.arc(-b.r - k * 9, 0, b.r * 1.15, -.85, .85); ctx.stroke(); } ctx.restore(); }
  else if (b.st === 'split') { ctx.save(); ctx.rotate(time * 9); for (let k = 0; k < 2; k++) { ctx.rotate(Math.PI); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 1.5, 11, 0, Math.PI); ctx.closePath(); ctx.fill(); } ctx.restore(); glyph(0, 0, 12); }
  else { ctx.fillStyle = c + '55'; ctx.beginPath(); ctx.arc(0, 0, 14 + Math.sin(time * 20) * 1.5, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill(); glyph(0, 0, 12); }
  ctx.restore();
}
function drawFx() {
  for (const f of fx) {
    if (f.k === 'p') { ctx.globalAlpha = clamp(f.t * 3, 0, 1); ctx.fillStyle = f.c; ctx.fillRect(f.x - f.s / 2, f.y - f.s / 2, f.s, f.s); }
    else if (f.k === 'boom') {
      const u = 1 - f.t / .28, q = f.r * (.35 + .65 * u), c = BT[f.m].c; ctx.globalAlpha = 1 - u; ctx.strokeStyle = c; ctx.lineWidth = 3;
      if (f.m === 'ion') { ctx.strokeRect(f.x - q * .72, f.y - q * .72, q * 1.44, q * 1.44); ctx.font = '700 15px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; for (let i = 0; i < 8; i++) { const a = i * .785 + .4; ctx.fillStyle = i % 2 ? c : '#ffb4c7'; ctx.fillText(i % 2 ? '+' : '−', f.x + Math.cos(a) * q, f.y + Math.sin(a) * q + 5); } }
      else { ctx.beginPath(); ctx.arc(f.x, f.y, q, 0, 7); ctx.stroke(); ctx.globalAlpha = (1 - u) * .25; ctx.fillStyle = c; ctx.fill(); ctx.globalAlpha = 1 - u; const g = WEAPON[f.m].g; for (let i = 0; i < 8; i++) { const a = i * .785 + .4, x = f.x + Math.cos(a) * q, y = f.y + Math.sin(a) * q; if (g) { ctx.fillStyle = c; ctx.font = '700 14px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.fillText(g, x, y + 5); } else { ctx.beginPath(); ctx.arc(x, y, 5 * (1 - u) + 2, 0, 7); ctx.fill(); } } }
    }
    else if (f.k === 'link') { ctx.globalAlpha = f.t / .22; ctx.strokeStyle = f.c; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fff'; const mx = (f.x + f.x2) / 2, my = (f.y + f.y2) / 2; ctx.beginPath(); ctx.arc(mx, my - 5, 3, 0, 7); ctx.arc(mx, my + 5, 3, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1; const fs = Math.max(15, 13 / V.s); ctx.font = '700 ' + fs + 'px "Noto Sans TC",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12,8,22,.85)'; ctx.lineJoin = 'round';
  for (const f of fx) if (f.k === 'txt') { ctx.globalAlpha = clamp(f.t * 2, 0, 1); ctx.strokeText(f.s, f.x, f.y); ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, f.y); }
  for (const f of fx) if (f.k === 'big') { ctx.globalAlpha = clamp(f.t * 2.5, 0, 1); ctx.textAlign = 'center'; ctx.font = '900 40px "Noto Serif TC",serif'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(12,8,22,.85)'; const x = P.x + camX, y = P.y + camY + (V.ph > V.pw ? V.h * .16 : -V.h * .2); ctx.strokeText(f.s, x, y); ctx.fillStyle = f.c; ctx.fillText(f.s, x, y); }
  ctx.globalAlpha = 1;
}
/* 頭目戰時鏡頭往頭目偏，兩邊都看得清楚 */
let camX = 0, camY = 0;
function render() {
  const bx = boss ? clamp((boss.x - P.x) * .38, -V.w * .2, V.w * .2) : 0; let by = boss ? clamp((boss.y - 70 - P.y) * .5, -V.h * .27, V.h * .2) : 0;
  if (boss && V.ph > V.pw && !$('side').hidden) by -= Math.min(95, V.ph * .12) / V.s;
  camX += (bx - camX) * .06; camY += (by - camY) * .06;
  const k = V.s * V.dpr, sh = shake > 0 && !calm ? 6 * shake : 0, cx = P.x + camX + rnd(-sh, sh), cy = P.y - 16 + camY + rnd(-sh, sh);
  ctx.setTransform(k, 0, 0, k, cv.width / 2 - cx * k, cv.height / 2 - cy * k);
  drawFloor(cx, cy);
  for (const q of puds) { ctx.globalAlpha = Math.min(1, q.t) * (q.t > 3.2 ? (3.6 - q.t) * 2.5 : 1) * .8; ctx.fillStyle = q.c; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r, q.r * .6, 0, 0, 7); ctx.ellipse(q.x + q.r * .8, q.y + 5, 7, 4.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(q.x - 7, q.y - 4, 5, 2.6, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  for (const g of gems) { const y = g.y - 6 + Math.sin(g.t * 4) * 2; if (g.k === 'heal') { ctx.fillStyle = '#8fd0ff'; ctx.beginPath(); ctx.moveTo(g.x, y - 12); ctx.quadraticCurveTo(g.x + 11, y + 3, g.x, y + 7); ctx.quadraticCurveTo(g.x - 11, y + 3, g.x, y - 12); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(g.x - 1.2, y - 4, 2.4, 8); ctx.fillRect(g.x - 4, y - 1.2, 8, 2.4); } else { ctx.fillStyle = '#5fcfa6'; ctx.beginPath(); ctx.moveTo(g.x, y - 7); ctx.lineTo(g.x + 5, y); ctx.lineTo(g.x, y + 7); ctx.lineTo(g.x - 5, y); ctx.fill(); ctx.fillStyle = '#c9ffe9'; ctx.beginPath(); ctx.moveTo(g.x, y - 7); ctx.lineTo(g.x, y); ctx.lineTo(g.x - 5, y); ctx.fill(); } }
  for (const e of foes) if (!e.ghost) shadow(e.x, e.y, 20 - (e.air || 0) * .3);
  if (tgt && scene !== 'title') { const r = (tgt.boss ? 62 : 28) + Math.sin(time * 8) * 1.5; ctx.strokeStyle = BT[G.sel].c; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y - 2, r, r * .45, 0, 0, 7); ctx.stroke(); ctx.fillStyle = BT[G.sel].c; const ty = tgt.y - (tgt.boss ? 150 : 68) + Math.sin(time * 6) * 3; ctx.beginPath(); ctx.moveTo(tgt.x - 9, ty - 9); ctx.lineTo(tgt.x + 9, ty - 9); ctx.lineTo(tgt.x, ty + 3); ctx.fill(); }
  const ents = foes.map(e => [e.y, e]); if (boss) ents.push([boss.y, boss]); ents.sort((a, b) => a[0] - b[0]);
  for (const [, e] of ents) { if (e.boss) drawBoss(e); else if (Math.abs(e.x - cx) < V.w / 2 + 50 && Math.abs(e.y - cy) < V.h / 2 + 80) drawFoe(e); }
  if (scene !== 'title') { drawGhost(); drawPlayer(); }
  for (const b of shots) drawShot(b);
  for (const b of eshots) { if (b.k === 'e') { ctx.fillStyle = 'rgba(255,210,63,.28)'; ctx.beginPath(); ctx.arc(b.x, b.y, 13, 0, 7); ctx.fill(); ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.arc(b.x, b.y, 7.5, 0, 7); ctx.fill(); ctx.fillStyle = '#10101a'; ctx.fillRect(b.x - 4, b.y - 1.2, 8, 2.4); } else if (b.k === 'h') { ctx.fillStyle = 'rgba(255,110,40,.4)'; ctx.beginPath(); ctx.arc(b.x, b.y, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd08a'; ctx.beginPath(); ctx.arc(b.x, b.y, 6.5, 0, 7); ctx.fill(); } else if (b.k === 's') { ctx.fillStyle = 'rgba(150,140,130,.75)'; for (const [q, w, z] of [[-6, 2, 8], [5, -3, 9], [3, 6, 6]]) { ctx.beginPath(); ctx.arc(b.x + q, b.y + w, z, 0, 7); ctx.fill(); } } else { ctx.fillStyle = '#2b2142'; ctx.strokeStyle = '#d7b8ff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8d6ff'; ctx.font = '700 15px "Noto Sans TC",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', b.x, b.y + 1); } }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(light, 0, 0, cv.width, cv.height);
  ctx.setTransform(k, 0, 0, k, cv.width / 2 - cx * k, cv.height / 2 - cy * k); drawFx();
  ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  if (boss && scene !== 'title') { const x = (boss.x - cx) * V.s, y = (boss.y - 40 - cy) * V.s, mx = V.pw / 2 - 26, my = V.ph / 2 - 60; if (Math.abs(x) > mx || Math.abs(y) > my) { const q = Math.min(mx / Math.abs(x || 1), my / Math.abs(y || 1)); ctx.save(); ctx.translate(V.pw / 2 + x * q, V.ph / 2 + y * q); ctx.rotate(Math.atan2(y, x)); ctx.fillStyle = '#ff7a3c'; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-9, -11); ctx.lineTo(-9, 11); ctx.fill(); ctx.restore(); } }
  if (stick && stick.on) { ctx.strokeStyle = 'rgba(240,234,220,.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(stick.x0, stick.y0, 46, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(240,234,220,.45)'; ctx.beginPath(); ctx.arc(stick.x0 + stick.dx * 46, stick.y0 + stick.dy * 46, 20, 0, 7); ctx.fill(); }
}

/* ============ 主迴圈 ============ */
let last = performance.now();
function loop(now) {
  const dt = clamp((now - last) / 1000, 0, .05); last = now;
  if (scene === 'play') { update(dt); if (scene === 'play') { updateFx(dt); hudTick(); } }
  else if (scene === 'title') { time += dt; if (!calm) for (const e of foes) { e.t += dt; e.x += Math.cos(e.ph + time * .3) * 9 * dt; e.y += Math.sin(e.ph + time * .3) * 9 * dt; } }
  else time += dt * .2;
  render(); requestAnimationFrame(loop);
}
function start() {
  initAudio(); newGame(); $('title').hidden = true; $('dlg').hidden = true; D = null; $('hud').hidden = false; $('ghost').hidden = $('side').hidden = true; ghostT = sideT = 0; scene = 'play'; paint(); last = performance.now(); hudAll();
  if (document.activeElement) document.activeElement.blur();
}
function setStage(id) {
  if (!SV_STAGES[id]) return; ST = SV_STAGES[id]; save.stage = id; persist();
  try { history.replaceState(null, '', '#' + id); } catch (e) {}
}
function drawUnits() {
  $('units').innerHTML = ORDER.map(id => { const u = SV_STAGES[id], n = (save.st[id] || {}).runs; return '<button data-u="' + id + '" style="--c:' + u.color + '" aria-pressed="' + (ST.id === id) + '"' + (n ? ' class="seen"' : '') + '><i>' + u.no + '</i>' + u.name + '</button>'; }).join('');
  $('about').textContent = ST.endless ? '約 10 秒換一個單元，愈打愈快，沒有終點。' : ST.mix ? '每一波換一個單元，模組也跟著換，最後對上迷思之王。' : '模組：' + ST.mods.map(m => BT[m].name).join('、');
}
$('units').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; setStage(b.dataset.u); showTitle(); if (ev.detail) document.activeElement.blur(); else $('units').querySelector('[aria-pressed=true]').focus(); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (scene === 'title' && SV_STAGES[h] && h !== ST.id) { setStage(h); showTitle(); } });
function showTitle() {
  scene = 'title'; newGame(); paint(); $('dlg').hidden = true; D = null; $('hud').hidden = true; $('title').hidden = false; tgt = null;
  const all = ST.mix ? ST.mix.reduce((o, id) => o.concat(shuffle(SV_STAGES[id].trick).slice(0, 4)), []) : [...new Set([].concat(ST.trick, ...ST.mods.map(poolOf)))], por = V.ph > V.pw;
  const cx = por ? 0 : V.w * .27, cy = por ? -V.h * .33 : 24;
  let i = 0; for (const k of shuffle(all)) {
    let x, y; do { const a = i * 2.4, r = 30 + 62 * Math.sqrt(i); x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r * .84; i++; } while (i < 300 && (por ? y > -V.h * .2 || y < -V.h / 2 + 50 : x < V.w * .06));
    if (Math.abs(x) < V.w / 2 + 20 && Math.abs(y) < V.h / 2 + 20) spawnAt(k, x, y, { act: 'soft' });
  }
  for (let j = 0; j < 40; j++) separate();
  drawPace(); drawUnits(); $('bMute').textContent = '音效 ' + (save.muted ? '關' : '開'); $('best').hidden = !rec().runs; $('best').textContent = ST.endless ? '玩過 ' + rec().runs + ' 場，最久 ' + mmss(rec().t || 0) + '，最長連對 ' + (rec().run || 0) : (ST.mix ? '這個模式玩過 ' : '這個單元玩過 ') + rec().runs + ' 場，最多擊破 ' + rec().best + ' 瓶';
}
addEventListener('resize', fit); fit(); setStage(SV_STAGES[location.hash.slice(1)] ? location.hash.slice(1) : save.stage); showTitle();
if (document.fonts && document.fonts.ready) { document.fonts.load('700 12px "IBM Plex Mono"', 'NaCl₂').catch(() => {}); document.fonts.ready.then(() => { sprites = {}; }); }
requestAnimationFrame(loop);
window.__sv = { get ST() { return ST; }, get puds() { return puds; }, get WAVES() { return WAVES; }, WAVE, ORDER, QS, UNIT, GROUP, WEAPON, SPR: jar, setStage, showTitle, poolOf, flat, rec, get G() { return G; }, get P() { return P; }, get foes() { return foes; }, get boss() { return boss; }, get tgt() { return tgt; }, get D() { return D; }, get J() { return J; }, get scene() { return scene; }, get save() { return save; }, get shots() { return shots; }, get eshots() { return eshots; }, V, start, update, updateFx, selectMod, answer, takeUp, openObs, openLevel, openDown, dlgAct, startWave, startBoss, upgrades, spawnAt, unlock() { dlgLock = 0; }, hudAll };
})();

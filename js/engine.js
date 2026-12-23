/* 遊戲引擎：物理、輸入、觀察、提示、謎題、圖鑑與繪圖。內容資料在 data/*.js。 */
(() => {
'use strict';
const VW = 960, VH = 544;
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const stage = $('stage');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);

/* ============ STATE ============ */
const SAVE_KEY = 'bond-furnace-v1';
const S = {
  scene: 'title', room: 'central', entry: 'start',
  modules: {}, sel: null,
  flags: {},
  codex: {}, myth: {}, dead: {}, hint: {}, seen: {}, puz: {}, adv: {}, muted: false
};
function resetState() {
  S.room = 'central'; S.entry = 'start';
  S.modules = {}; S.sel = null;
  S.flags = {};
  S.codex = {}; S.myth = {}; S.dead = {}; S.hint = {}; S.seen = {}; S.puz = {}; S.adv = {};
}
function saveData() {
  return { room: S.room, entry: S.entry, modules: S.modules, sel: S.sel, flags: S.flags, codex: S.codex, myth: S.myth, dead: S.dead, hint: S.hint, seen: S.seen, puz: S.puz, adv: S.adv };
}
function applySave(d) {
  resetState();
  if (!d) return;
  Object.assign(S.modules, d.modules || {});
  Object.assign(S.flags, d.flags || {});
  S.codex = d.codex || {}; S.myth = d.myth || {}; S.dead = d.dead || {}; S.hint = d.hint || {}; S.seen = d.seen || {}; S.puz = d.puz || {}; S.adv = d.adv || {};
  S.room = ROOMS[d.room] ? d.room : 'central'; S.entry = d.entry || 'start'; S.sel = d.sel || null;
  /* 舊版存檔只有鍵結熔爐：直接打開中央實驗室的封印，讓玩家走得回去 */
  if (S.modules.ion || S.modules.cov || S.modules.met) { S.flags.s_hubMix = true; S.flags.s_hubNob = true; }
}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(saveData())); } catch (e) {} }
function readSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

/* ============ AUDIO ============ */
let ac = null;
function initAudio() { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} }
function beep(f, d = 0.1, type = 'square', v = 0.035, slide = 0) {
  if (S.muted || !ac) return;
  try {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d);
  } catch (e) {}
}
const sfx = {
  jump: () => beep(300, .12, 'square', .03, 220),
  fire: t => beep(t === 'ion' ? 520 : t === 'cov' ? 380 : t === 'pho' ? 900 : 700, .09, 'sawtooth', .03, -200),
  good: () => { beep(660, .08, 'triangle', .05); setTimeout(() => beep(990, .12, 'triangle', .05), 70); },
  bad: () => beep(150, .18, 'square', .04, -60),
  kill: () => { beep(440, .1, 'triangle', .05); setTimeout(() => beep(660, .1, 'triangle', .05), 80); setTimeout(() => beep(880, .18, 'triangle', .05), 160); },
  get: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .16, 'triangle', .05), i * 90)),
  zip: () => beep(200, .25, 'sawtooth', .04, 600),
  hit: () => beep(110, .15, 'square', .04, -40)
};

/* ============ RUNTIME ============ */
let room = null, enemies = [], objs = [], doors = [], proj = [], eproj = [], parts = [], texts = [], boss = null;
let time = 0, busy = false, scale = 1, dpr = 1, shake = 0;
const cam = { x: 0 };
const p = { x: 0, y: 0, w: 20, h: 28, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, jumpBuf: 0, cd: 0, inv: 0, stun: 0, zip: null, safe: { x: 0, y: 0 }, safeT: 0, intBuf: 0, hurtMsg: 0 };

function mkEnemy(d, idx) {
  const w = 34, h = 44, s = SUBST[d.sub], act = s.act || 'soft';
  const fly = act === 'drift' || act === 'inert' || ACT_FLY.includes(d.sub);
  const e = { sub: d.sub, hide: d.hide || [], idx, w, h, hp: s.hp || 3, maxhp: s.hp || 3, dir: Math.random() < .5 ? -1 : 1,
    act, fly, lv: ACT_LV[d.sub] || 1, st: 'move', tm: 0.6 + Math.random(), vy: 0, sq: 0, sep: 0, ghost: false, guard: false, crack: 0,
    patrol: [d.c0 * T, d.c1 * T], t: Math.random() * 6, hurt: 0, dead: false, lastWrong: -9, die: 0 };
  e.y0 = FLOOR - h - (fly ? 12 : 0); e.y = e.y0;
  e.x = ((d.c0 + d.c1) / 2) * T - w / 2;
  return e;
}
function mkBoss(def) {
  return { def, x: 20 * T, y: FLOOR - 128, w: 96, h: 128, phase: 0, hp: 3, state: 'intro', timer: 2.4, atk: 2.2, hurt: 0, inv: 0, t: 0, lastWrong: -9, low: true, dead: false, die: 0 };
}

function loadRoom(id, doorId) {
  room = ROOMS[id](S); room.id = id; room.region = regionOf(id); S.room = id;
  enemies = room.enemies.map((d, i) => mkEnemy(d, i)).filter(e => !S.dead[id + ':' + e.idx]);
  objs = room.objs.filter(o => !(o.t === 'wall' && S.flags.wall));
  doors = room.doors;
  proj = []; eproj = []; parts = []; texts = [];
  boss = (room.boss && !S.flags[room.boss.flag]) ? mkBoss(room.boss) : null;
  objs.forEach(o => { if (o.t === 'gate' || o.t === 'seal') o.amt = S.flags[o.flag] ? 1 : 0; if (o.t === 'hatom') { o.n = o.n0; o.done = !!S.flags[o.flag]; if (o.done) o.n = o.goal; } });
  const d = doors.find(x => x.id === doorId) || doors[0];
  p.x = d.x + d.w / 2 - p.w / 2; p.y = FLOOR - p.h; p.vx = 0; p.vy = 0; p.zip = null; p.inv = 0.6; p.stun = 0;
  p.safe = { x: p.x, y: p.y }; p.safeT = 0; S.entry = doorId;
  cam.x = clamp(p.x + p.w / 2 - VW / 2, 0, room.w * T - VW);
  fixSel(); updateHud(); updateBossBar(); if (S.scene !== 'title') persist();
}
function regionOf(id) { return REGIONS.find(R => R.rooms.includes(id)) || null; }
function roomMods() {
  if (boss && room.boss) { const ph = boss.def.phases[boss.phase]; if (ph.mods) return ph.mods; }
  return (room && room.mods) || (room && room.region && room.region.mods) || Object.keys(BT);
}
function fixSel() {
  const ms = roomMods();
  if (!ms.includes(S.sel) || !S.modules[S.sel]) S.sel = ms.find(m => S.modules[m]) || null;
}

/* ============ TILE / PHYSICS ============ */
function tile(c, r) { if (c < 0 || c >= room.w || r < 0) return 1; if (r >= room.h) return 0; return room.g[r * room.w + c]; }
function solidObjs() { return objs.filter(o => (o.t === 'wall' && !S.flags.wall) || ((o.t === 'gate' || o.t === 'seal') && o.amt < 0.6)); }
const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function moveX(e, dx, solids) {
  if (!dx) return false;
  e.x += dx; let hit = false;
  const r0 = Math.floor(e.y / T), r1 = Math.floor((e.y + e.h - 0.01) / T);
  const c0 = Math.floor(e.x / T), c1 = Math.floor((e.x + e.w - 0.01) / T);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (tile(c, r) === 1) { e.x = dx > 0 ? c * T - e.w : (c + 1) * T; hit = true; }
  for (const s of solids) if (ov(e, s)) { e.x = dx > 0 ? s.x - e.w : s.x + s.w; hit = true; }
  return hit;
}
function moveY(e, dy, solids) {
  e.y += dy; let hit = false;
  const r0 = Math.floor(e.y / T), r1 = Math.floor((e.y + e.h - 0.01) / T);
  const c0 = Math.floor(e.x / T), c1 = Math.floor((e.x + e.w - 0.01) / T);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (tile(c, r) === 1) { e.y = dy > 0 ? r * T - e.h : (r + 1) * T; hit = true; }
  for (const s of solids) if (ov(e, s)) { e.y = dy > 0 ? s.y - e.h : s.y + s.h; hit = true; }
  return hit;
}
function inLava(e) {
  const c0 = Math.floor((e.x + 4) / T), c1 = Math.floor((e.x + e.w - 4) / T);
  const r0 = Math.floor((e.y + 6) / T), r1 = Math.floor((e.y + e.h - 2) / T);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (tile(c, r) === 2) return true;
  return false;
}

/* ============ INPUT ============ */
const keys = {};
const isL = () => keys.ArrowLeft || keys.KeyA, isR = () => keys.ArrowRight || keys.KeyD;
const isJump = () => keys.Space || keys.ArrowUp || keys.KeyW;
const isFire = () => keys.KeyJ || keys.KeyX || keys.KeyZ;
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  const rep = e.repeat; keys[e.code] = true;
  if (!rep) onKey(e.code);
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function onKey(code) {
  initAudio();
  if (busy) return;
  switch (S.scene) {
    case 'title': if (code === 'Enter' || code === 'Space') startGame(false); return;
    case 'end': if (code === 'Enter') endContinue(); return;
    case 'card': if (['Enter', 'Space', 'KeyE', 'Escape'].includes(code)) closeCard(); return;
    case 'codex': if (code === 'Escape' || code === 'KeyC') closeCodex(); return;
    case 'puzzle': if (code === 'Escape') closePuzzle(); return;
    case 'observe':
      if (code === 'KeyE' || code === 'Escape') exitObserve();
      else if (code === 'ArrowLeft' || code === 'KeyA') cycleObs(-1);
      else if (code === 'ArrowRight' || code === 'KeyD') cycleObs(1);
      else if (/^Digit[1-9]$/.test(code)) pickIdx(+code.slice(5) - 1);
      else if (code === 'KeyH') giveHint(obsList[obsIdx], true);
      return;
    case 'play':
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') p.jumpBuf = 0.13;
      else if (/^Digit[1-9]$/.test(code)) pickIdx(+code.slice(5) - 1);
      else if (code === 'KeyQ') cycleMod();
      else if (code === 'BracketLeft' || code === 'Comma') stepEnergy(-1);
      else if (code === 'BracketRight' || code === 'Period') stepEnergy(1);
      else if (code === 'KeyE') enterObserve();
      else if (code === 'KeyH') askHint();
      else if (code === 'KeyC') openCodex();
      else if (code === 'ArrowDown' || code === 'KeyS') p.intBuf = 0.2;
      else if (code === 'KeyM') toggleMute();
      return;
  }
}

/* ============ UI helpers ============ */
let ghostTimer = 0;
function say(text, ms = 7000, lv) {
  const g = $('ghost'); $('gtxt').innerHTML = esc(text) + (lv ? '<span class="lv">提示 ' + lv + '/3</span>' : '');
  g.hidden = false; clearTimeout(ghostTimer); ghostTimer = setTimeout(() => { g.hidden = true; }, ms);
}
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
let toastTimer = 0;
function toastMyth(id) {
  const m = MYTHS[id]; const t = $('toast');
  t.innerHTML = '<h4>迷思破解</h4><div class="w">' + esc(m.wrong) + '</div><div class="r">' + esc(m.right) + '</div>';
  t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 9000);
}
const allSubs = () => REGIONS.flatMap(R => R.subs), allMyths = () => REGIONS.flatMap(R => R.myths), allAdvs = () => REGIONS.flatMap(R => R.advs);
function codexTotal() { return Object.keys(BT).length + allSubs().length + allMyths().length + allAdvs().length; }
function codexCount() {
  return Object.keys(BT).filter(m => S.modules[m]).length + allSubs().filter(s => S.codex[s]).length + allMyths().filter(m => S.myth[m]).length + allAdvs().filter(a => S.adv[a]).length;
}
let hudKey = '';
function updateHud() {
  const ms = roomMods(), k = ms.join(',');
  if (k !== hudKey) {
    hudKey = k;
    $('mods').innerHTML = ms.map((m, i) => '<button class="mod" data-mod="' + m + '" style="--c:' + BT[m].c + '" tabindex="-1"><i>' + (i + 1) + '</i>' + esc(BT[m].name) + '</button>').join('');
  }
  $('mods').querySelectorAll('.mod').forEach(b => {
    const m = b.dataset.mod; b.classList.toggle('locked', !S.modules[m]); b.classList.toggle('active', S.sel === m && !!S.modules[m]);
  });
  $('cxn').textContent = codexCount() + '/' + codexTotal();
  $('bMute').textContent = '音效 ' + (S.muted ? '關' : '開');
  updateDial();
}
function toggleMute() { S.muted = !S.muted; updateHud(); }
function pickIdx(i) { const m = roomMods()[i]; if (m) pickMod(m); }
function pickMod(m) {
  if (!roomMods().includes(m)) return;
  if (!S.modules[m]) { if (S.scene === 'play') say('這個模組還沒取得。到對應的房間找祭壇。', 3500); return; }
  S.sel = m; updateHud(); if (S.scene === 'observe') renderObs(); beep(500, .05, 'triangle', .04);
}
function cycleMod() { const have = roomMods().filter(m => S.modules[m]); if (!have.length) return; pickMod(have[(have.indexOf(S.sel) + 1) % have.length]); }

/* ============ OBSERVE ============ */
let obsList = [], obsIdx = 0;
function collectObs() {
  const out = [];
  for (const e of enemies) if (!e.dead) out.push({ k: 'enemy', ref: e, cx: e.x + e.w / 2, cy: e.y + e.h / 2, r: 30 });
  if (boss && !boss.dead) out.push({ k: 'boss', ref: boss, cx: boss.x + boss.w / 2, cy: boss.y + boss.h / 2, r: 70 });
  for (const o of objs) {
    if (o.t === 'wall' && S.flags.wall) continue;
    if (o.t === 'seal' && S.flags[o.flag]) continue;
    if (o.t === 'wall' || o.t === 'gate' || o.t === 'node' || o.t === 'seal') out.push({ k: 'obj', ref: o, cx: o.x + o.w / 2, cy: o.y + o.h / 2, r: Math.max(26, Math.min(70, o.h / 2)) });
    else if (o.t === 'anchor') out.push({ k: 'obj', ref: o, cx: o.x, cy: o.y, r: 24 });
    else if (o.t === 'hatom') out.push({ k: 'obj', ref: o, cx: o.x, cy: o.y, r: o.r });
  }
  return out.filter(i => i.cx > cam.x - 10 && i.cx < cam.x + VW + 10).sort((a, b) => a.cx - b.cx);
}
function enterObserve() {
  obsList = collectObs();
  if (!obsList.length) { say('畫面上沒有可以觀察的東西。', 2500); return; }
  const pc = p.x + p.w / 2; let best = 0, bd = 1e9;
  obsList.forEach((it, i) => { const d = Math.abs(it.cx - pc); if (d < bd) { bd = d; best = i; } });
  obsIdx = best; S.scene = 'observe'; stage.classList.add('om'); renderObs(); $('obs').hidden = false; beep(420, .08, 'triangle', .04);
}
function exitObserve() { S.scene = 'play'; stage.classList.remove('om'); $('obs').hidden = true; }
function cycleObs(d) { if (!obsList.length) return; obsIdx = (obsIdx + d + obsList.length) % obsList.length; renderObs(); beep(600, .04, 'triangle', .03); }

function describe(it) {
  if (it.k === 'obj') {
    const o = it.ref;
    if (o.t === 'hatom') return describeAtom(o);
    const info = o.info || OBJINFO[o.t];
    return { title: info.name, sub: info.f, rows: info.rows.map(r => [r[0], r[1], false]), claim: '', tag: '場景物件', key: 'o:' + o.t + (o.flag || ''), type: info.type, hints: info.h };
  }
  let sid, hide, claim, key;
  if (it.k === 'boss') { const ph = it.ref.def.phases[it.ref.phase]; sid = ph.sub; hide = ph.hide || []; claim = ph.claim; key = 'boss:' + room.id + it.ref.phase; }
  else { sid = it.ref.sub; hide = it.ref.hide; claim = it.ref.claim !== undefined ? it.ref.claim : SUBST[sid].claim; key = 's:' + sid + (hide.length ? ':' + hide.join('') : ''); }
  const s = SUBST[sid], noName = hide.includes('name');
  const rows = FIELDSETS[s.fs || 'bond'].map(([f, label]) => hide.includes(f) ? [label, '？？？（觀察失敗，請從其他資料推斷）', true] : [label, s[f], false]);
  if (it.k === 'enemy') { const a = ACTS[it.ref.act]; rows.push(['動作', a.name + '。' + a.tip, false]); }
  const hints = noName && s.hn ? s.hn : s.h;
  return { title: noName ? (s.unk || '未知物質') : s.name, sub: noName ? '?' : s.f, rows, claim,
    tag: it.k === 'boss' ? it.ref.def.name + '　第 ' + (it.ref.phase + 1) + ' 階段' : '失控的試劑瓶', key, type: s.type, hints };
}
function renderObs() {
  const it = obsList[obsIdx]; if (!it) { exitObserve(); return; }
  const d = describe(it);
  const side = it.cx - cam.x > VW * 0.5 ? 'l' : 'r';
  const el = $('obs'); el.className = side;
  el.innerHTML =
    '<div><div class="tag">' + esc(d.tag) + '　' + (obsIdx + 1) + '/' + obsList.length + '</div><h3>' + esc(d.title) + (d.sub ? '<small>' + esc(d.sub) + '</small>' : '') + '</h3></div>' +
    '<dl class="rows">' + d.rows.map(r => '<dt>' + esc(r[0]) + '</dt><dd' + (r[2] ? ' class="hid"' : '') + '>' + esc(r[1]) + '</dd>').join('') + '</dl>' +
    (d.claim ? '<div class="say">「' + esc(d.claim) + '」</div>' : '') +
    '<div class="tag">選擇模組</div><div class="pick">' + roomMods().map((m, i) =>
      '<button data-pick="' + m + '" style="--c:' + BT[m].c + '" class="' + (S.sel === m && S.modules[m] ? 'active' : '') + '"' + (S.modules[m] ? '' : ' disabled') + '><i>' + (i + 1) + '</i>' + esc(BT[m].name) + '</button>').join('') + '</div>' +
    '<div class="foot"><span><kbd>←</kbd><kbd>→</kbd> 換目標　<kbd>E</kbd> 返回</span><button class="btn ghosty" data-act="hint">向學長求助</button></div>';
}
$('obs').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.pick) pickMod(b.dataset.pick);
  else if (b.dataset.act === 'hint') giveHint(obsList[obsIdx], true);
});
cv.addEventListener('pointerdown', ev => {
  if (S.scene !== 'observe') return;
  const rc = cv.getBoundingClientRect(); const x = (ev.clientX - rc.left) / rc.width * VW + cam.x, y = (ev.clientY - rc.top) / rc.height * VH;
  let best = -1, bd = 1e9;
  obsList.forEach((it, i) => { const d = Math.hypot(it.cx - x, it.cy - y); if (d < it.r + 20 && d < bd) { bd = d; best = i; } });
  if (best >= 0) { obsIdx = best; renderObs(); }
});

/* ============ HINTS ============ */
function giveHint(it, manual) {
  if (!it) return;
  const d = describe(it);
  const lv = clamp((S.hint[d.key] || 0) + 1, 1, 3); S.hint[d.key] = lv;
  let text;
  if (lv < 3) text = d.hints[lv - 1];
  else if (d.answer) text = d.answer;
  else if (d.type) text = '答案：' + BT[d.type].name + '。' + (S.modules[d.type] ? '按 ' + (roomMods().indexOf(d.type) + 1) + ' 換成' + BT[d.type].name + '模組。' : '這個模組你還沒取得，先到這一區的祭壇收下它。');
  else text = '解開旁邊的機關，閘門就會開啟。';
  say(text, 8000, lv);
}
function askHint() {
  const list = collectObs(); const pc = p.x + p.w / 2;
  let best = null, bd = 460;
  for (const it of list) { const d = Math.abs(it.cx - pc); if (d < bd) { bd = d; best = it; } }
  if (!best) { say('附近沒有需要提示的東西。往前走走看。', 3000); return; }
  giveHint(best, true);
}
function wrongHit(it, t) {
  const tgt = it.ref;
  if (time - (tgt.lastWrong || -9) > 1.1) { tgt.lastWrong = time; giveHint(it, false); }
  sfx.bad(); sparks(it.cx, it.cy, '#9aa0b0', 8);
  floatText(it.cx, it.cy - 34, '無效', '#9aa0b0');
}

/* ============ EFFECTS ============ */
function sparks(x, y, col, n = 8, sp = 160) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = sp * (0.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.4 + Math.random() * 0.4, max: 0.8, col, sz: 2 + Math.random() * 2.5 }); }
}
function floatText(x, y, s, col) { texts.push({ x, y, s, col, life: 1.1 }); }

/* ============ GAME LOGIC ============ */
function startGame(cont) {
  initAudio();
  if (cont) applySave(readSave()); else { resetState(); }
  $('title').hidden = true; $('hud').hidden = false; $('end').hidden = true;
  loadRoom(S.room, S.entry);
  S.scene = 'play'; persist();
  if (!S.seen[S.room] && INTRO[S.room]) { S.seen[S.room] = true; setTimeout(() => say(INTRO[S.room], 9000), 500); }
  fixSel(); updateHud();
}

function changeRoom(d) {
  if (busy) return; busy = true; $('fade').style.opacity = 1;
  setTimeout(() => {
    loadRoom(d.to[0], d.to[1]);
    if (!S.seen[S.room] && INTRO[S.room]) { S.seen[S.room] = true; setTimeout(() => say(INTRO[S.room], 9000), 500); }
    else if (S.room === 'hall' && S.flags.boss && !S.seen.adv) { S.seen.adv = true; setTimeout(() => say('大廳深處的兩扇進階之門已經開啟：晶格穹頂與能階塔。', 8000), 500); }
    else if (S.room === 'hall' && S.modules.cov && !S.flags.gate && !S.seen.pit) { S.seen.pit = true; setTimeout(() => say('熔岩坑上方有原子錨點。選共價鍵模組，面向錨點按 J，共用電子對就會把你牽過去。', 9000), 500); }
    $('fade').style.opacity = 0; setTimeout(() => { busy = false; }, 200);
  }, 220);
}
function respawn(msg) {
  p.x = p.safe.x; p.y = p.safe.y; p.vx = 0; p.vy = 0; p.zip = null; p.inv = 1.1; p.stun = 0;
  sfx.hit();
  if (msg && p.hurtMsg < 2) { p.hurtMsg++; say(msg, 5000); }
}

function fire() {
  if (!S.modules[S.sel] || p.cd > 0 || p.stun > 0 || p.zip) return;
  p.cd = 0.3;
  if (S.sel === 'pho') { proj.push({ x: p.x + p.w / 2 + p.face * 10, y: p.y + 13, vx: p.face * 620, type: 'pho', energy: ENERGIES[S.ei], life: 0.9, dead: false }); sfx.fire('pho'); return; }
  if (S.sel === 'cov') {
    const near = enemies.some(e => !e.dead && Math.abs(e.x - p.x) < 300 && (e.x - p.x) * p.face > 0) || (boss && !boss.dead);
    let best = null, bd = 400;
    for (const o of objs) if (o.t === 'anchor') {
      const dx = o.x - (p.x + p.w / 2); if (dx * p.face <= 20) continue;
      const d = Math.hypot(dx, o.y - (p.y + p.h / 2)); if (d < bd) { bd = d; best = o; }
    }
    if (best && !near) { p.zip = { x: best.x, y: best.y, ax: best.x, ay: best.y, t: 1.2 }; p.vx = p.vy = 0; sfx.zip(); return; }
  }
  proj.push({ x: p.x + p.w / 2 + p.face * 10, y: p.y + 13, vx: p.face * 560, type: S.sel, life: 0.85, dead: false });
  sfx.fire(S.sel);
}

function defeatEnemy(e) {
  e.dead = true; e.die = 0.5; S.dead[S.room + ':' + e.idx] = true;
  const s = SUBST[e.sub]; sfx.kill();
  sparks(e.x + e.w / 2, e.y + e.h / 2, BT[s.type].c, 22, 240);
  const fresh = !S.codex[e.sub]; S.codex[e.sub] = true;
  let myth = false;
  if (s.mythId && !S.myth[s.mythId]) { S.myth[s.mythId] = true; myth = true; toastMyth(s.mythId); }
  floatText(e.x + e.w / 2, e.y - 6, BT[s.type].name, BT[s.type].c);
  if (fresh && !myth) say('圖鑑新增：' + s.name + '（' + BT[s.type].name + '）。' + s.ev, 7000);
  updateHud(); persist();
  if (room.clearMsg && enemies.every(x => x.dead)) setTimeout(() => say(room.clearMsg, 9000), myth ? 2500 : 1500);
}

const b0 = e => p.x < e.x ? e.x : e.x + e.w;
function hitEnemy(e, t) {
  if (e.dead) return;
  if (BT[t].noEnemy) { sparks(e.x + e.w / 2, e.y + e.h / 2, BT[t].c, 4, 80); floatText(e.x + e.w / 2, e.y - 28, BT[t].name + '無效', BT[t].c); return; }
  const s = SUBST[e.sub], it = { ref: e, cx: e.x + e.w / 2, cy: e.y + e.h / 2, k: 'enemy' };
  if (s.type === t) {
    if (e.guard) { floatText(it.cx, e.y - 28, '太硬了，等外殼張開', ACTS.hard.c); sparks(b0(e), it.cy, '#ffffff', 6, 120); beep(1200, .06, 'triangle', .04); return; }
    e.hp -= e.crack ? 2 : 1; e.hurt = 0.2; sfx.good(); sparks(it.cx, it.cy, BT[t].c, 10);
    if (e.crack) floatText(it.cx, e.y - 28, '脆裂！', ACTS.brittle.c);
    e.x += (e.x > p.x ? 1 : -1) * 6;
    if (e.hp <= 0) defeatEnemy(e);
  } else wrongHit(it, t);
}

function updateProj(dt) {
  const solids = solidObjs();
  for (const b of proj) {
    if (b.dead) continue;
    b.x += b.vx * dt; b.life -= dt; if (b.life <= 0) { b.dead = true; continue; }
    if (tile(Math.floor(b.x / T), Math.floor(b.y / T)) === 1) { b.dead = true; sparks(b.x, b.y, BT[b.type].c, 5, 80); continue; }
    for (const e of enemies) if (!e.dead && !e.ghost && b.x > e.x && b.x < e.x + e.w && b.y > e.y && b.y < e.y + e.h) { hitEnemy(e, b.type); b.dead = true; break; }
    if (b.dead) continue;
    if (boss && !boss.dead && b.x > boss.x && b.x < boss.x + boss.w && b.y > boss.y && b.y < boss.y + boss.h) { hitBoss(b.type); b.dead = true; continue; }
    for (const o of objs) {
      let hit = false, cx = 0, cy = 0;
      if (o.t === 'anchor') { hit = Math.hypot(b.x - o.x, b.y - o.y) < 22; cx = o.x; cy = o.y; }
      else if (o.t === 'hatom') { hit = Math.hypot(b.x - o.x, b.y - o.y) < o.r; }
      else if (o.t === 'wall' || o.t === 'node' || o.t === 'gate' || o.t === 'seal') { hit = b.x > o.x && b.x < o.x + o.w && b.y > o.y && b.y < o.y + o.h && !((o.t === 'gate' || o.t === 'seal') && o.amt >= 0.6); cx = o.x + o.w / 2; cy = o.y + o.h / 2; }
      if (!hit) continue;
      b.dead = true;
      if (o.t === 'hatom') { atomHit(o, b); break; }
      if (o.t === 'seal') { if (b.type === o.need) openSeal(o); else wrongHit({ ref: o, cx: b.x, cy: b.y, k: 'obj' }, b.type); break; }
      if (o.t === 'wall') {
        if (b.type === 'ion') breakWall(o); else wrongHit({ ref: o, cx: b.x, cy: b.y, k: 'obj' }, b.type);
      } else if (o.t === 'node') {
        if (b.type === 'met') powerGate(); else wrongHit({ ref: o, cx, cy, k: 'obj' }, b.type);
      } else if (o.t === 'anchor') {
        sparks(b.x, b.y, '#9aa0b0', 5); sfx.bad();
        if (b.type !== 'cov' && time - (o.lastWrong || -9) > 1.1) { o.lastWrong = time; giveHint({ k: 'obj', ref: o }, false); }
      } else if (o.t === 'gate') {
        sparks(b.x, b.y, '#9aa0b0', 5); sfx.bad();
        if (time - (o.lastWrong || -9) > 1.1) { o.lastWrong = time; giveHint({ k: 'obj', ref: o }, false); }
      }
      break;
    }
  }
  proj = proj.filter(b => !b.dead);
}
function breakWall(o) {
  S.flags.wall = true; sfx.kill(); shake = 0.35;
  for (let i = 0; i < 40; i++) parts.push({ x: o.x + Math.random() * o.w, y: o.y + Math.random() * o.h, vx: (Math.random() - .5) * 320, vy: -Math.random() * 280, life: 0.9, max: 0.9, col: i % 2 ? '#4db8ff' : '#ffb4c7', sz: 3 + Math.random() * 3 });
  objs = objs.filter(x => x !== o); persist();
  say('層與層錯位，同電荷離子互斥，整面晶體牆碎了。前面的門通往「共價鍵之間」。', 8000);
}
function openSeal(o) {
  if (S.flags[o.flag]) return;
  S.flags[o.flag] = true; sfx.get(); shake = 0.25; persist();
  for (let i = 0; i < 36; i++) parts.push({ x: o.x + Math.random() * o.w, y: o.y + Math.random() * o.h, vx: (Math.random() - .5) * 200, vy: -Math.random() * 200, life: 0.9, max: 0.9, col: i % 2 ? o.col : BT[o.need].c, sz: 3 + Math.random() * 3 });
  say(o.msg, 8000);
}
function powerGate() {
  if (S.flags.gate) { floatText(p.x, p.y - 20, '已通電', BT.met.c); return; }
  S.flags.gate = true; sfx.get(); persist();
  const n = objs.find(o => o.t === 'node'); if (n) sparks(n.x + n.w / 2, n.y + n.h / 2, BT.met.c, 24, 260);
  say('自由電子沿導線流動，電路接通了。閘門升起，最後一關是迷思巨像。', 9000);
}

/* boss */
function updateBossBar() {
  const bb = $('bossbar');
  if (!boss || boss.dead) { bb.hidden = true; return; }
  bb.hidden = false;
  const def = boss.def, ph = def.phases[boss.phase];
  $('bn').textContent = def.name + '　' + (boss.phase + 1) + ' / ' + def.phases.length;
  $('bc').textContent = boss.state === 'intro' ? '「' + def.taunt + '」' : '「' + ph.claim + '」';
  $('bpips').innerHTML = def.phases.map((_, i) => '<div class="pip' + (i === boss.phase ? ' cur' : '') + '"><i style="width:' + (i < boss.phase ? 100 : i === boss.phase ? boss.hp / 3 * 100 : 0) + '%"></i></div>').join('');
}
function hitBoss(t) {
  if (BT[t].noEnemy) return;
  if (boss.state !== 'fight' || boss.inv > 0) { sparks(boss.x + boss.w / 2, boss.y + 40, '#9aa0b0', 4); return; }
  const ph = boss.def.phases[boss.phase], s = SUBST[ph.sub], it = { k: 'boss', ref: boss, cx: boss.x + boss.w / 2, cy: boss.y + boss.h / 2 };
  if (s.type === t) {
    boss.hp--; boss.hurt = 0.25; sfx.good(); sparks(it.cx, it.cy, BT[t].c, 14, 220); shake = 0.15;
    if (boss.hp <= 0) bossPhaseDone(); else updateBossBar();
  } else {
    wrongHit(it, t);
  }
}
function bossPhaseDone() {
  const def = boss.def, ph = def.phases[boss.phase], s = SUBST[ph.sub];
  S.codex[ph.sub] = true;
  if (!S.myth[ph.mythId]) { S.myth[ph.mythId] = true; toastMyth(ph.mythId); }
  sparks(boss.x + boss.w / 2, boss.y + boss.h / 2, BT[s.type].c, 40, 320); sfx.kill(); shake = 0.4; eproj = [];
  if (boss.phase < def.phases.length - 1) { boss.phase++; boss.hp = 3; boss.inv = 1.6; boss.atk = 2.6; fixSel(); }
  else { boss.dead = true; boss.die = 2.6; S.flags[def.flag] = true; sfx.get(); }
  updateHud(); updateBossBar(); persist();
}
function updateBoss(dt) {
  if (!boss) return;
  boss.t += dt; boss.hurt = Math.max(0, boss.hurt - dt); boss.inv = Math.max(0, boss.inv - dt);
  if (boss.dead) {
    boss.die -= dt;
    if (Math.random() < 0.5) sparks(boss.x + Math.random() * boss.w, boss.y + Math.random() * boss.h, ['#ff7a3c', '#ffd23f', '#4db8ff', '#ff5d8f'][Math.floor(Math.random() * 4)], 3, 200);
    if (boss.die <= 0 && S.scene === 'play') showEnd(boss.def);
    return;
  }
  if (boss.state === 'intro') { boss.timer -= dt; if (boss.timer <= 0) { boss.state = 'fight'; updateBossBar(); } return; }
  const bc = boss.x + boss.w / 2, pc = p.x + p.w / 2, dx = pc - bc;
  if (Math.abs(dx) > 170) boss.x = clamp(boss.x + Math.sign(dx) * 52 * dt, 4 * T, 27 * T - boss.w);
  boss.atk -= dt;
  if (boss.atk <= 0) {
    boss.atk = 2.3; boss.low = !boss.low;
    const dir = dx >= 0 ? 1 : -1;
    if (boss.def.king && boss.phase % 2) { for (const d of [-1, 1]) eproj.push({ kind: 'h', x: bc + d * 56, y: FLOOR - 12, vx: d * 190, r: 9, life: 2.4 }); }
    else eproj.push({ x: bc + dir * 50, y: boss.low ? FLOOR - 14 : FLOOR - 84, vx: dir * 200, r: 12, life: 6 });
  }
  if (!p.zip && p.inv <= 0 && ov({ x: p.x + 3, y: p.y + 3, w: p.w - 6, h: p.h - 6 }, { x: boss.x + 14, y: boss.y + 10, w: boss.w - 28, h: boss.h - 10 })) knockPlayer(bc);
}
function updateEproj(dt) {
  for (const b of eproj) {
    b.x += b.vx * dt; b.life -= dt;
    if (b.life <= 0 || tile(Math.floor(b.x / T), Math.floor(b.y / T)) === 1) { b.life = 0; if (b.kind !== 'c' && b.kind !== 'w') sparks(b.x, b.y, b.kind === 'e' ? '#ffd23f' : b.kind === 'h' ? '#ff9a50' : '#c9a0ff', 6, 90); continue; }
    if (!p.zip && p.inv <= 0 && Math.hypot(b.x - (p.x + p.w / 2), b.y - (p.y + p.h / 2)) < b.r + 11) { b.life = 0; knockPlayer(b.x); if (boss && !S.seen.bossHit) { S.seen.bossHit = true; say('被「迷思彈」擊中只會被彈開，不會扣任何東西。低的彈要跳過，高的彈從下面走。', 6000); } }
  }
  eproj = eproj.filter(b => b.life > 0);
}
function knockPlayer(fromX) {
  const dir = (p.x + p.w / 2) >= fromX ? 1 : -1;
  p.vx = dir * 300; p.vy = -230; p.stun = 0.25; p.inv = 1; p.onGround = false; sfx.hit(); sparks(p.x + p.w / 2, p.y + 14, '#fff', 6, 120);
}
let endDef = null;
function showEnd(def) {
  endDef = def;
  S.scene = 'end'; $('hud').hidden = true; $('bossbar').hidden = true; $('ghost').hidden = true; $('toast').hidden = true; $('dial').hidden = true;
  const R = room.region, E = def.end;
  const subs = R ? R.subs : [], myths = R ? R.myths : [];
  const el = $('end');
  el.innerHTML = '<div class="sheet"><div class="eyebrow">' + esc(E.eyebrow) + '</div><h2>' + esc(E.title) + '</h2>' +
    '<p style="font:400 var(--f-m)/1.7 var(--hand);margin:.5em 0">' + esc(E.text) + '</p>' +
    '<div class="stats">' + (subs.length ? '<div><b>' + subs.filter(s => S.codex[s]).length + '/' + subs.length + '</b>本區物質圖鑑</div>' : '') + '<div><b>' + myths.filter(m => S.myth[m]).length + '/' + myths.length + '</b>本區迷思破解</div><div><b>' + codexCount() + '/' + codexTotal() + '</b>全部圖鑑</div></div>' +
    '<ul>' + E.bullets.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>' +
    '<div class="acts"><button class="btn ghosty" id="endCodex">翻開圖鑑</button><button class="btn" id="endNext">' + esc(E.nextLabel || '繼續探索') + '　<kbd>Enter</kbd></button></div></div>';
  el.hidden = false;
  $('endCodex').onclick = () => openCodex(true); $('endNext').onclick = endContinue;
  persist();
}
function endContinue() {
  if (S.scene !== 'end' || !endDef) return;
  const E = endDef.end;
  $('end').hidden = true; $('hud').hidden = false; S.scene = 'play';
  loadRoom(E.next[0], E.next[1]);
  if (E.seen) S.seen[E.seen] = true;
  if (E.after) say(E.after, 10000);
}

/* altar & card */
let cardMod = null;
function openCard(mod) {
  cardMod = mod; S.scene = 'card';
  const c = CONCEPT[mod];
  const el = $('card');
  el.innerHTML = '<div class="sheet" style="border-top:3px solid ' + BT[mod].c + '"><div class="eyebrow">取得模組</div><h2 style="color:' + BT[mod].c + '">' + c.title + '模組</h2>' +
    '<div class="cardrow"><div>' + FIG[mod] + '</div><ul>' + c.lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul></div>' +
    '<div class="use">' + esc(c.use) + '</div><div class="acts"><button class="btn" id="cardOk">收下力量　<kbd>Enter</kbd></button></div></div>';
  el.hidden = false; sfx.get();
  $('cardOk').onclick = closeCard;
}
function closeCard() {
  if (S.scene !== 'card') return;
  $('card').hidden = true; S.scene = 'play';
  S.modules[cardMod] = true; S.sel = cardMod; updateHud(); persist();
  floatText(p.x + p.w / 2, p.y - 20, '取得 ' + BT[cardMod].name, BT[cardMod].c);
}

/* ============ PHOTONS & ATOMS ============ */
const ENERGIES = [0.66, 0.97, 1.89, 2.55, 2.86, 3.40, 10.20, 12.09, 12.75, 13.06, 13.60];
S.ei = 6;
const dE = (a, b) => 13.6 * (1 / (a * a) - 1 / (b * b));
function photonColor(E) {
  const l = 1240 / E;
  if (l < 380) return '#d9b8ff';
  if (l > 750) return '#ff8f8f';
  return 'hsl(' + Math.round(270 * (750 - l) / 370) + ' 100% 62%)';
}
function photonRegion(E) { const l = 1240 / E; return l < 380 ? '紫外線' : l > 750 ? '紅外線' : '可見光'; }
function stepEnergy(d) {
  if (!S.modules.pho) return;
  S.ei = clamp(S.ei + d, 0, ENERGIES.length - 1); updateDial(); beep(500 + S.ei * 40, .05, 'triangle', .03);
}
function updateDial() {
  const d = $('dial');
  const show = S.modules.pho && S.sel === 'pho' && (S.scene === 'play' || S.scene === 'observe') && !boss;
  d.hidden = !show; if (!show) return;
  const E = ENERGIES[S.ei];
  d.querySelector('b').textContent = E.toFixed(2) + ' eV';
  d.querySelector('.sw').style.background = photonColor(E);
  d.querySelector('small').textContent = 'λ ≈ ' + Math.round(1240 / E) + ' nm　' + photonRegion(E);
}
function describeAtom(o) {
  const lv = n => (-13.6 / (n * n)).toFixed(2);
  const rows = [
    ['目前能階', 'n = ' + o.n + (o.done ? '（已達目標）' : o.ion > 0 ? '（電子被游離）' : '')],
    ['目標', '電子升到 n = ' + o.goal],
    ['能階公式', 'Eₙ = −13.6 / n² eV'],
    ['各能階（eV）', [1, 2, 3, 4, 5].map(n => 'n=' + n + '：' + lv(n)).join('　')],
    ['吸收規則', '光子能量須剛好等於能階差；不符則穿過；夠大則游離']
  ];
  let ans = '直接用 ' + dE(o.n0, o.goal).toFixed(2) + ' eV';
  if (o.goal - o.n0 >= 2) { const m = o.n0 + 1; ans += '；或分段：' + dE(o.n0, m).toFixed(2) + ' eV → ' + dE(m, o.goal).toFixed(2) + ' eV（要在電子回落前完成）'; }
  return { title: '氫原子', sub: 'H', rows: rows.map(r => [r[0], r[1], false]), claim: '', tag: '進階・原子能階', key: 'o:hatom' + o.flag, type: null,
    hints: ['光子能量要剛好等於兩個能階的能量差：ΔE = 13.6 × (1/nᵢ² − 1/n_f²)。', '電子要從 n = ' + o.n0 + ' 升到 n = ' + o.goal + '。先算出能量差，再用 [ ] 調整光子能量。'],
    answer: '答案：' + ans + '。' };
}
function atomHint(o) { if (time - (o.lastWrong || -9) > 1.1) { o.lastWrong = time; giveHint({ k: 'obj', ref: o }, false); } }
function atomHit(o, b) {
  if (b.type !== 'pho') { sparks(b.x, b.y, '#9aa0b0', 5); sfx.bad(); atomHint(o); return; }
  if (o.done) { floatText(o.x, o.y - 66, '已達目標能階', '#c58bff'); return; }
  if (o.ion > 0) { floatText(o.x, o.y - 66, '電子已脫離，稍等它回來', '#9aa0b0'); return; }
  const E = b.energy;
  if (E >= 13.6 / (o.n * o.n) - 0.02) {
    o.ion = 2.6; sparks(o.x, o.y, '#ffffff', 24, 260); floatText(o.x, o.y - 66, '游離！電子脫離了原子', '#ff9a9a'); sfx.bad(); atomHint(o); return;
  }
  let m = 0;
  for (let k = o.n + 1; k <= 6; k++) if (Math.abs(dE(o.n, k) - E) < 0.03) { m = k; break; }
  if (!m) { floatText(o.x, o.y - 66, '穿過（能量不符）', '#9aa0b0'); sfx.bad(); atomHint(o); return; }
  o.n = m; o.timer = 9; sfx.good(); sparks(o.x, o.y, photonColor(E), 16, 200); floatText(o.x, o.y - 66, 'n = ' + m, '#c58bff');
  if (m === o.goal) {
    S.flags[o.flag] = true; o.done = true; persist(); sfx.get(); sparks(o.x, o.y, '#c58bff', 36, 300);
    unlockAdv('a_bohr');
    say('電子躍遷到 n = ' + o.goal + '，閘門打開了。能量剛好等於能階差，光子才會被吸收。', 8000);
  } else if (o.goal - m >= 1) {
    floatText(o.x, o.y + 70, '趕在電子回落前，再送一個光子', '#c58bff');
  }
}
function updateAtoms(dt) {
  for (const o of objs) if (o.t === 'hatom' && !o.done) {
    if (o.ion > 0) { o.ion -= dt; if (o.ion <= 0) o.n = o.n0; }
    else if (o.n !== o.n0) {
      o.timer -= dt;
      if (o.timer <= 0) { const E = dE(o.n0, o.n); sparks(o.x, o.y, photonColor(E), 20, 220); floatText(o.x, o.y - 66, '放出 ' + E.toFixed(2) + ' eV', '#c58bff'); o.n = o.n0; }
    }
  }
}
function unlockAdv(id) {
  if (S.adv[id]) return;
  S.adv[id] = true; updateHud(); persist();
  const a = ADV[id], t = $('toast');
  t.innerHTML = '<h4>新筆記</h4><div class="r"><b>' + esc(a.title) + '</b>　' + esc(a.text) + '</div>';
  t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 11000);
}
function collectCrest(o) {
  S.flags[o.flag] = true; sfx.get(); sparks(o.x + o.w / 2, o.y + 20, '#ffffff', 30, 260);
  floatText(o.x + o.w / 2, o.y - 10, '取得 ' + o.label, '#ffd23f');
  say(o.msg + (S.flags.latDone && S.flags.eneDone ? ' 兩個進階關卡都完成了！' : ''), 10000); persist();
}

/* ============ PUZZLES ============ */
const CAP = [2, 8, 18, 32];
let pz = null;
function cellFig(mode) {
  const s = 84, ox = 30, oy = 140, dx = 44, dy = -34;
  const P = (x, y, z) => [ox + x * s + z * dx, oy - y * s + z * dy];
  const cl = [], na = [];
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) cl.push([x, y, z]);
  [[.5, .5, 0], [.5, .5, 1], [.5, 0, .5], [.5, 1, .5], [0, .5, .5], [1, .5, .5]].forEach(a => cl.push(a));
  [[.5, 0, 0], [.5, 1, 0], [.5, 0, 1], [.5, 1, 1], [0, .5, 0], [1, .5, 0], [0, .5, 1], [1, .5, 1], [0, 0, .5], [1, 0, .5], [0, 1, .5], [1, 1, .5], [.5, .5, .5]].forEach(a => na.push(a));
  let svg = '<svg class="fig" viewBox="0 0 190 170" role="img" aria-label="NaCl 單位晶胞">';
  const cs = [];
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) cs.push([x, y, z]);
  for (const a of cs) for (const b of cs) {
    const diff = (a[0] !== b[0]) + (a[1] !== b[1]) + (a[2] !== b[2]);
    if (diff === 1 && (a[0] + a[1] * 2 + a[2] * 4) < (b[0] + b[1] * 2 + b[2] * 4)) { const [x1, y1] = P(...a), [x2, y2] = P(...b); svg += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#6b6290" stroke-width="1.5"/>'; }
  }
  if (mode === 'nb') { const [bx, by] = P(.5, .5, .5); [[.5, .5, 0], [.5, .5, 1], [.5, 0, .5], [.5, 1, .5], [0, .5, .5], [1, .5, .5]].forEach(f => { const [x, y] = P(...f); svg += '<line x1="' + bx + '" y1="' + by + '" x2="' + x + '" y2="' + y + '" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 3"/>'; }); }
  const items = cl.map(p => ({ p, t: 'cl' })).concat(na.map(p => ({ p, t: 'na' }))).sort((a, b) => b.p[2] - a.p[2]);
  for (const it of items) {
    const [x, y] = P(...it.p);
    let hi = mode === 'all' || (mode === 'cl' && it.t === 'cl') || (mode === 'na' && it.t === 'na');
    if (mode === 'nb') hi = (it.t === 'na' && it.p[0] === .5 && it.p[1] === .5 && it.p[2] === .5) || (it.t === 'cl' && it.p.filter(v => v === .5).length === 2);
    svg += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (it.t === 'cl' ? 9 : 6) + '" fill="' + (it.t === 'cl' ? '#ff8aa8' : '#4db8ff') + '" opacity="' + (hi ? 1 : 0.16) + '"/>';
  }
  return svg + '</svg>';
}
function shellSvg(el, cnt) {
  const R = [30, 52, 74, 94];
  let s = '<svg class="fig" viewBox="0 0 200 200" role="img" aria-label="電子層示意圖"><circle cx="100" cy="100" r="16" fill="#ff7a3c"/><text x="100" y="105" text-anchor="middle" font-size="12" font-weight="700" fill="#10101a" font-family="IBM Plex Mono">+' + el.z + '</text>';
  R.forEach((r, i) => {
    s += '<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="#5a4f80" stroke-width="1.5"/>';
    for (let k = 0; k < cnt[i]; k++) { const a = (k / Math.max(cnt[i], 1)) * 6.2832 - 1.5708; s += '<circle cx="' + (100 + r * Math.cos(a)).toFixed(1) + '" cy="' + (100 + r * Math.sin(a)).toFixed(1) + '" r="5" fill="#4db8ff"/>'; }
  });
  return s + '</svg>';
}
/* 選項每次隨機排列；data-o 仍是原本的編號 */
function shuffled(n) { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function openPuzzle(b) {
  const def = PUZ[b.puz]; if (!def) return;
  if (S.puz[b.puz]) { say('這座工作台已經完成了。', 2500); return; }
  pz = { id: b.puz, def, hint: '', wr: 0 };
  if (def.kind === 'classify') pz.items = def.items.map(() => ({ ok: false, bad: [], n: 0 }));
  if (def.kind === 'choice') { pz.qi = 0; pz.bad = []; pz.solved = false; pz.ord = shuffled(def.qs[0].opts.length); }
  if (def.kind === 'balance') { pz.ei = 0; pz.co = null; pz.solved = false; }
  if (def.kind === 'neut') { pz.ei = 0; pz.v = 0; pz.solved = false; }
  if (def.kind === 'order') pz.picked = [];
  if (def.kind === 'shells') { pz.ei = 0; pz.counts = [0, 0, 0, 0]; pz.solved = false; }
  S.scene = 'puzzle'; $('puz').hidden = false; renderPz();
}
function closePuzzle() { if (S.scene !== 'puzzle') return; $('puz').hidden = true; S.scene = 'play'; pz = null; }
function finishPuzzle() {
  const def = pz.def, id = pz.id;
  S.puz[id] = true; if (def.gate) S.flags[def.gate] = true;
  closePuzzle(); if (def.adv) unlockAdv(def.adv); persist(); updateHud(); sfx.get(); shake = 0.25; say(def.done, 9000);
}
function atomCount(q, co) {
  const L = {}, R = {}, els = [];
  const add = (side, ts, off) => ts.forEach((t, i) => { for (const k in t[1]) { if (!els.includes(k)) els.push(k); side[k] = (side[k] || 0) + t[1][k] * co[i + off]; } });
  add(L, q.l, 0); add(R, q.r, q.l.length);
  return { els, L, R };
}
/* 中和台：都當成完全解離計算 */
function neutState(q, v) {
  const h = q.ca * q.va * q.na, o = q.cb * v, d = Math.round((h - o) * 1e6) / 1e6, vol = q.va + v;
  const ph = d === 0 ? 7 : d > 0 ? -Math.log10(d / vol) : 14 + Math.log10(-d / vol);
  return { h, o, d, ph };
}
function neutSvg(q, v, st) {
  const lv = 96 - (q.va + v) * 0.9, c = st.d > 0 ? '#ff6b6b' : st.d < 0 ? '#5b9dff' : '#8fdc9a';
  return '<svg class="fig" viewBox="0 0 120 120" role="img" aria-label="燒杯"><path d="M22 14 V108 H98 V14" fill="none" stroke="#cfd8f0" stroke-width="3"/><rect x="24" y="' + lv + '" width="72" height="' + (106.5 - lv) + '" fill="' + c + '" opacity=".55"/><text x="60" y="' + (lv + (106 - lv) / 2 + 5) + '" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">' + (st.d > 0 ? '酸性' : st.d < 0 ? '鹼性' : '中性') + '</text></svg>';
}
function renderPz() {
  const def = pz.def; let body = '', extra = '';
  if (def.kind === 'classify') {
    body = '<details class="ref" open><summary>' + esc(def.refTitle || '晶體類型對照表') + '</summary><div class="tw"><table class="tbl"><tr>' + (def.refHead || ['類型', '構成微粒', '作用力', '特徵', '例']).map(h => '<th>' + esc(h) + '</th>').join('') + '</tr>' +
      def.ref.map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</table></div></details>' +
      def.items.map((it, i) => {
        const st = pz.items[i];
        return '<div class="crow' + (st.ok ? ' ok' : '') + '"><div class="cn"><b>' + esc(it.f) + '</b> ' + esc(it.n) + '<small>' + esc(it.clue) + '</small></div><div class="cbs" style="grid-template-columns:repeat(' + def.cats.length + ',1fr)">' +
          def.cats.map(([k, l]) => '<button data-i="' + i + '" data-c="' + k + '" class="cb' + (st.ok && k === it.a ? ' good' : '') + (st.bad.includes(k) ? ' bad' : '') + '"' + ((st.ok || st.bad.includes(k)) ? ' disabled' : '') + '>' + esc(l) + '</button>').join('') + '</div></div>';
      }).join('');
    if (pz.items.every(x => x.ok)) extra = '<button class="btn" data-act="finish">完成</button>';
  } else if (def.kind === 'choice') {
    const q = def.qs[pz.qi], last = pz.qi === def.qs.length - 1;
    body = '<div class="pp">第 ' + (pz.qi + 1) + ' / ' + def.qs.length + ' 題</div>' + (q.fig ? cellFig(q.fig) : q.svg ? '<div class="qsvg">' + FIG[q.svg] + '</div>' : '') + '<p class="qq">' + esc(q.q) + '</p><div class="opts">' +
      pz.ord.map(i => [q.opts[i], i]).map(([o, i]) => '<button class="opt' + (pz.solved && i === q.a ? ' good' : '') + (pz.bad.includes(i) ? ' bad' : '') + '" data-o="' + i + '"' + ((pz.solved || pz.bad.includes(i)) ? ' disabled' : '') + '>' + esc(o) + '</button>').join('') + '</div>' +
      (pz.solved ? '<div class="ex">' + esc(q.ex) + '</div>' : '');
    if (pz.solved) extra = '<button class="btn" data-act="' + (last ? 'finish' : 'next') + '">' + (last ? '完成' : '下一題') + '</button>';
  } else if (def.kind === 'order') {
    const done = pz.picked.length === def.items.length;
    body = '<div class="chips">' + def.items.map((it, i) => {
      const pos = pz.picked.indexOf(i);
      return '<button class="chip2' + (pos >= 0 ? ' picked' : '') + '" data-p="' + i + '"' + (pos >= 0 ? ' disabled' : '') + '><span class="no">' + (pos >= 0 ? pos + 1 : '') + '</span><b>' + esc(it.f) + '</b><small>' + esc(it.note) + '</small>' + (done ? '<em>' + esc(it.disp || it.val + ' °C') + '</em>' : '') + '</button>';
    }).join('') + '</div><p class="pp">' + esc(def.seqLabel || '由低到高') + '：' + (pz.picked.map(i => def.items[i].f).join(' < ') || '（尚未選擇）') + '</p>';
    if (done) extra = '<button class="btn" data-act="finish">完成</button>';
  } else if (def.kind === 'balance') {
    const q = def.eqs[pz.ei], all = q.l.concat(q.r), last = pz.ei === def.eqs.length - 1;
    if (!pz.co) pz.co = all.map(() => 1);
    const { els, L, R } = atomCount(q, pz.co);
    const term = (t, i) => '<span class="bt"><button data-b="' + i + '" data-d="1" aria-label="' + t[0] + ' 係數加 1"' + (pz.solved ? ' disabled' : '') + '>＋</button><b>' + pz.co[i] + '</b><button data-b="' + i + '" data-d="-1" aria-label="' + t[0] + ' 係數減 1"' + (pz.solved ? ' disabled' : '') + '>−</button></span><span class="bf">' + t[0] + '</span>';
    body = '<div class="pp">第 ' + (pz.ei + 1) + ' / ' + def.eqs.length + ' 個反應：' + esc(q.name) + '</div><div class="beq">' + q.l.map((t, i) => term(t, i)).join('<i>＋</i>') + '<i>→</i>' + q.r.map((t, i) => term(t, i + q.l.length)).join('<i>＋</i>') + '</div>' +
      '<table class="tbl bal"><tr><th>原子</th><th>左邊</th><th>右邊</th><th></th></tr>' + els.map(k => '<tr><td>' + k + '</td><td>' + L[k] + '</td><td>' + R[k] + '</td><td class="' + (L[k] === R[k] ? 'y' : 'n') + '">' + (L[k] === R[k] ? '相等' : '不相等') + '</td></tr>').join('') + '</table>' +
      (pz.solved ? '<div class="ex">' + esc(q.ex) + '</div>' : '');
    extra = pz.solved ? '<button class="btn" data-act="' + (last ? 'finish' : 'next') + '">' + (last ? '完成' : '下一個反應') + '</button>' : '<button class="btn" data-act="check">確認</button>';
  } else if (def.kind === 'neut') {
    const q = def.tasks[pz.ei], st = neutState(q, pz.v), last = pz.ei === def.tasks.length - 1;
    const b = d => '<button data-v="' + d + '"' + (pz.solved ? ' disabled' : '') + ' aria-label="' + (d > 0 ? '加入 ' : '減少 ') + Math.abs(d) + ' 毫升">' + (d > 0 ? '＋' : '−') + Math.abs(d) + '</button>';
    body = '<div class="pp">第 ' + (pz.ei + 1) + ' / ' + def.tasks.length + ' 杯</div><p class="qq">燒杯中有 ' + q.ca.toFixed(2) + ' M 的 ' + q.acid + ' ' + q.va + ' mL。要加入幾 mL 的 ' + q.cb.toFixed(2) + ' M ' + q.base + ' 才會剛好中和？</p><div class="neu">' + neutSvg(q, pz.v, st) +
      '<div><table class="tbl"><tr><th>酸提供的 H⁺</th><th>鹼提供的 OH⁻</th><th>pH</th></tr><tr><td>' + (pz.solved ? st.h.toFixed(1) + ' 毫莫耳' : '？') + '</td><td>' + st.o.toFixed(1) + ' 毫莫耳</td><td>約 ' + st.ph.toFixed(1) + '</td></tr></table>' +
      '<div class="nb">' + b(-5) + b(-1) + '<b>' + pz.v + ' mL</b>' + b(1) + b(5) + '</div></div></div>' + (pz.solved ? '<div class="ex">' + esc(q.ex) + '</div>' : '');
    extra = pz.solved ? '<button class="btn" data-act="' + (last ? 'finish' : 'next') + '">' + (last ? '完成' : '下一杯') + '</button>' : '<button class="btn" data-act="check">確認</button>';
  } else if (def.kind === 'shells') {
    const el = def.els[pz.ei], cnt = pz.counts, tot = cnt.reduce((a, b) => a + b, 0), last = pz.ei === def.els.length - 1;
    body = '<div class="pp">第 ' + (pz.ei + 1) + ' / ' + def.els.length + ' 個元素</div><div class="shw">' + shellSvg(el, cnt) + '<div class="shc"><p class="qq"><b>' + esc(el.name) + ' ' + el.sym + '</b>　原子序 ' + el.z + '，請排入 ' + el.z + ' 個電子（已排 ' + tot + '）</p>' +
      ['K', 'L', 'M', 'N'].map((k, i) => '<div class="sr"><span>' + k + ' 層（最多 ' + CAP[i] + '）</span><button data-s="' + i + '" data-d="-1" aria-label="減少"' + (pz.solved ? ' disabled' : '') + '>−</button><b>' + cnt[i] + '</b><button data-s="' + i + '" data-d="1" aria-label="增加"' + (pz.solved ? ' disabled' : '') + '>＋</button></div>').join('') + '</div></div>' +
      (pz.solved ? '<div class="ex">' + esc(el.ex) + '</div>' : '');
    extra = pz.solved ? '<button class="btn" data-act="' + (last ? 'finish' : 'next') + '">' + (last ? '完成' : '下一個元素') + '</button>' : '<button class="btn" data-act="check">確認</button>';
  }
  const old = $('puz').querySelector('.sheet'), keep = old && old.dataset.k === pz.id + (pz.qi || pz.ei || 0) ? old.scrollTop : 0;
  $('puz').innerHTML = '<div class="sheet pz" data-k="' + pz.id + (pz.qi || pz.ei || 0) + '"><div class="eyebrow">' + esc(def.eyebrow) + '</div><h2>' + esc(def.title) + '</h2><p class="pi">' + esc(def.intro) + '</p>' + body +
    '<div class="pzf' + (pz.solved && !pz.hint ? ' ok' : '') + '"><div class="hl' + (pz.hint ? '' : ' empty') + '" id="pzh">' + (pz.hint ? '<b>學長</b>' + esc(pz.hint) : '') + '</div>' +
    '<div class="acts"><button class="btn ghosty" data-act="close">先離開</button>' + extra + '</div></div></div>';
  $('puz').firstChild.scrollTop = pz.solved ? 9999 : keep;
}
function onPzClick(ev) {
  const b = ev.target.closest('button'); if (!b || !pz || b.disabled) return;
  const def = pz.def, d = b.dataset;
  if (d.act === 'close') { closePuzzle(); return; }
  if (d.act === 'finish') { finishPuzzle(); return; }
  if (d.act === 'next') {
    if (def.kind === 'choice') { pz.qi++; pz.bad = []; pz.solved = false; pz.ord = shuffled(def.qs[pz.qi].opts.length); }
    else if (def.kind === 'neut') { pz.ei++; pz.v = 0; pz.solved = false; pz.wr = 0; }
    else if (def.kind === 'balance') { pz.ei++; pz.co = null; pz.solved = false; pz.wr = 0; }
    else if (def.kind === 'shells') { pz.ei++; pz.counts = [0, 0, 0, 0]; pz.solved = false; pz.wr = 0; }
    pz.hint = ''; renderPz(); return;
  }
  if (d.act === 'check' && def.kind === 'neut') {
    const q = def.tasks[pz.ei];
    if (pz.v === q.ans) { pz.solved = true; pz.hint = ''; sfx.good(); }
    else { pz.wr++; pz.hint = (pz.v > q.ans ? 'OH⁻ 太多，溶液變成鹼性了。' : '還有 H⁺ 剩下，溶液仍是酸性。') + q.h[Math.min(pz.wr - 1, 1)]; sfx.bad(); }
    renderPz(); return;
  }
  if (d.v !== undefined) { pz.v = clamp(pz.v + +d.v, 0, 60); pz.hint = ''; beep(400 + pz.v * 6, .04, 'triangle', .03); renderPz(); return; }
  if (d.act === 'check' && def.kind === 'balance') {
    const q = def.eqs[pz.ei], { els, L, R } = atomCount(q, pz.co);
    if (pz.co.every((c, i) => c === q.ans[i])) { pz.solved = true; pz.hint = ''; sfx.good(); }
    else if (els.every(k => L[k] === R[k])) { pz.hint = '原子數都相等了，但係數還能一起約分，化成最簡整數比。'; sfx.bad(); }
    else { pz.wr++; pz.hint = q.h[Math.min(pz.wr - 1, 1)]; sfx.bad(); }
    renderPz(); return;
  }
  if (d.b !== undefined) { const i = +d.b; pz.co[i] = clamp(pz.co[i] + +d.d, 1, 9); pz.hint = ''; beep(400 + pz.co[i] * 30, .04, 'triangle', .03); renderPz(); return; }
  if (d.act === 'check') {
    const el = def.els[pz.ei], tot = pz.counts.reduce((a, c) => a + c, 0);
    if (tot !== el.z) { pz.hint = '電子總數要等於原子序 ' + el.z + '，目前排了 ' + tot + ' 個。'; sfx.bad(); }
    else if (pz.counts.every((c, i) => c === el.ans[i])) { pz.solved = true; pz.hint = ''; sfx.good(); }
    else { pz.wr++; pz.hint = el.h[Math.min(pz.wr - 1, 1)]; sfx.bad(); }
    renderPz(); return;
  }
  if (d.c !== undefined) {
    const i = +d.i, it = pz.items[i], item = def.items[i];
    if (d.c === item.a) { it.ok = true; pz.hint = ''; sfx.good(); }
    else { it.bad.push(d.c); it.n++; pz.hint = item.f + '：' + item.h[Math.min(it.n - 1, 1)]; sfx.bad(); }
    renderPz(); return;
  }
  if (d.o !== undefined) {
    const q = def.qs[pz.qi], o = +d.o;
    if (o === q.a) { pz.solved = true; pz.hint = ''; sfx.good(); }
    else { pz.bad.push(o); pz.hint = q.h[Math.min(pz.bad.length - 1, q.h.length - 1)]; sfx.bad(); }
    renderPz(); return;
  }
  if (d.p !== undefined) {
    const sorted = [...def.items.keys()].sort((a, c) => def.items[a].val - def.items[c].val), exp = sorted[pz.picked.length];
    if (+d.p === exp) { pz.picked.push(+d.p); pz.hint = ''; sfx.good(); }
    else { pz.wr++; pz.hint = def.h[Math.min(pz.wr - 1, def.h.length - 1)]; sfx.bad(); }
    renderPz(); return;
  }
  if (d.s !== undefined) {
    const el = def.els[pz.ei], i = +d.s, dl = +d.d, tot = pz.counts.reduce((a, c) => a + c, 0), nv = pz.counts[i] + dl;
    if (nv < 0 || nv > CAP[i] || tot + dl > el.z) return;
    pz.counts[i] = nv; pz.hint = ''; beep(400 + nv * 30, .04, 'triangle', .03); renderPz();
  }
}

/* ============ CODEX ============ */
function openCodex() {
  S.scene = 'codex';
  const el = $('codex');
  const lock = (t, p) => '<div class="cc lock"><div class="t">' + t + '</div><p>' + p + '</p></div>';
  const cardMod = m => S.modules[m] ?
    '<div class="cc"><div class="t">' + esc(BT[m].name) + ' <span class="chip" style="--c:' + BT[m].c + '">模組</span></div><p>' + esc(CONCEPT[m].lines.join('')) + '</p></div>' :
    lock('？？？', '到祭壇取得模組後解鎖。');
  const cardSub = id => {
    const s = SUBST[id];
    return S.codex[id] ? '<div class="cc"><div class="t">' + esc(s.name) + ' <code>' + esc(s.f) + '</code></div><p>' + esc(s.ev) + '</p>' + (s.act ? '<p><span class="chip" style="--c:' + ACTS[s.act].c + '">' + esc(ACTS[s.act].name) + '</span></p>' : '') + '</div>' : lock('？？？', '擊破這種試劑瓶後解鎖。');
  };
  const cardMyth = id => { const m = MYTHS[id]; return S.myth[id] ?
    '<div class="cc"><div class="w">' + esc(m.wrong) + '</div><p>' + esc(m.right) + '</p></div>' : lock('未破解的迷思', '擊破說出這句話的瓶子後解鎖。'); };
  const cardAdv = id => S.adv[id] ? '<div class="cc"><div class="t">' + esc(ADV[id].title) + '</div><p>' + esc(ADV[id].text) + '</p></div>' : lock('？？？', '解開工作台的謎題後解鎖。');
  const seenAct = id => ACTS[id].subs.some(k => S.codex[k]), ids = Object.keys(ACTS);
  const actSec = '<details class="rg"><summary style="--c:#f0eadc"><b>動作圖鑑</b><span>瓶子為什麼這樣動</span><em>' + ids.filter(seenAct).length + ' / ' + ids.length + '</em></summary><div class="grid">' +
    ids.map(id => { const a = ACTS[id]; return seenAct(id) ? '<div class="cc"><div class="t"><span class="chip" style="--c:' + a.c + '">' + esc(a.name) + '</span></div><p>' + esc(a.why) + '</p><p>' + esc(a.tip) + '</p><p style="color:var(--dim)">' + a.subs.filter(k => S.codex[k]).map(k => esc(SUBST[k].name)).filter((f, i, l) => l.indexOf(f) === i).join('、') + '</p></div>' : lock('？？？', '擊破會做這種動作的試劑瓶後解鎖。'); }).join('') + '</div></details>';
  const secs = REGIONS.slice().sort((a, b) => (a.last ? 1 : 0) - (b.last ? 1 : 0) || a.no.localeCompare(b.no)).map(R => {
    const got = R.subs.filter(id => S.codex[id]).length + R.myths.filter(id => S.myth[id]).length + R.advs.filter(id => S.adv[id]).length + R.mods.filter(m => S.modules[m]).length;
    const tot = R.subs.length + R.myths.length + R.advs.length + R.mods.length;
    return '<details class="rg"' + (room && room.region === R ? ' open' : '') + '><summary style="--c:' + R.color + '"><b>' + R.no + ' ' + esc(R.name) + '</b><span>' + esc(R.sub) + '</span><em>' + got + ' / ' + tot + '</em></summary>' +
      (R.mods.length ? '<h3>模組</h3><div class="grid">' + R.mods.map(cardMod).join('') + '</div>' : '') +
      R.groups.map(([t, l]) => { const ids = R.subs.filter(id => SUBST[id].type === t); return '<h3 style="color:' + BT[t].c + '">' + esc(l) + '　' + ids.filter(id => S.codex[id]).length + ' / ' + ids.length + '</h3><div class="grid">' + ids.map(cardSub).join('') + '</div>'; }).join('') +
      '<h3>迷思卡　' + R.myths.filter(m => S.myth[m]).length + ' / ' + R.myths.length + '</h3><div class="grid">' + R.myths.map(cardMyth).join('') + '</div>' +
      (R.advs.length ? '<h3>筆記　' + R.advs.filter(a => S.adv[a]).length + ' / ' + R.advs.length + '</h3><div class="grid">' + R.advs.map(cardAdv).join('') + '</div>' : '') +
      '</details>';
  }).join('');
  el.innerHTML = '<div class="sheet cx"><div class="eyebrow">圖鑑　' + codexCount() + ' / ' + codexTotal() + '</div><h2>化學筆記</h2>' + actSec + secs +
    '<div class="acts"><button class="btn" id="cxClose">關閉　<kbd>C</kbd></button></div></div>';
  el.hidden = false; $('cxClose').onclick = closeCodex;
}
function closeCodex() {
  if (S.scene !== 'codex') return;
  $('codex').hidden = true; S.scene = $('end').hidden ? 'play' : 'end';
}

/* ============ UPDATE ============ */
function updatePlayer(dt) {
  p.cd = Math.max(0, p.cd - dt); p.inv = Math.max(0, p.inv - dt); p.stun = Math.max(0, p.stun - dt); p.slow = Math.max(0, (p.slow || 0) - dt);
  p.jumpBuf = Math.max(0, p.jumpBuf - dt); p.intBuf = Math.max(0, p.intBuf - dt);
  if (p.zip) {
    const z = p.zip, cx = p.x + p.w / 2, cy = p.y + p.h / 2, dx = z.x - cx, dy = z.y - cy, d = Math.hypot(dx, dy), st = 780 * dt;
    z.t -= dt;
    if (d <= st + 4 || z.t <= 0) { p.x = z.x - p.w / 2; p.y = z.y - p.h / 2; p.zip = null; p.vx = p.face * 90; p.vy = -340; p.inv = 0.2; }
    else { p.x += dx / d * st; p.y += dy / d * st; }
    return;
  }
  const dir = (isR() ? 1 : 0) - (isL() ? 1 : 0);
  if (p.stun <= 0) { p.vx = approach(p.vx, dir * (p.slow > 0 ? 125 : 220), (p.onGround ? 2600 : 1600) * dt); if (dir) p.face = dir; }
  else p.vx = approach(p.vx, 0, 200 * dt);
  p.vy = Math.min(900, p.vy + 1800 * dt);
  p.coyote = p.onGround ? 0.1 : p.coyote - dt;
  if (p.jumpBuf > 0 && p.coyote > 0 && p.stun <= 0) { p.vy = -640; p.jumpBuf = 0; p.coyote = 0; p.onGround = false; sfx.jump(); }
  if (!isJump() && p.vy < -260) p.vy = -260;
  const solids = solidObjs();
  moveX(p, p.vx * dt, solids);
  p.onGround = false;
  if (moveY(p, p.vy * dt, solids)) { if (p.vy > 0) p.onGround = true; p.vy = 0; }
  if (p.x < 0) p.x = 0;
  if (p.onGround) {
    p.safeT -= dt;
    if (p.safeT <= 0) {
      const c1 = Math.floor((p.x + 2) / T), c2 = Math.floor((p.x + p.w - 2) / T), r = Math.floor((p.y + p.h + 1) / T);
      if (tile(c1, r) === 1 && tile(c2, r) === 1 && tile(c1 - 2, r) !== 2 && tile(c2 + 2, r) !== 2) { p.safe = { x: p.x, y: p.y }; p.safeT = 0.3; }
    }
  }
  if (isFire()) fire();
  if (p.intBuf > 0) {
    for (const d of doors) if (!d.hidden && ov(p, d)) { p.intBuf = 0; if (d.locked) say(d.locked, 3500); else changeRoom(d); return; }
    for (const o of objs) if (o.t === 'bench' && ov(p, o)) { p.intBuf = 0; openPuzzle(o); return; }
  }
  if (inLava(p) || p.y > room.h * T + 60) respawn('熔岩會把你送回上一個站穩的地方，不扣任何東西。');
  for (const o of objs) if (o.t === 'altar' && !S.modules[o.mod] && S.scene === 'play' && ov(p, o)) { openCard(o.mod); return; }
  for (const o of objs) if (o.t === 'crest' && !S.flags[o.flag] && ov(p, o)) collectCrest(o);
}
/* 動作模組：每個函式只負責移動，邊界與碰撞由 updateEnemy 處理。資料在 data/behave.js */
function walk(e, v, dt) { e.x += e.dir * v * dt; }
function hop(e, v, dt) { e.vy += 1500 * dt; e.y += e.vy * dt; walk(e, v, dt); if (e.y >= e.y0) { e.y = e.y0; e.vy = 0; return true; } return false; }
const ACT = {
  brittle(e, dt, dx, near) {
    if (e.st === 'move') { walk(e, 34, dt); if (e.tm <= 0 && near && Math.abs(dx) < 230) { e.st = 'wind'; e.tm = 0.55; e.dir = Math.sign(dx) || 1; } }
    else if (e.st === 'wind') { if (e.tm <= 0) { e.st = 'dash'; e.tm = 0.7; } }
    else if (e.st === 'dash') { walk(e, 270, dt); if (e.tm <= 0 || e.edge) { e.st = 'crack'; e.tm = 1.5; sparks(e.x + e.w / 2, e.y + e.h - 6, '#dfeeff', 8, 120); } }
    else if (e.tm <= 0) { e.st = 'move'; e.tm = 1.2; }
    e.crack = e.st === 'crack' ? 1 : 0;
  },
  hard(e, dt) {
    if (e.tm <= 0) { e.guard = !e.guard; e.tm = e.guard ? 1.3 : 2; }
    if (!e.guard) walk(e, 26, dt);
  },
  slide(e, dt) {
    if (e.tm <= 0) { if (e.st === 'slide') { e.st = 'move'; e.tm = 0.8; } else { e.st = 'slide'; e.tm = 0.6; if (Math.random() < .5) e.dir *= -1; } }
    if (e.st === 'slide') walk(e, 190, dt);
  },
  soft(e, dt) { walk(e, 14 + 28 * e.hp / e.maxhp, dt); e.sq = (1 - e.hp / e.maxhp) * 0.35 + Math.sin(e.t * 4) * 0.04; },
  sublime(e, dt) {
    if (e.tm <= 0) { e.ghost = !e.ghost; e.tm = e.ghost ? 1.3 : 2.4; sparks(e.x + e.w / 2, e.y + 20, SUBST[e.sub].color, 10, 90); }
    walk(e, e.ghost ? 95 : 30, dt);
    e.y = approach(e.y, e.ghost ? e.y0 - 26 : e.y0, 90 * dt);
  },
  drift(e, dt) { walk(e, 40 + 18 * Math.sin(e.t * 1.3), dt); e.y = e.y0 - 22 + Math.sin(e.t * 1.7) * 24; },
  flow(e, dt) {
    if (e.st === 'hop') { e.sq = -0.15; if (hop(e, 115, dt)) { e.st = 'move'; e.tm = 0.9; } }
    else { e.sq = 0.28 * clamp(1 - e.tm / 0.9, 0, 1); if (e.tm <= 0) { e.st = 'hop'; e.vy = -330; } }
  },
  conduct(e, dt, dx, near) {
    if (e.st === 'wind') { if (e.tm <= 0) { e.st = 'move'; e.tm = 2.6; const d = Math.sign(dx) || 1; eproj.push({ kind: 'e', x: e.x + e.w / 2 + d * 22, y: FLOOR - 9, vx: d * 170, r: 6, life: 1.5 }); } }
    else { walk(e, 46, dt); if (e.tm <= 0 && near && Math.abs(dx) < 300) { e.st = 'wind'; e.tm = 0.6; } }
  },
  react(e, dt, dx, near) {
    if (e.st === 'hop') { if (Math.random() < .3 * e.lv) sparks(e.x + e.w / 2, e.y + e.h, '#ffb070', 1, 70); if (hop(e, 70 + 45 * e.lv, dt)) { e.st = 'move'; e.tm = 1.9 - 0.45 * e.lv; } }
    else if (e.tm <= 0) { e.st = 'hop'; e.vy = -(210 + 55 * e.lv); if (near && Math.abs(dx) < 260) e.dir = Math.sign(dx) || 1; }
  },
  grab(e, dt, dx, near) {
    e.chase = near && Math.abs(dx) < 280;
    if (e.chase && Math.abs(dx) > 6) e.dir = Math.sign(dx);
    walk(e, e.chase ? 25 + 32 * e.lv : 30, dt);
    if (e.fly) e.y = e.y0 + Math.sin(e.t * 2.4) * 8;
  },
  inert(e, dt) { walk(e, 18, dt); e.y = e.y0 - 6 + Math.sin(e.t * 1.1) * 10; },
  burst(e, dt, dx, near) {
    if (e.st === 'wind') { if (e.tm <= 0) { e.st = 'move'; e.tm = 2.4; for (const d of [-1, 1]) eproj.push({ kind: 'h', x: e.x + e.w / 2 + d * 22, y: FLOOR - 11, vx: d * 190, r: 8, life: 0.75 }); } }
    else { walk(e, 40, dt); if (e.tm <= 0 && near && Math.abs(dx) < 210) { e.st = 'wind'; e.tm = 0.6; } }
  },
  chill(e, dt, dx, near) {
    walk(e, 26, dt); e.pull = near && Math.abs(dx) < 105;
    if (e.pull) { if (!p.slow && time - (e.lastTouch || -9) > 3) { e.lastTouch = time; floatText(p.x + p.w / 2, p.y - 16, '能量被吸走，變慢了', ACTS.chill.c); } p.slow = 0.25; }
  },
  phase(e, dt) {
    if (e.tm <= 0) { e.ph = ((e.ph || 0) + 1) % 3; e.tm = 1.7; }
    const k = e.ph || 0;
    e.sq = approach(e.sq, k === 1 ? 0.32 : 0, dt * 1.5); e.y = approach(e.y, k === 2 ? e.y0 - 22 + Math.sin(e.t * 3) * 6 : e.y0, 70 * dt);
    walk(e, [24, 62, 48][k], dt);
  },
  corrode(e, dt, dx, near) { ACT.flow(e, dt); if (near && (e.drop = (e.drop || 1.5) - dt) <= 0) { e.drop = 2.4; puddle(e, 'c', 2); } },
  waste(e, dt, dx, near) { walk(e, 48, dt); if (near && (e.drop = (e.drop || 1) - dt) <= 0) { e.drop = 1.8; puddle(e, 'w', 2.6); } },
  clean(e, dt) { walk(e, 36, dt); e.y = e.y0 - 4 + Math.sin(e.t * 2) * 4; },
  give(e, dt, dx, near) {
    if (e.st === 'wind') { if (e.tm <= 0) { e.st = 'move'; e.tm = 2.8; for (const d of [-1, 1]) eproj.push({ kind: 'e', x: e.x + e.w / 2 + d * 22, y: FLOOR - 9, vx: d * 150, r: 6, life: 1.1 }); } }
    else { walk(e, 34, dt); if (e.tm <= 0 && near && Math.abs(dx) < 240) { e.st = 'wind'; e.tm = 0.6; } }
  },
  take(e, dt, dx, near) {
    walk(e, 24, dt); e.pull = near && Math.abs(dx) < 170 && Math.abs(dx) > 30;
    if (e.pull && p.onGround && !p.zip) {
      const s = -Math.sign(dx), c = Math.floor((p.x + p.w / 2 + s * 26) / T);
      if (tile(c, Math.floor((p.y + p.h + 2) / T)) === 1) moveX(p, s * 55 * dt, solidObjs()); /* 不會把人拉進熔岩 */
    }
  },
  renew(e, dt) {
    walk(e, 32, dt);
    if (e.hurt > 0) e.tm = 3; else if (e.tm <= 0) { e.tm = 3; if (e.hp < e.maxhp) { e.hp++; floatText(e.x + e.w / 2, e.y - 28, '補充了', ACTS.renew.c); sparks(e.x + e.w / 2, e.y + 20, ACTS.renew.c, 8, 90); } }
  },
  deplete(e, dt, dx, near) {
    if (e.fuel === undefined) e.fuel = 4;
    if (e.st === 'wind') { if (e.tm <= 0) { e.st = 'move'; e.tm = 2; e.fuel--; const d = Math.sign(dx) || 1; eproj.push({ kind: 'h', x: e.x + e.w / 2 + d * 22, y: FLOOR - 11, vx: d * 200, r: 8, life: 1 }); if (!e.fuel) floatText(e.x + e.w / 2, e.y - 28, '用完了', ACTS.deplete.c); } }
    else { walk(e, 12 + 11 * e.fuel, dt); if (e.fuel && e.tm <= 0 && near && Math.abs(dx) < 240) { e.st = 'wind'; e.tm = 0.6; } }
    e.sq = approach(e.sq, (4 - e.fuel) * 0.1, dt);
  },
  separate(e, dt) { e.sep = Math.pow(Math.sin(e.t * 0.9), 2); walk(e, 34 * (1 - 0.7 * e.sep), dt); }
};
function puddle(e, kind, life) { eproj.push({ kind, x: e.x + e.w / 2 - e.dir * 24, y: FLOOR - 7, vx: 0, r: 7, life, col: SUBST[e.sub].color }); }
function updateEnemy(e, dt) {
  e.hurt = Math.max(0, e.hurt - dt);
  if (e.dead) { e.die -= dt; return; }
  e.t += dt; e.tm -= dt;
  const dx = p.x + p.w / 2 - (e.x + e.w / 2);
  /* 玩家走進它的活動範圍附近才會主動出招，剛進房間或站在工作台前不會被騷擾 */
  const near = p.y + p.h > FLOOR - 110 && p.x + p.w > e.patrol[0] - 90 && p.x < e.patrol[1] + 90;
  ACT[e.act](e, dt, dx, near);
  e.edge = false;
  if (e.x < e.patrol[0]) { e.x = e.patrol[0]; e.dir = 1; e.edge = true; }
  if (e.x + e.w > e.patrol[1]) { e.x = e.patrol[1] - e.w; e.dir = -1; e.edge = true; }
  if (!e.ghost && !p.zip && p.inv <= 0 && ov({ x: p.x + 3, y: p.y + 3, w: p.w - 6, h: p.h - 6 }, { x: e.x + 4, y: e.y + 4, w: e.w - 8, h: e.h - 4 })) {
    if (e.act === 'inert') { if (time - (e.lastTouch || -9) > 1.5) { e.lastTouch = time; floatText(e.x + e.w / 2, e.y - 28, '不反應', ACTS.inert.c); } return; }
    if (e.act === 'clean') return;
    knockPlayer(e.x + e.w / 2);
    if (e.act === 'grab') floatText(p.x + p.w / 2, p.y - 14, '想搶你的電子！', ACTS.grab.c);
    if (!S.seen.touch) { S.seen.touch = true; say('碰到試劑瓶只會被彈開。先按 E 觀察它，動作也是線索：它為什麼這樣動，和它的性質有關。', 7000); }
  }
}
function updateWorld(dt) {
  updatePlayer(dt);
  if (S.scene !== 'play') return;
  for (const e of enemies) updateEnemy(e, dt);
  updateBoss(dt); updateProj(dt); updateEproj(dt);
  for (const o of objs) if (o.t === 'gate' || o.t === 'seal') o.amt = approach(o.amt, S.flags[o.flag] ? 1 : 0, dt * 0.9);
  updateAtoms(dt);
  for (const q of parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 500 * dt; }
  parts = parts.filter(q => q.life > 0);
  for (const t of texts) { t.life -= dt; t.y -= 24 * dt; }
  texts = texts.filter(t => t.life > 0);
  shake = Math.max(0, shake - dt);
  const target = clamp(p.x + p.w / 2 - VW / 2, 0, room.w * T - VW);
  cam.x += (target - cam.x) * Math.min(1, dt * 8);
}

/* ============ RENDER ============ */
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const MONO = '600 13px "IBM Plex Mono",ui-monospace,monospace';
const UIF = '500 13px "Noto Sans TC","PingFang TC",sans-serif';

function drawBackground() {
  const th = room.theme;
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, th.top); g.addColorStop(1, th.bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  const gl = ctx.createRadialGradient(VW / 2, VH + 40, 20, VW / 2, VH + 40, 520); gl.addColorStop(0, th.glow + '55'); gl.addColorStop(1, th.glow + '00');
  ctx.fillStyle = gl; ctx.fillRect(0, 0, VW, VH);
  // parallax glassware silhouettes
  const par = 0.3, off = -cam.x * par;
  ctx.save(); ctx.lineWidth = 2;
  for (let i = -1; i < 12; i++) {
    const x = off + i * 230 + 40, k = (Math.abs(i * 7919) % 5);
    const y = 400 - (k % 3) * 40, s = 0.9 + (k % 2) * 0.35;
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.fillStyle = 'rgba(255,255,255,0.025)';
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (k % 3 === 0) { ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillRect(-14, -96, 28, 50); ctx.strokeRect(-14, -96, 28, 50); ctx.fillStyle = th.tint + '22'; ctx.beginPath(); ctx.arc(0, 8, 46, 0, Math.PI); ctx.fill(); }
    else if (k % 3 === 1) { ctx.beginPath(); ctx.moveTo(-40, -70); ctx.lineTo(-34, 50); ctx.lineTo(34, 50); ctx.lineTo(40, -70); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = th.tint + '22'; ctx.fillRect(-36, 0, 72, 48); }
    else { rr(-16, -110, 32, 160, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = th.tint + '22'; rr(-13, -20, 26, 66, 12); ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
  // embers
  ctx.fillStyle = th.glow + '88';
  for (let i = 0; i < 26; i++) {
    const sx = (i * 197 + 13) % VW, sy = VH - ((time * (14 + (i % 5) * 6) + i * 61) % VH);
    ctx.globalAlpha = 0.25 + (i % 4) * 0.12; ctx.fillRect((sx + Math.sin(time + i) * 10), sy, 2, 2);
  }
  ctx.globalAlpha = 1;
}
function drawTiles() {
  const c0 = Math.max(0, Math.floor(cam.x / T)), c1 = Math.min(room.w - 1, Math.floor((cam.x + VW) / T));
  const th = room.theme;
  for (let r = 0; r < room.h; r++) for (let c = c0; c <= c1; c++) {
    const v = room.g[r * room.w + c]; if (!v) continue;
    const x = c * T, y = r * T;
    if (v === 1) {
      ctx.fillStyle = r < 3 ? '#171226' : '#231b35'; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x, y + T - 2, T, 2); ctx.fillRect(x + T - 2, y, 2, T);
      if (((c + r) & 1) === 0) { ctx.fillStyle = 'rgba(255,255,255,.025)'; ctx.fillRect(x, y, T, T); }
      if (tile(c, r - 1) !== 1) { ctx.fillStyle = th.tint + 'aa'; ctx.fillRect(x, y, T, 3); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x, y + 3, T, 1); }
    } else if (v === 2) {
      const top = tile(c, r - 1) !== 2;
      ctx.fillStyle = top ? '#e8502a' : '#b8321f'; ctx.fillRect(x, y, T, T);
      if (top) {
        ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(x, y + 6);
        for (let i = 0; i <= 8; i++) ctx.lineTo(x + i * 4, y + 3 + Math.sin(time * 3 + (c * 8 + i) * 0.7) * 3);
        ctx.lineTo(x + T, y + 12); ctx.lineTo(x, y + 12); ctx.fill();
        ctx.fillStyle = 'rgba(255,122,60,.18)'; ctx.fillRect(x, y - 20, T, 20);
      }
    }
  }
}
function drawDoor(d) {
  if (d.hidden) return;
  ctx.save(); ctx.translate(d.x, d.y);
  if (d.color) { ctx.fillStyle = d.color + '33'; ctx.fillRect(-6, d.h - 4, d.w + 12, 4); }
  ctx.globalAlpha = d.locked ? 0.45 : 1;
  ctx.fillStyle = '#0a0812'; rr(0, 0, d.w, d.h, 18); ctx.fill();
  ctx.strokeStyle = d.color || room.theme.tint; ctx.lineWidth = 3; rr(0, 0, d.w, d.h, 18); ctx.stroke();
  const gg = ctx.createLinearGradient(0, 0, 0, d.h); gg.addColorStop(0, room.theme.tint + '66'); gg.addColorStop(1, room.theme.tint + '00');
  ctx.fillStyle = gg; rr(4, 4, d.w - 8, d.h - 8, 14); ctx.fill();
  if (d.locked) { ctx.fillStyle = '#8f86b8'; rr(d.w / 2 - 8, d.h / 2 - 2, 16, 13, 3); ctx.fill(); ctx.strokeStyle = '#8f86b8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(d.w / 2, d.h / 2 - 2, 5, Math.PI, 0); ctx.stroke(); }
  ctx.restore(); ctx.globalAlpha = 1;
  ctx.font = UIF; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(240,234,220,.8)'; ctx.fillText(d.label, d.x + d.w / 2, d.y - 8);
  if (ov(p, d)) { ctx.fillStyle = '#ff7a3c'; ctx.fillText(d.locked ? (d.lockText || '尚未開放') : '按 ↓ 進入', d.x + d.w / 2, d.y - 26); }
}
function drawAltar(o) {
  const taken = S.modules[o.mod], c = BT[o.mod].c;
  ctx.save(); ctx.translate(o.x + o.w / 2, o.y + o.h);
  ctx.fillStyle = '#2d2442'; ctx.fillRect(-20, -18, 40, 18); ctx.fillStyle = '#3a2f55'; ctx.fillRect(-24, -22, 48, 6);
  if (!taken) {
    const bob = Math.sin(time * 3) * 4, gl = ctx.createRadialGradient(0, -44 + bob, 2, 0, -44 + bob, 40); gl.addColorStop(0, c + 'cc'); gl.addColorStop(1, c + '00');
    ctx.fillStyle = gl; ctx.fillRect(-44, -90, 88, 90);
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -60 + bob); ctx.lineTo(11, -44 + bob); ctx.lineTo(0, -28 + bob); ctx.lineTo(-11, -44 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-2, -48 + bob, 4, 8);
  }
  ctx.restore();
}
function drawBench(o) {
  const done = !!S.puz[o.puz], c = room.theme.tint;
  ctx.save(); ctx.translate(o.x, o.y);
  ctx.fillStyle = '#2d2442'; ctx.fillRect(0, 20, o.w, o.h - 20); ctx.fillStyle = '#3a2f55'; ctx.fillRect(-4, 14, o.w + 8, 8);
  ctx.fillStyle = done ? '#6bd48a' : c; rr(8, -4, o.w - 16, 18, 3); ctx.fill();
  if (!done) { const gl = ctx.createRadialGradient(o.w / 2, 4, 2, o.w / 2, 4, 40); gl.addColorStop(0, c + '88'); gl.addColorStop(1, c + '00'); ctx.fillStyle = gl; ctx.fillRect(-20, -40, o.w + 40, 80); }
  ctx.fillStyle = '#10101a'; ctx.font = '700 13px "Noto Sans TC",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(done ? '完成' : '？', o.w / 2, 9);
  ctx.restore();
  ctx.font = UIF; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(240,234,220,.85)'; ctx.fillText(o.label, o.x + o.w / 2, o.y - 14);
  if (!done && ov(p, o)) { ctx.fillStyle = '#ff7a3c'; ctx.fillText('按 ↓ 操作', o.x + o.w / 2, o.y - 32); }
}
function drawCrest(o) {
  const got = !!S.flags[o.flag];
  ctx.save(); ctx.translate(o.x + o.w / 2, o.y + o.h);
  ctx.fillStyle = '#2d2442'; ctx.fillRect(-18, -14, 36, 14);
  const bob = Math.sin(time * 3) * 4;
  if (!got) {
    const gl = ctx.createRadialGradient(0, -40 + bob, 2, 0, -40 + bob, 40); gl.addColorStop(0, '#ffd23fcc'); gl.addColorStop(1, '#ffd23f00'); ctx.fillStyle = gl; ctx.fillRect(-44, -90, 88, 90);
  }
  ctx.globalAlpha = got ? 0.35 : 1;
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(0, -62 + bob); ctx.lineTo(14, -42 + bob); ctx.lineTo(0, -22 + bob); ctx.lineTo(-14, -42 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(-2, -46 + bob, 4, 8);
  ctx.restore(); ctx.globalAlpha = 1;
  ctx.font = UIF; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(240,234,220,.85)'; ctx.fillText(o.label, o.x + o.w / 2, o.y - 24);
}
function drawAtom(o) {
  const R = [13, 24, 34, 43, 51];
  ctx.save(); ctx.translate(o.x, o.y);
  if (o.done) { const gl = ctx.createRadialGradient(0, 0, 10, 0, 0, 70); gl.addColorStop(0, '#c58bff88'); gl.addColorStop(1, '#c58bff00'); ctx.fillStyle = gl; ctx.fillRect(-70, -70, 140, 140); }
  R.forEach((r, i) => {
    const goal = i + 1 === o.goal;
    ctx.strokeStyle = goal ? '#c58bff' : 'rgba(180,170,220,.38)'; ctx.lineWidth = goal ? 2 : 1;
    if (goal) ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = goal ? '#e6d2ff' : 'rgba(200,190,240,.55)'; ctx.font = '600 9px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), 0, -r + 10);
  });
  ctx.fillStyle = '#ff7a3c'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill();
  if (o.ion > 0) {
    const d = 56 + (2.6 - o.ion) * 70; ctx.globalAlpha = clamp(o.ion / 2.6, 0, 1); ctx.fillStyle = '#4db8ff'; ctx.beginPath(); ctx.arc(d * 0.7, -d * 0.7, 4, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  } else {
    const r = R[o.n - 1], a = time * (3.2 / o.n) + o.x;
    const ex = Math.cos(a) * r, ey = Math.sin(a) * r;
    const gl = ctx.createRadialGradient(ex, ey, 1, ex, ey, 12); gl.addColorStop(0, '#4db8ffcc'); gl.addColorStop(1, '#4db8ff00'); ctx.fillStyle = gl; ctx.fillRect(ex - 12, ey - 12, 24, 24);
    ctx.fillStyle = '#4db8ff'; ctx.beginPath(); ctx.arc(ex, ey, 4, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.font = '600 12px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(240,234,220,.9)';
  ctx.fillText('H　n = ' + (o.ion > 0 ? '∞' : o.n) + '　目標 n = ' + o.goal, o.x, o.y - 78);
}
function drawSeal(o) {
  if (o.amt >= 0.99) return;
  const a = 1 - o.amt;
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(o.x - 10, 0, o.x + o.w + 10, 0); g.addColorStop(0, o.col + '00'); g.addColorStop(0.5, o.col + '88'); g.addColorStop(1, o.col + '00');
  ctx.fillStyle = g; ctx.fillRect(o.x - 10, o.y, o.w + 20, o.h);
  ctx.fillStyle = o.col;
  for (let i = 0; i < 22; i++) {
    const yy = o.y + ((i * 53 + time * (30 + (i % 5) * 9)) % o.h), xx = o.x + o.w / 2 + Math.sin(time * 2 + i) * (o.w * 0.45);
    ctx.globalAlpha = a * (0.35 + (i % 3) * 0.2); ctx.fillRect(xx - 2, yy, 4, 4);
  }
  ctx.globalAlpha = a; ctx.strokeStyle = o.col; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -time * 20;
  ctx.strokeRect(o.x, o.y, o.w, o.h); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(240,234,220,.9)'; ctx.font = UIF; ctx.textAlign = 'center'; ctx.fillText(o.label, o.x + o.w / 2, 112);
  ctx.restore();
}
function drawObj(o) {
  if (o.t === 'door') return;
  if (o.t === 'altar') return drawAltar(o);
  if (o.t === 'bench') return drawBench(o);
  if (o.t === 'crest') return drawCrest(o);
  if (o.t === 'hatom') return drawAtom(o);
  if (o.t === 'seal') return drawSeal(o);
  if (o.t === 'wall') {
    for (let y = o.y; y < o.y + o.h; y += 32) for (let x = o.x; x < o.x + o.w; x += 32) {
      const alt = ((x / 32 + y / 32) | 0) % 2 === 0;
      ctx.fillStyle = alt ? '#cfe3f5' : '#f5d2dc'; ctx.fillRect(x + 1, y + 1, 30, 30);
      ctx.fillStyle = alt ? '#4db8ff' : '#ff8aa8'; ctx.font = '600 14px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.fillText(alt ? '+' : '−', x + 16, y + 22);
    }
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
    ctx.fillStyle = 'rgba(240,234,220,.85)'; ctx.font = UIF; ctx.fillText('NaCl 晶體牆', o.x + o.w / 2, o.y - 8);
  } else if (o.t === 'anchor') {
    const near = !p.zip && S.sel === 'cov' && S.modules.cov && Math.abs(o.x - p.x) < 400 && (o.x - p.x) * p.face > 20;
    ctx.save(); ctx.translate(o.x, o.y + Math.sin(time * 2 + o.x) * 3);
    if (near) { ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(0, 0, 24 + Math.sin(time * 6) * 2, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = '#e9e4f5'; ctx.beginPath(); ctx.arc(-9, 0, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#9fd0ff'; ctx.beginPath(); ctx.arc(10, 0, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-1, -4, 4, 2); ctx.fillRect(-1, 2, 4, 2);
    ctx.fillStyle = '#19142a'; ctx.font = '600 11px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.fillText('C', -9, 4); ctx.fillText('H', 10, 4);
    ctx.restore();
  } else if (o.t === 'node') {
    const on = S.flags.gate, gate = objs.find(q => q.t === 'gate');
    const gx = gate ? gate.x : o.x + 200;
    ctx.strokeStyle = on ? '#ffd23f' : '#5a4f3a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(o.x + o.w, FLOOR - 6); ctx.lineTo(gx, FLOOR - 6); ctx.stroke();
    if (on) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([8, 14]); ctx.lineDashOffset = -time * 80; ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = '#3a2f55'; rr(o.x, o.y, o.w, o.h, 6); ctx.fill();
    ctx.fillStyle = on ? '#ffd23f' : '#b0743c'; ctx.beginPath(); ctx.arc(o.x + o.w / 2, o.y + 18, 11, 0, 7); ctx.fill();
    if (on) { const gl = ctx.createRadialGradient(o.x + o.w / 2, o.y + 18, 2, o.x + o.w / 2, o.y + 18, 36); gl.addColorStop(0, '#ffd23faa'); gl.addColorStop(1, '#ffd23f00'); ctx.fillStyle = gl; ctx.fillRect(o.x - 20, o.y - 20, o.w + 40, 80); }
    ctx.fillStyle = '#10101a'; ctx.font = '600 11px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.fillText('Cu', o.x + o.w / 2, o.y + 22);
    ctx.fillStyle = 'rgba(240,234,220,.85)'; ctx.font = UIF; ctx.fillText('銅導線節點', o.x + o.w / 2, o.y - 8);
  } else if (o.t === 'gate') {
    const lift = o.amt * (o.h - 8);
    ctx.save(); ctx.beginPath(); ctx.rect(o.x - 4, o.y, o.w + 8, o.h); ctx.clip();
    ctx.translate(0, -lift);
    ctx.fillStyle = '#2b2540'; ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#463d66'; for (let y = o.y; y < o.y + o.h; y += 24) ctx.fillRect(o.x, y, o.w, 4);
    ctx.fillStyle = S.flags[o.flag] ? '#ffd23f' : '#6a2c2c'; ctx.fillRect(o.x + 12, o.y + o.h - 30, 8, 8);
    ctx.restore();
    ctx.fillStyle = 'rgba(240,234,220,.85)'; ctx.font = UIF; ctx.textAlign = 'center'; if (o.amt < 0.5) ctx.fillText(o.label || '閘門', o.x + o.w / 2, 112);
  }
}
function drawJar(x, y, w, h, color, label, opts = {}) {
  ctx.save(); ctx.translate(x + w / 2, y + h);
  const flash = opts.flash;
  ctx.fillStyle = 'rgba(210,230,255,.16)'; rr(-w / 2, -h + 8, w, h - 8, 9); ctx.fill();
  ctx.fillStyle = color; rr(-w / 2 + 4, -h + 20, w - 8, h - 26, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(225,238,255,.6)'; ctx.lineWidth = 2; rr(-w / 2, -h + 8, w, h - 8, 9); ctx.stroke();
  ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-w * 0.28, -h, w * 0.56, 10);
  const lx = clamp((p.x - x) / 200, -1, 1) * 2;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-w * 0.2, -h * 0.42, 5.2, 0, 7); ctx.arc(w * 0.2, -h * 0.42, 5.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#16111f'; ctx.beginPath(); ctx.arc(-w * 0.2 + lx, -h * 0.42, 2.6, 0, 7); ctx.arc(w * 0.2 + lx, -h * 0.42, 2.6, 0, 7); ctx.fill();
  if (flash) { ctx.fillStyle = 'rgba(255,255,255,.75)'; rr(-w / 2, -h + 8, w, h - 8, 9); ctx.fill(); }
  ctx.restore();
  if (label) jarLabel(label, x + w / 2, y);
}
function jarLabel(label, cx, y) {
  ctx.font = MONO; ctx.textAlign = 'center'; const tw = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(16,12,28,.82)'; rr(cx - tw / 2, y - 22, tw, 18, 9); ctx.fill();
  ctx.fillStyle = '#f0eadc'; ctx.fillText(label, cx, y - 9);
}
function drawEnemy(e) {
  if (e.dead) { if (e.die > 0) { ctx.globalAlpha = e.die / 0.5; drawJar(e.x, e.y - (0.5 - e.die) * 30, e.w, e.h, SUBST[e.sub].color, '', { flash: true }); ctx.globalAlpha = 1; } return; }
  const s = SUBST[e.sub];
  const label = e.hide.includes('name') ? '?' : s.f, flash = e.hurt > 0, cx = e.x + e.w / 2, by = e.y + e.h, A = e.act;
  let x = e.x, y = e.y;
  if (e.st === 'wind') x += Math.sin(time * 60) * 2;
  if (!e.fly && e.st === 'move' && (A === 'brittle' || A === 'conduct' || A === 'grab')) y -= Math.abs(Math.sin(e.t * 5)) * 2;
  if (A === 'separate') {
    const d = e.sep * 15;
    if (e.sep > 0.04) { ctx.globalAlpha = 0.85; drawJar(x + d, y, e.w, e.h, ACT_SPLIT[e.sub] || '#fff', '', { flash }); ctx.globalAlpha = 1; }
    drawJar(x - d, y, e.w, e.h, s.color, '', { flash }); jarLabel(label, cx, y);
  } else if (e.sq) {
    const k = clamp(e.sq, -0.3, 0.5);
    ctx.save(); ctx.translate(cx, by); ctx.scale(1 + k * 0.6, 1 - k); ctx.translate(-cx, -by); drawJar(x, y, e.w, e.h, s.color, '', { flash }); ctx.restore(); jarLabel(label, cx, by - e.h * (1 - k));
  } else {
    ctx.globalAlpha = e.ghost ? 0.3 : 1; drawJar(x, y, e.w, e.h, s.color, label, { flash }); ctx.globalAlpha = 1;
  }
  ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = ACTS[A].c;
  if (e.ghost) { ctx.fillStyle = s.color; for (let i = 0; i < 6; i++) { const a = e.t * 1.6 + i * 1.05; ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 20, y + 24 + Math.sin(a * 1.3) * 16, 9, 0, 7); ctx.fill(); } }
  else if (A === 'drift') { ctx.fillStyle = s.color; for (let i = 0; i < 4; i++) { const a = e.t * 0.8 + i * 1.57; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 27, y + 24 + Math.sin(a) * 20, 3, 0, 7); ctx.fill(); } }
  else if (e.crack) { ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x + 8, y + 12); ctx.lineTo(x + 16, y + 22); ctx.lineTo(x + 11, y + 30); ctx.lineTo(x + 20, y + 42); ctx.moveTo(x + 16, y + 22); ctx.lineTo(x + 27, y + 26); ctx.stroke(); }
  else if (e.guard) { ctx.fillStyle = ACTS.hard.c + '33'; ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(cx + Math.cos(i * 1.0472) * 31, y + 24 + Math.sin(i * 1.0472) * 31); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (A === 'slide' && e.st === 'slide') { ctx.globalAlpha = 0.6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(cx - e.dir * 20, y + 14 + i * 12); ctx.lineTo(cx - e.dir * (34 + i * 6), y + 14 + i * 12); ctx.stroke(); } }
  else if (A === 'conduct' && e.st === 'wind') { ctx.beginPath(); for (let i = 0; i < 9; i++) ctx.lineTo(x - 4 + i * 5.2, by - 6 + (i % 2 ? -7 : 2)); ctx.stroke(); }
  else if (A === 'grab' && e.chase) { ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(cx, y + 24, 29, time * 3, time * 3 + 5.4); ctx.stroke(); }
  else if (A === 'burst') { ctx.fillStyle = '#ffb347'; const n = e.st === 'wind' ? 7 : 3; for (let i = 0; i < n; i++) { const t = (e.t * 1.4 + i / n) % 1; ctx.globalAlpha = 1 - t; ctx.beginPath(); ctx.arc(cx + Math.sin(i * 2.4 + e.t * 3) * 14, y + 8 - t * 30, 4 * (1 - t) + 1, 0, 7); ctx.fill(); } }
  else if (A === 'chill') { ctx.globalAlpha = e.pull ? 0.8 : 0.35; const t = 1 - (e.t * 0.7) % 1; ctx.beginPath(); ctx.arc(cx, y + 24, 28 + t * 77, 0, 7); ctx.stroke(); }
  else if (A === 'phase' && e.ph === 2) { ctx.fillStyle = s.color; for (let i = 0; i < 5; i++) { const a = e.t * 1.2 + i * 1.26; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 25, y + 24 + Math.sin(a) * 19, 4, 0, 7); ctx.fill(); } }
  else if (A === 'give' || A === 'take') {
    for (let i = 0; i < 3; i++) { const t0 = (e.t * 0.6 + i / 3) % 1, t = A === 'give' ? t0 : 1 - t0, a = i * 2.1 + 0.6; ctx.globalAlpha = (1 - t) * (e.pull || e.st === 'wind' ? 1 : 0.6); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (20 + t * 26), y + 24 + Math.sin(a) * (16 + t * 22), 4, 0, 7); ctx.fill(); }
    if (e.pull) { ctx.globalAlpha = 0.5; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.arc(cx, y + 24, 34, -time * 2, 5.5 - time * 2); ctx.stroke(); }
  }
  else if (A === 'renew') { ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(cx, y + 24, 29, time * 1.5, time * 1.5 + 4.6); ctx.stroke(); }
  else if (A === 'clean') { ctx.fillStyle = ACTS.clean.c; for (let i = 0; i < 3; i++) { const t = (e.t * 0.5 + i / 3) % 1; ctx.globalAlpha = 1 - t; ctx.beginPath(); ctx.ellipse(cx - 14 + i * 14, y + 6 - t * 18, 5, 2.4, i - 1, 0, 7); ctx.fill(); } }
  else if (A === 'inert') { ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(cx, y + 24, 30, 0, 7); ctx.stroke(); }
  ctx.restore();
  if (e.hp < e.maxhp) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(e.x, e.y + e.h + 4, e.w, 4); ctx.fillStyle = '#ff7a3c'; ctx.fillRect(e.x, e.y + e.h + 4, e.w * e.hp / e.maxhp, 4); }
}
function drawBoss() {
  if (!boss) return;
  const b = boss, ph = b.def.phases[Math.min(b.def.phases.length - 1, b.phase)], s = SUBST[ph.sub];
  if (b.dead && b.die < 0.4) return;
  const sh = b.dead ? (Math.random() - .5) * 6 : 0;
  ctx.save(); ctx.translate(b.x + sh, b.y);
  ctx.globalAlpha = b.inv > 0 && Math.floor(time * 14) % 2 ? 0.55 : 1;
  ctx.fillStyle = '#2b2142'; rr(0, 14, b.w, b.h - 14, 10); ctx.fill();
  ctx.strokeStyle = '#4b3d70'; ctx.lineWidth = 3; rr(0, 14, b.w, b.h - 14, 10); ctx.stroke();
  ctx.fillStyle = '#3a2f55'; ctx.fillRect(-14, 40, 16, 60); ctx.fillRect(b.w - 2, 40, 16, 60);
  ctx.fillStyle = 'rgba(210,230,255,.16)'; rr(14, 40, b.w - 28, 72, 8); ctx.fill();
  ctx.fillStyle = s.color; rr(18, 62, b.w - 36, 46, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(225,238,255,.6)'; ctx.lineWidth = 2; rr(14, 40, b.w - 28, 72, 8); ctx.stroke();
  ctx.fillStyle = '#ff3d2a'; ctx.beginPath(); ctx.arc(30, 30, 7, 0, 7); ctx.arc(b.w - 30, 30, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(26, 28, 4, 4); ctx.fillRect(b.w - 34, 28, 4, 4);
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(b.w / 2 - 20, 0, 40, 14);
  if (b.def.king) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(16, 2); ctx.lineTo(12, -28); ctx.lineTo(32, -13); ctx.lineTo(48, -36); ctx.lineTo(64, -13); ctx.lineTo(84, -28); ctx.lineTo(80, 2); ctx.closePath(); ctx.fill(); for (let i = 0; i < 7; i++) { ctx.fillStyle = i < b.phase || b.dead ? '#4a3d18' : REGIONS.find(R => R.no === '①②③④⑤⑥⑦'[i]).color; ctx.beginPath(); ctx.arc(21 + i * 9, -4, 3.2, 0, 7); ctx.fill(); } }
  if (b.hurt > 0) { ctx.fillStyle = 'rgba(255,255,255,.7)'; rr(0, 14, b.w, b.h - 14, 10); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.font = '600 15px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#10101a';
  const lb = (ph.hide || []).includes('name') ? '?' : s.f, tw = ctx.measureText(lb).width;
  if (tw > b.w - 42) ctx.font = '700 ' + Math.max(8, Math.floor(15 * (b.w - 42) / tw)) + 'px "IBM Plex Mono",monospace';
  ctx.fillText(lb, b.w / 2, 90);
  ctx.restore();
}
function drawPlayer() {
  if (p.inv > 0 && Math.floor(time * 16) % 2 === 0 && !p.zip && p.stun <= 0) ctx.globalAlpha = 0.5;
  ctx.save(); ctx.translate(p.x + p.w / 2, p.y + p.h); ctx.scale(p.face, 1);
  const run = Math.abs(p.vx) > 20 && p.onGround, ph = run ? Math.sin(time * 18) * 4 : 0;
  ctx.fillStyle = '#2b2440'; ctx.fillRect(-6, -9, 5, 9 + ph * 0.4); ctx.fillRect(1, -9, 5, 9 - ph * 0.4);
  ctx.fillStyle = '#f2ede1'; rr(-9, -23, 18, 17, 5); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-9, -9, 18, 3);
  const mc = S.modules[S.sel] ? BT[S.sel].c : '#777';
  ctx.fillStyle = mc; ctx.beginPath(); ctx.arc(0, -15, 3.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#f0c9a0'; ctx.beginPath(); ctx.arc(0, -27, 7.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#3b2a4a'; ctx.beginPath(); ctx.arc(0, -29, 7.7, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#1b1626'; ctx.fillRect(0, -30, 10, 5);
  ctx.fillStyle = mc; ctx.fillRect(6, -29, 3, 3);
  if (S.modules[S.sel] && p.cd > 0.18) { ctx.fillStyle = mc; ctx.beginPath(); ctx.arc(11, -14, 5, 0, 7); ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 1;
  if (p.zip) { ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x + p.w / 2, p.y + p.h / 2); ctx.lineTo(p.zip.ax, p.zip.ay); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); }
}
function drawProj() {
  for (const b of proj) {
    ctx.save(); ctx.translate(b.x, b.y); const d = Math.sign(b.vx);
    if (b.type === 'ion') {
      ctx.fillStyle = '#4db8ff'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb4c7'; ctx.beginPath(); ctx.arc(-d * 14, 0, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#10101a'; ctx.font = '700 10px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.fillText('+', 0, 3.5); ctx.fillText('−', -d * 14, 3.5);
    } else if (b.type === 'cov') {
      ctx.fillStyle = 'rgba(255,93,143,.45)'; ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-5, 0, 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(5, 0, 7, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(-1.5, -4, 3, 3); ctx.fillRect(-1.5, 1, 3, 3);
    } else if (b.type === 'met') {
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) ctx.fillRect(-d * (8 + i * 6), Math.sin(time * 30 + i * 2) * 5, 2.5, 2.5);
    } else {
      const c = BT[b.type].c;
      for (let i = 1; i <= 4; i++) { ctx.globalAlpha = 0.5 - i * 0.1; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(-d * i * 7, 0, 7 - i, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#10101a'; ctx.font = '700 10px "Noto Sans TC",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(BT[b.type].glyph || '', 0, 3.5);
    }
    ctx.restore();
  }
  for (const b of eproj) {
    ctx.save(); ctx.translate(b.x, b.y);
    if (b.kind === 'c' || b.kind === 'w') {
      ctx.globalAlpha = clamp(b.life * 2, 0, 1); ctx.fillStyle = ACTS[b.kind === 'c' ? 'corrode' : 'waste'].c; ctx.beginPath(); ctx.ellipse(0, 5, 17, 4, 0, 0, 7); ctx.fill();
      for (let i = 0; i < 3; i++) { const t = (time * 1.3 + i / 3) % 1; ctx.globalAlpha = (1 - t) * clamp(b.life * 2, 0, 1); ctx.beginPath(); ctx.arc(-9 + i * 9, 3 - t * 13, 2.6, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.restore(); continue;
    }
    if (b.kind === 'h') {
      ctx.globalAlpha = clamp(b.life * 3, 0, 1);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#ffe08a', '#ffb347', '#ff7847', '#c8401f'][i]; ctx.beginPath(); ctx.arc(-Math.sign(b.vx) * i * 6, Math.sin(time * 22 + i) * 2, b.r - i * 1.5, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.restore(); continue;
    }
    if (b.kind === 'e') {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 6; i++) ctx.lineTo(-Math.sign(b.vx) * i * 5, i ? Math.sin(time * 40 + i * 2.2) * 4 : 0);
      ctx.stroke(); ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 7); ctx.fill();
      ctx.fillStyle = '#10101a'; ctx.font = '700 10px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.fillText('−', 0, 3.5);
      ctx.restore(); continue;
    }
    ctx.fillStyle = '#2b2142'; ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9a0ff'; ctx.font = '700 14px "Noto Sans TC",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', 0, 5);
    ctx.restore();
  }
}
function drawFx() {
  for (const q of parts) { ctx.globalAlpha = clamp(q.life / (q.max || 0.6), 0, 1); ctx.fillStyle = q.col; ctx.fillRect(q.x, q.y, q.sz, q.sz); }
  ctx.globalAlpha = 1;
  ctx.font = '700 14px "Noto Sans TC",sans-serif'; ctx.textAlign = 'center';
  for (const t of texts) { ctx.globalAlpha = clamp(t.life, 0, 1); ctx.fillStyle = t.col; ctx.fillText(t.s, t.x, t.y); }
  ctx.globalAlpha = 1;
}
function drawObserveOverlay() {
  ctx.fillStyle = 'rgba(8,6,14,.5)'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.translate(-Math.round(cam.x), 0);
  obsList.forEach((it, i) => {
    const sel = i === obsIdx;
    ctx.strokeStyle = sel ? '#ff7a3c' : 'rgba(240,234,220,.45)'; ctx.lineWidth = sel ? 3 : 1.5;
    const r = it.r + (sel ? Math.sin(time * 7) * 2 : 0);
    if (sel) {
      const L = 12; ctx.beginPath();
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { const x = it.cx + sx * r, y = it.cy + sy * r; ctx.moveTo(x, y - sy * L); ctx.lineTo(x, y); ctx.lineTo(x - sx * L, y); });
      ctx.stroke();
    } else { ctx.beginPath(); ctx.arc(it.cx, it.cy, 10, 0, 7); ctx.stroke(); }
  });
  ctx.restore();
}
function render() {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, VW, VH);
  if (!room) return;
  drawBackground();
  ctx.save();
  const sx = shake > 0 ? (Math.random() - .5) * 8 * shake / 0.3 : 0;
  ctx.translate(-Math.round(cam.x) + sx, 0);
  drawTiles();
  for (const d of doors) drawDoor(d);
  for (const o of objs) drawObj(o);
  for (const e of enemies) drawEnemy(e);
  drawBoss(); drawProj(); drawPlayer(); drawFx();
  ctx.restore();
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.45, VW / 2, VH / 2, VH * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  if (S.scene === 'observe') drawObserveOverlay();
  if (S.scene === 'play' && room.name) { ctx.font = '700 12px "Noto Sans TC",sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(240,234,220,.45)'; ctx.fillText(room.name, 14, VH - 14); }
}

/* ============ LOOP / BOOT ============ */
let last = performance.now();
function frame(t) {
  const dt = Math.min(0.033, (t - last) / 1000); last = t; time += dt;
  if (S.scene === 'play' && !busy) { updateWorld(dt); }
  else if (S.scene === 'end') { for (const q of parts) { q.life -= dt; } }
  render();
  requestAnimationFrame(frame);
}
function fit() {
  const aw = window.innerWidth, ah = window.innerHeight;
  let w = aw, h = w * VH / VW; if (h > ah) { h = ah; w = h * VW / VH; }
  stage.style.width = w + 'px'; stage.style.height = h + 'px'; stage.style.setProperty('--u', (w / VW).toFixed(4));
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); scale = cv.width / VW;
}
addEventListener('resize', fit);

function bindUi() {
  $('bStart').onclick = () => startGame(false);
  $('bCont').onclick = () => startGame(true);
  $('mods').addEventListener('click', ev => { const b = ev.target.closest('.mod'); if (b) pickMod(b.dataset.mod); });
  $('bObs').onclick = () => { initAudio(); if (S.scene === 'play') enterObserve(); else if (S.scene === 'observe') exitObserve(); };
  $('bHint').onclick = () => { if (S.scene === 'play') askHint(); };
  $('bCodex').onclick = () => { if (S.scene === 'play') openCodex(); };
  $('bMute').onclick = toggleMute;
  $('dMinus').onclick = () => stepEnergy(-1); $('dPlus').onclick = () => stepEnergy(1);
  $('puz').addEventListener('click', onPzClick);
  document.querySelectorAll('[data-k]').forEach(b => {
    const code = b.dataset.k;
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); keys[code] = true; b.classList.add('on'); if (!keys['__' + code]) onKey(code); });
    const up = () => { keys[code] = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  });
  if (matchMedia('(pointer: coarse)').matches) $('touch').hidden = false;
  if (readSave()) $('bCont').hidden = false;
}

function boot(data) {
  fit(); bindUi();
  resetState(); loadRoom('central', 'start'); S.scene = 'title';
  if (data && data.modules) { startGame(false); applySave(data); loadRoom(S.room, S.entry); S.scene = 'play'; updateHud(); }
  requestAnimationFrame(frame);
}
try { window.claude?.hot?.snapshot?.(() => (S.scene === 'title' ? {} : saveData())); } catch (e) {}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(d => boot(d)); else boot(hot && hot.data ? hot.data : {});

window.__bf = { S, p, get eproj() { return eproj; }, get doors() { return doors; }, loadRoom, roomMods, pickIdx, pickMod, showEnd, endContinue, openCodex, closeCodex, openSeal, codexCount, codexTotal, describe, get obsList() { return obsList; }, get enemies() { return enemies; }, get objs() { return objs; }, get boss() { return boss; }, hitEnemy, hitBoss, fire, startGame, openCard, closeCard, openPuzzle, atomHit, stepEnergy, ENERGIES, onPzClick, get pz() { return pz; }, get room() { return room; }, get proj() { return proj; }, enterObserve, giveHint, collectObs };
})();

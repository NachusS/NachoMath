/* NachoMath · web-app para practicar cálculo y razonamiento numérico (EPSO) */
(function () {
"use strict";

var KEY = "nachomath_v1";
var MAXLEVEL = 12, ROUND = 10, LIVES = 3, EPSO_MAX = 5, SIM_SECS = 1200;
var OPS = {
  add: { sym: "+", name: "Sumar", e: "➕" },
  sub: { sym: "−", name: "Restar", e: "➖" },
  mul: { sym: "×", name: "Multiplicar", e: "✖️" },
  div: { sym: "÷", name: "Dividir", e: "➗" }
};
var OPKEYS = ["add", "sub", "mul", "div"];
// Máximo de cada operando por nivel (1..12). Llega a 4 dígitos en el nivel 11.
var MAXV = [5, 9, 20, 50, 99, 200, 500, 999, 2000, 5000, 9999, 9999];
var MULA = [5, 9, 12, 25, 50, 99, 200, 500, 999, 1999, 4999, 9999];
var MULB = [5, 9, 9, 12, 15, 20, 30, 50, 60, 99, 99, 99];
var DIVD = [20, 30, 50, 99, 200, 500, 999, 2000, 5000, 9999, 9999, 9999];
var DIVB = [5, 9, 9, 12, 15, 20, 30, 50, 99, 99, 99, 99];

/* ---------- almacenamiento ---------- */
var mem = null;
function load() {
  try { var s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) {}
  return mem || { players: {}, last: "", sound: true };
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { mem = db; }
}
function newPlayer(name) {
  var ops = {};
  OPKEYS.forEach(function (k) { ops[k] = [0, 0]; });
  return fixPlayer({ name: name, level: 1, score: 0, rounds: 0, wins: 0, correct: 0, wrong: 0, bestStreak: 0, ops: ops, badges: [], created: Date.now() });
}
function fixPlayer(p) {
  p.name = String(p.name || "Jugador");
  p.level = Math.max(1, Math.min(MAXLEVEL, p.level || 1));
  ["score", "rounds", "wins", "correct", "wrong", "bestStreak"].forEach(function (k) { p[k] = p[k] || 0; });
  p.ops = p.ops || {};
  OPKEYS.forEach(function (k) { if (!p.ops[k]) p.ops[k] = [0, 0]; });
  p.badges = p.badges || [];
  p.mistakes = p.mistakes || [];
  var e = p.epso = p.epso || {};
  e.rounds = e.rounds || 0; e.correct = e.correct || 0; e.wrong = e.wrong || 0;
  e.level = Math.max(1, Math.min(EPSO_MAX, e.level || 1));
  e.bestStreak = e.bestStreak || 0;
  e.types = e.types || {};
  e.sims = e.sims || [];
  return p;
}
var db = load();
if (!db.players) db.players = {};
Object.keys(db.players).forEach(function (k) { fixPlayer(db.players[k]); });

var cur = null;   // jugador actual
var g = null;     // partida de operaciones
var E = null;     // sesión EPSO
var tmr = null;
var app = document.getElementById("app");

/* ---------- utilidades ---------- */
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function pk(name) { return name.trim().toLowerCase(); }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function clock(s) { var m = Math.floor(s / 60), x = s % 60; return (m < 10 ? "0" : "") + m + ":" + (x < 10 ? "0" : "") + x; }
function stopTimer() { if (tmr) { clearInterval(tmr); tmr = null; } }
function leave() { stopTimer(); E = null; g = null; showCalc(false); }

/* ---------- sonido y confeti ---------- */
var ac = null;
function tone(f, d, t, delay) {
  if (!db.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    var o = ac.createOscillator(), gn = ac.createGain();
    o.type = t || "sine"; o.frequency.value = f;
    var s = ac.currentTime + (delay || 0);
    gn.gain.setValueAtTime(.0001, s); gn.gain.exponentialRampToValueAtTime(.25, s + .02); gn.gain.exponentialRampToValueAtTime(.0001, s + d);
    o.connect(gn); gn.connect(ac.destination); o.start(s); o.stop(s + d + .05);
  } catch (e) {}
}
function sOk() { tone(660, .12, "triangle"); tone(880, .16, "triangle", .1); }
function sBad() { tone(220, .25, "sawtooth"); tone(160, .3, "sawtooth", .15); }
function sWin() { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, .2, "triangle", i * .12); }); }
function sLose() { [392, 330, 262].forEach(function (f, i) { tone(f, .28, "square", i * .18); }); }
function confetti(n) {
  var em = ["🎉", "⭐", "✨", "🎈", "🌟", "🏆"];
  for (var i = 0; i < (n || 40); i++) {
    var s = document.createElement("span"); s.className = "conf"; s.textContent = em[rnd(0, em.length - 1)];
    s.style.left = rnd(0, 98) + "vw"; s.style.animationDuration = (2 + Math.random() * 2.5) + "s"; s.style.animationDelay = (Math.random() * .8) + "s";
    document.body.appendChild(s);
    (function (x) { setTimeout(function () { x.remove(); }, 5500); })(s);
  }
}

/* ---------- exportar / importar ---------- */
function exportData() {
  var blob = new Blob([JSON.stringify({ app: "NachoMath", version: 1, players: db.players, last: db.last }, null, 2)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "nachomath-progreso.json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
}
function importData(after) {
  var inp = document.createElement("input");
  inp.type = "file"; inp.accept = ".json,application/json";
  inp.onchange = function () {
    var f = inp.files && inp.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var o = JSON.parse(rd.result), n = 0;
        if (!o || !o.players) throw new Error("formato");
        Object.keys(o.players).forEach(function (k) {
          var p = o.players[k];
          if (p && typeof p === "object" && p.name) { db.players[pk(String(p.name))] = fixPlayer(p); n++; }
        });
        save();
        alert("Progreso importado: " + n + " jugador(es).");
        if (after) after();
      } catch (e) { alert("El archivo no es un progreso válido de NachoMath."); }
    };
    rd.readAsText(f);
  };
  inp.click();
}

/* ---------- calculadora ---------- */
var calc = { cur: "0", acc: null, op: null, fresh: true };
function calcStr(x) {
  if (!isFinite(x)) return "Error";
  var s = String(Math.round(x * 1e9) / 1e9);
  if (s.length > 12) s = Number(x).toPrecision(9).replace(/\.?0+$/, "");
  return s;
}
function calcPress(k) {
  var c = calc;
  if (c.cur === "Error" && k !== "C") { calc = { cur: "0", acc: null, op: null, fresh: true }; c = calc; }
  if (k.length === 1 && k >= "0" && k <= "9") {
    if (c.fresh || c.cur === "0") { c.cur = k; c.fresh = false; } else if (c.cur.length < 12) c.cur += k;
  } else if (k === ".") {
    if (c.fresh) { c.cur = "0."; c.fresh = false; } else if (c.cur.indexOf(".") < 0) c.cur += ".";
  } else if (k === "C") {
    calc = { cur: "0", acc: null, op: null, fresh: true };
  } else if (k === "⌫") {
    if (!c.fresh) c.cur = c.cur.length > 1 ? c.cur.slice(0, -1) : "0";
  } else if (k === "%") {
    c.cur = calcStr(parseFloat(c.cur) / 100); c.fresh = true;
  } else {
    var v = parseFloat(c.cur);
    if (c.op && !c.fresh) {
      var a = c.acc, res = c.op === "+" ? a + v : c.op === "−" ? a - v : c.op === "×" ? a * v : (v === 0 ? NaN : a / v);
      if (!isFinite(res)) { calc = { cur: "Error", acc: null, op: null, fresh: true }; updCalc(); return; }
      c.acc = res; c.cur = calcStr(res);
    } else if (!c.op) c.acc = v;
    c.op = k === "=" ? null : k; c.fresh = true;
  }
  updCalc();
}
function updCalc() { var d = document.getElementById("cd"); if (d) d.textContent = calc.cur.replace(".", ","); }
function showCalc(on) {
  var w = document.getElementById("calcwrap"); if (!w) return;
  w.hidden = !on;
  if (!on) { var p = document.getElementById("calc"); if (p) p.hidden = true; }
}
(function initCalc() {
  var keys = ["C", "⌫", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "=", ""];
  var h = "";
  keys.forEach(function (k) {
    if (!k) { h += "<span></span>"; return; }
    var cl = "÷×−+".indexOf(k) >= 0 ? "o" : k === "=" ? "eq2" : k === "C" ? "c" : "";
    h += '<button type="button" class="' + cl + '" data-c="' + k + '">' + k + "</button>";
  });
  var grid = document.getElementById("cg");
  if (grid) {
    grid.innerHTML = h;
    grid.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) calcPress(b.getAttribute("data-c")); });
  }
  var tog = document.getElementById("calctog");
  if (tog) tog.onclick = function () { var p = document.getElementById("calc"); p.hidden = !p.hidden; updCalc(); };
})();

/* ---------- pantalla de inicio ---------- */
function home() {
  leave(); cur = null;
  var names = Object.keys(db.players).map(function (k) { return db.players[k]; });
  var h = '<div class="card center pop"><div class="mascot">🦉</div><h1>Nacho<span>Math</span></h1>' +
    '<p class="sub">Practica cálculo y prepara el razonamiento numérico de EPSO jugando</p>';
  if (names.length) {
    h += '<h2>¿Quién juega?</h2><div class="players" style="justify-content:center">';
    names.sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (p) {
      h += '<button data-p="' + esc(pk(p.name)) + '">🙂 ' + esc(p.name) + " · Nivel " + p.level + "</button>";
    });
    h += '</div><p class="small">o escribe un nombre nuevo</p>';
  } else h += "<h2>¡Hola! ¿Cómo te llamas?</h2>";
  h += '<div class="row" style="max-width:460px;margin:10px auto"><input id="nm" type="text" maxlength="20" placeholder="Tu nombre" autocomplete="off"><button class="big" id="ok">¡Jugar!</button></div>' +
    '<div id="err" class="small" style="color:var(--bad);min-height:18px"></div>' +
    '<div class="row" style="justify-content:center;margin-top:8px"><button class="sec" id="exp">💾 Exportar progreso</button><button class="sec" id="imp">📂 Importar progreso</button></div>' +
    '<p class="small">Tu progreso se guarda en este navegador. Para llevarlo a otro dispositivo, expórtalo e impórtalo.</p></div>';
  app.innerHTML = h;
  var inp = document.getElementById("nm");
  inp.focus();
  function go() {
    var n = inp.value.trim();
    if (!n) { document.getElementById("err").textContent = "Escribe tu nombre para empezar."; return; }
    var k = pk(n);
    if (!db.players[k]) db.players[k] = newPlayer(n);
    login(k);
  }
  document.getElementById("ok").onclick = go;
  inp.onkeydown = function (e) { if (e.key === "Enter") go(); };
  document.getElementById("exp").onclick = exportData;
  document.getElementById("imp").onclick = function () { importData(home); };
  Array.prototype.forEach.call(app.querySelectorAll("[data-p]"), function (b) { b.onclick = function () { login(b.getAttribute("data-p")); }; });
}
function login(k) { cur = db.players[k]; db.last = k; save(); menu(); }

function levelDesc(L) {
  var m = MAXV[L - 1], d = String(m).length;
  return "Nivel " + L + ": números de hasta " + m + " (" + d + (d === 1 ? " dígito" : " dígitos") + ").";
}

/* ---------- menú principal ---------- */
function menu() {
  leave();
  var p = cur, ep = p.epso;
  var h = '<div class="card pop"><div class="top"><div class="row"><span class="mascot" style="font-size:48px">🦉</span><div><h2 style="margin:0">¡Hola, ' + esc(p.name) + '!</h2><div class="small">Nacho te acompaña en cada reto</div></div></div>' +
    '<div class="row"><span class="pill">⭐ Nivel ' + p.level + "/" + MAXLEVEL + '</span><span class="pill">🎓 EPSO ' + ep.level + "/" + EPSO_MAX + '</span><span class="pill">🏅 ' + p.score + " pts</span></div></div>" +
    '<h2>🎮 Operaciones básicas</h2><p class="sub">' + levelDesc(p.level) + "</p>" +
    '<div class="ops"><button class="mix" data-o="mix"><span class="e">🎲</span>Mixto</button>';
  OPKEYS.forEach(function (k) { h += '<button data-o="' + k + '"><span class="e">' + OPS[k].e + "</span>" + OPS[k].name + "</button>"; });
  h += "</div>";
  if (p.mistakes.length) h += '<button class="sec" id="rev">🔁 Repasar mis errores (' + p.mistakes.length + ")</button>";
  h += '<p class="small">Cada ronda tiene ' + ROUND + " preguntas y " + LIVES + " vidas. Si terminas la ronda sin perder las 3 vidas, subes de nivel.</p>" +
    '<hr class="sep"><h2>🎓 Preparación EPSO · razonamiento numérico</h2>' +
    '<p class="sub">Porcentajes, tablas, gráficos, proporciones, medias… con 4 opciones de respuesta, como en el examen.</p>' +
    '<div class="row"><button class="big orange" id="sim">⏱ Simulacro (10 preguntas · 20 min)</button><button class="big" id="ep">🧠 Entrenar por tipos</button></div>' +
    '<hr class="sep"><div class="row"><button class="sec" id="st">📊 Mis resultados</button><button class="sec" id="snd">' + (db.sound ? "🔊 Sonido: sí" : "🔇 Sonido: no") + '</button>' +
    '<button class="sec" id="exp">💾 Exportar</button><button class="sec" id="imp">📂 Importar</button><button class="sec" id="sw">👥 Cambiar jugador</button></div></div>';
  app.innerHTML = h;
  Array.prototype.forEach.call(app.querySelectorAll("[data-o]"), function (b) { b.onclick = function () { startRound(b.getAttribute("data-o")); }; });
  var rv = document.getElementById("rev"); if (rv) rv.onclick = function () { startRound("review"); };
  document.getElementById("sim").onclick = function () { epsoStart("sim", "mix"); };
  document.getElementById("ep").onclick = epsoHub;
  document.getElementById("st").onclick = stats;
  document.getElementById("sw").onclick = home;
  document.getElementById("exp").onclick = exportData;
  document.getElementById("imp").onclick = function () { importData(function () { cur = db.players[pk(cur.name)] || cur; menu(); }); };
  document.getElementById("snd").onclick = function () { db.sound = !db.sound; save(); menu(); };
}

/* =====================================================
   OPERACIONES BÁSICAS
   ===================================================== */
function genQ(op, L) {
  var i = L - 1, a, b, ans, t;
  if (op === "add" || op === "sub") {
    var mx = MAXV[i], lo = Math.max(1, Math.floor(mx / 10));
    a = rnd(lo, mx); b = rnd(lo, mx);
    if (op === "sub" && b > a) { t = a; a = b; b = t; }
    ans = op === "add" ? a + b : a - b;
  } else if (op === "mul") {
    a = rnd(2, MULA[i]); b = rnd(2, MULB[i]);
    if (Math.random() < .5) { t = a; a = b; b = t; }
    ans = a * b;
  } else {
    var bm = Math.min(DIVB[i], Math.floor(DIVD[i] / 2));
    b = rnd(2, Math.max(2, bm));
    var q = rnd(2, Math.max(2, Math.floor(DIVD[i] / b)));
    a = b * q; ans = q;
  }
  return { op: op, a: a, b: b, ans: ans };
}
var MSG_OK = ["¡Genial!", "¡Muy bien!", "¡Eso es!", "¡Crack!", "¡Perfecto!", "¡Imparable!"];
var MSG_BAD = ["¡Casi! Sigue intentándolo", "No pasa nada, ¡aprendemos!", "¡Ánimo, tú puedes!", "Mira la respuesta y a por la siguiente"];

function sameQ(x, y) { return x.op === y.op && x.a === y.a && x.b === y.b; }
function addMistake(q) {
  if (cur.mistakes.some(function (m) { return sameQ(m, q); })) return;
  cur.mistakes.push({ op: q.op, a: q.a, b: q.b, ans: q.ans });
  if (cur.mistakes.length > 40) cur.mistakes.shift();
}
function delMistake(q) { cur.mistakes = cur.mistakes.filter(function (m) { return !sameQ(m, q); }); }

function startRound(mode) {
  leave();
  var qs = [], i;
  if (mode === "review") {
    qs = shuffle(cur.mistakes).slice(0, ROUND).map(function (m) { return { op: m.op, a: m.a, b: m.b, ans: m.ans, rev: true }; });
    while (qs.length < ROUND) qs.push(genQ(OPKEYS[rnd(0, 3)], cur.level));
    qs = shuffle(qs);
  } else {
    for (i = 0; i < ROUND; i++) {
      var op = mode === "mix" ? OPKEYS[rnd(0, 3)] : mode, q, tries = 0;
      do { q = genQ(op, cur.level); tries++; } while (qs.length && sameQ(qs[qs.length - 1], q) && tries < 10);
      qs.push(q);
    }
  }
  g = { mode: mode, qs: qs, i: 0, lives: LIVES, streak: 0, correct: 0, pts: 0, mist: [], input: "", lock: false, wait: false, t0: Date.now(), maxStreak: 0 };
  drawGame(mode === "review" ? "Repaso de errores: ¡esta vez sí!" : "Nacho dice: ¡concéntrate y a por ello!");
}
function hearts(n) { var s = ""; for (var i = 0; i < LIVES; i++) s += i < n ? "❤️" : "🖤"; return s; }
function drawGame(msg, cls) {
  var q = g.qs[g.i];
  var h = '<div class="card"><div class="top"><div class="row"><span class="pill">⭐ Nivel ' + cur.level + '</span><span class="pill">' + (g.mode === "review" ? "🔁 Repaso" : OPS[q.op].e + " " + OPS[q.op].name) + "</span></div>" +
    '<div class="hearts">' + hearts(g.lives) + "</div>" +
    '<div class="row"><span class="pill">🔥 Racha ' + g.streak + '</span><span class="pill">🏅 ' + g.pts + "</span></div></div>" +
    '<div class="small">Pregunta ' + (g.i + 1) + " de " + ROUND + '</div><div class="bar"><i style="width:' + (g.i / ROUND * 100) + '%"></i></div>' +
    '<div class="q">' + q.a + " " + OPS[q.op].sym + " " + q.b + " = ?</div>" +
    '<div class="ans ' + (cls || "") + '" id="ans">' + (g.input === "" ? "&nbsp;" : g.input) + "</div>" +
    '<div class="msg" id="msg">' + esc(msg || "") + "</div>" + '<div class="pad">';
  [7, 8, 9, 4, 5, 6, 1, 2, 3].forEach(function (n) { h += '<button data-n="' + n + '">' + n + "</button>"; });
  h += '<button class="del" data-a="del">⌫</button><button data-n="0">0</button><button class="go" data-a="go">✔</button></div>' +
    '<div class="row" style="justify-content:center;margin-top:14px"><button class="sec" id="quit">Salir de la ronda</button></div></div>';
  app.innerHTML = h;
  g.t0 = Date.now();
  Array.prototype.forEach.call(app.querySelectorAll("[data-n]"), function (b) { b.onclick = function () { press(b.getAttribute("data-n")); }; });
  app.querySelector("[data-a=del]").onclick = back;
  app.querySelector("[data-a=go]").onclick = submit;
  document.getElementById("quit").onclick = function () { if (confirm("¿Salir de la ronda? Se perderá este intento.")) menu(); };
}
function setAns() { var a = document.getElementById("ans"); if (a) a.innerHTML = g.input === "" ? "&nbsp;" : g.input; }
function press(d) { if (!g || g.lock) return; if (g.wait) { next(); return; } if (g.input.length < 9) { g.input += d; setAns(); } }
function back() { if (!g || g.lock || g.wait) return; g.input = g.input.slice(0, -1); setAns(); }
function submit() {
  if (!g || g.lock) return;
  if (g.wait) { next(); return; }
  if (g.input === "") return;
  var q = g.qs[g.i], val = parseInt(g.input, 10), secs = (Date.now() - g.t0) / 1000;
  var ok = val === q.ans, o = cur.ops[q.op];
  var ans = document.getElementById("ans"), msg = document.getElementById("msg");
  if (ok) {
    g.correct++; g.streak++; if (g.streak > g.maxStreak) g.maxStreak = g.streak;
    var pts = 10 + Math.min(g.streak, 5) * 2 + (secs < 5 ? 5 : 0);
    g.pts += pts; cur.score += pts; cur.correct++; o[0]++;
    if (g.streak > cur.bestStreak) cur.bestStreak = g.streak;
    delMistake(q);
    ans.className = "ans ok";
    msg.textContent = MSG_OK[rnd(0, MSG_OK.length - 1)] + " +" + pts + " pts" + (g.streak >= 3 ? " 🔥 x" + g.streak : "");
    sOk(); g.lock = true; save();
    setTimeout(next, 850);
  } else {
    g.lives--; g.streak = 0; cur.wrong++; o[1]++;
    g.mist.push({ q: q, val: val }); addMistake(q);
    ans.className = "ans bad";
    msg.innerHTML = esc(MSG_BAD[rnd(0, MSG_BAD.length - 1)]) + "<br>La respuesta era <b>" + q.ans + '</b>. <span class="small">(pulsa Enter para seguir)</span>';
    var hs = document.querySelector(".hearts"); if (hs) hs.textContent = hearts(g.lives);
    sBad(); g.wait = true; save();
    var go = app.querySelector("[data-a=go]"); if (go) go.textContent = "➡";
  }
}
function next() {
  if (!g) return;
  g.lock = false; g.wait = false; g.input = "";
  if (g.lives <= 0) { endRound(false); return; }
  g.i++;
  if (g.i >= ROUND) { endRound(true); return; }
  drawGame("");
}

var BADGES = [
  ["first", "🎮", "Primera partida", function (p) { return p.rounds >= 1; }],
  ["win1", "🏁", "Primer nivel superado", function (p) { return p.wins >= 1; }],
  ["s5", "🔥", "Racha de 5", function (p) { return p.bestStreak >= 5; }],
  ["s10", "🚀", "Racha de 10", function (p) { return p.bestStreak >= 10; }],
  ["perf", "💯", "Ronda perfecta", function (p) { return p.flagPerfect; }],
  ["c100", "🎯", "100 aciertos", function (p) { return p.correct >= 100; }],
  ["c500", "🏹", "500 aciertos", function (p) { return p.correct >= 500; }],
  ["l5", "⭐", "Nivel 5", function (p) { return p.level >= 5; }],
  ["l10", "🌟", "Nivel 10", function (p) { return p.level >= 10; }],
  ["all", "🧩", "Todoterreno (20 aciertos en cada operación)", function (p) { return OPKEYS.every(function (k) { return p.ops[k][0] >= 20; }); }],
  ["max", "👑", "Maestro de NachoMath", function (p) { return p.flagMaster; }],
  ["rev", "🔁", "Repaso de errores completado", function (p) { return p.flagReview; }],
  ["e1", "🎓", "Primer entrenamiento EPSO", function (p) { return p.epso.rounds >= 1; }],
  ["sim1", "⏱️", "Primer simulacro EPSO", function (p) { return p.epso.sims.length >= 1; }],
  ["sim7", "🏛️", "Simulacro con 7 o más aciertos", function (p) { return p.epso.sims.some(function (s) { return s.c >= 7; }); }],
  ["sim10", "🥇", "Simulacro perfecto 10/10", function (p) { return p.epso.sims.some(function (s) { return s.c >= 10; }); }],
  ["e100", "🧠", "100 aciertos EPSO", function (p) { return p.epso.correct >= 100; }],
  ["eL5", "🎖️", "Nivel EPSO máximo", function (p) { return p.epso.level >= EPSO_MAX; }],
  ["eAll", "🗂️", "10 aciertos en cada tipo EPSO", function (p) { return EPSO.types.every(function (t) { return (p.epso.types[t.id] || [0])[0] >= 10; }); }]
];
function checkBadges() {
  var news = [];
  BADGES.forEach(function (b) {
    if (cur.badges.indexOf(b[0]) < 0 && b[3](cur)) { cur.badges.push(b[0]); news.push(b); }
  });
  return news;
}
function badgesHTML(news) {
  if (!news.length) return "";
  var h = '<h2>🎖️ ¡Nuevas insignias!</h2><div class="badges" style="justify-content:center">';
  news.forEach(function (b) { h += '<div class="badge">' + b[1] + " " + esc(b[2]) + "</div>"; });
  return h + "</div>";
}

function endRound(passedLives) {
  var review = g.mode === "review";
  var pass = passedLives && g.correct >= 8;
  var perfect = passedLives && g.correct === ROUND;
  var levelUp = false, master = false;
  cur.rounds++;
  if (perfect) cur.flagPerfect = true;
  if (pass) {
    cur.wins++;
    if (review) cur.flagReview = true;
    else if (cur.level < MAXLEVEL) { cur.level++; levelUp = true; }
    else { cur.flagMaster = true; master = true; }
    cur.score += 50 + (perfect ? 50 : 0);
  }
  var news = checkBadges();
  save();
  var h = '<div class="card center pop"><div class="mascot">' + (pass ? "🥳" : "🦉") + "</div>";
  if (pass) {
    sWin(); confetti(60);
    h += "<h1>" + (review ? "¡Repaso completado!" : levelUp ? "¡Subes de nivel!" : master ? "¡Eres un maestro!" : "¡Bien hecho!") + "</h1>" +
      '<p class="sub">' + (levelUp ? "Ahora estás en el nivel <b>" + cur.level + "</b>. " + levelDesc(cur.level) : review ? "Los errores acertados se han quitado de tu lista." : "Has completado el último nivel. ¡Sigue practicando!") + "</p>";
  } else {
    sLose();
    h += "<h1>" + (passedLives ? "¡Casi lo logras!" : "Te quedaste sin vidas") + '</h1><p class="sub">Para subir de nivel tienes que terminar la ronda sin perder las 3 vidas. ¡Inténtalo otra vez!</p>';
  }
  h += '<div class="stat"><div><b>' + g.correct + "/" + Math.min(ROUND, g.i + (g.lives > 0 ? 0 : 1)) + "</b>aciertos</div><div><b>" + g.pts + "</b>puntos</div><div><b>" + g.maxStreak + "</b>mejor racha</div><div><b>" + cur.score + "</b>total</div></div>";
  h += badgesHTML(news);
  if (g.mist.length) {
    h += '<h2 style="margin-top:14px">Para repasar</h2><div class="errs" style="text-align:left">';
    g.mist.forEach(function (m) { h += "<div>" + m.q.a + " " + OPS[m.q.op].sym + " " + m.q.b + " = <b>" + m.q.ans + '</b> <span class="small">(pusiste ' + (isNaN(m.val) ? "—" : m.val) + ")</span></div>"; });
    h += "</div>";
  }
  h += '<div class="row" style="justify-content:center;margin-top:14px"><button class="big" id="again">' + (pass && !review ? "Siguiente reto" : "Reintentar") + '</button><button class="sec" id="mn">Menú</button></div></div>';
  var mode = g.mode;
  if (mode === "review" && !cur.mistakes.length) mode = "mix";
  app.innerHTML = h;
  g = null;
  document.getElementById("again").onclick = function () { startRound(mode); };
  document.getElementById("mn").onclick = menu;
}

/* =====================================================
   EPSO · RAZONAMIENTO NUMÉRICO
   ===================================================== */
function accOf(arr) { var t = arr[0] + arr[1]; return t ? Math.round(arr[0] / t * 100) : 0; }
function weakType(p) {
  var best = null, bacc = 101;
  EPSO.types.forEach(function (t) {
    var a = p.epso.types[t.id];
    if (a && a[0] + a[1] >= 3) { var ac = accOf(a); if (ac < bacc) { bacc = ac; best = t; } }
  });
  return best && bacc < 80 ? best : null;
}

function epsoHub() {
  leave();
  var p = cur, ep = p.epso, wk = weakType(p);
  var h = '<div class="card pop"><div class="top"><div><h2 style="margin:0">🎓 Entrenamiento EPSO</h2><div class="small">Razonamiento numérico · nivel EPSO ' + ep.level + "/" + EPSO_MAX + '</div></div><button class="sec" id="bk">← Volver</button></div>' +
    '<div class="info">La prueba de razonamiento numérico de EPSO suele constar de <b>10 preguntas en 20 minutos</b>, con <b>4 opciones</b> de respuesta y datos en tablas y gráficos, y normalmente se permite calculadora. El simulacro reproduce ese formato. Consulta siempre la convocatoria oficial para ver las condiciones vigentes.</div>' +
    '<div class="row"><button class="big orange" id="sim">⏱ Simulacro (10 preguntas · 20 min)</button><button class="big" id="mixb">🎲 Entrenamiento mixto</button></div>';
  if (wk) h += '<div class="tip">💡 Tu punto débil ahora mismo: ' + wk.e + " " + esc(wk.name) + " (" + accOf(ep.types[wk.id]) + "% de aciertos). ¡Dale un repaso!</div>";
  h += '<h2 style="margin-top:18px">Entrenar por tipos</h2><div class="ops">';
  EPSO.types.forEach(function (t) {
    var a = ep.types[t.id];
    h += '<button data-t="' + t.id + '"><span class="e">' + t.e + "</span>" + esc(t.name) + "<small>" + (a && a[0] + a[1] ? accOf(a) + "% · " + a[0] + "/" + (a[0] + a[1]) : "sin practicar") + "</small></button>";
  });
  h += '</div><p class="small">Cada entrenamiento tiene 10 preguntas con explicación paso a paso. Con 8 aciertos o más subes de nivel EPSO (los datos y los cálculos se vuelven más exigentes).</p></div>';
  app.innerHTML = h;
  document.getElementById("bk").onclick = menu;
  document.getElementById("sim").onclick = function () { epsoStart("sim", "mix"); };
  document.getElementById("mixb").onclick = function () { epsoStart("train", "mix"); };
  Array.prototype.forEach.call(app.querySelectorAll("[data-t]"), function (b) { b.onclick = function () { epsoStart("train", b.getAttribute("data-t")); }; });
}

function genSet(mode, type, d) {
  var ids = EPSO.types.map(function (t) { return t.id; }), list = [], i;
  function one(arr) { return arr[rnd(0, arr.length - 1)]; }
  if (mode === "sim") {
    list = shuffle(["table", "chart", "table", "chart", one(["pct", "change"]), one(["reverse", "compound"]), one(["ratio", "convert"]), one(["avg", "speed"]), "compound", one(ids)]);
  } else if (type === "mix") list = shuffle(ids);
  else for (i = 0; i < ROUND; i++) list.push(type);
  var qs = [], seen = {};
  list.forEach(function (id) {
    var q, t = 0;
    do { q = EPSO.make(id, d); t++; } while (seen[q.prompt + q.data] && t < 12);
    seen[q.prompt + q.data] = 1; qs.push(q);
  });
  return qs;
}

function epsoStart(mode, type) {
  leave();
  var d = mode === "sim" ? Math.max(3, cur.epso.level) : cur.epso.level;
  E = { mode: mode, type: type, d: d, qs: genSet(mode, type, d), i: 0, ans: [], correct: 0, pts: 0, streak: 0, maxStreak: 0, picked: null, locked: false, t0: Date.now(), start: Date.now(), end: Date.now() + SIM_SECS * 1000 };
  if (mode === "sim") tmr = setInterval(tick, 500);
  showCalc(true);
  drawEpso();
}
function tick() {
  if (!E || E.mode !== "sim") { stopTimer(); return; }
  var left = Math.max(0, Math.round((E.end - Date.now()) / 1000));
  var tm = document.getElementById("tm");
  if (tm) { tm.textContent = "⏱ " + clock(left); tm.classList.toggle("low", left <= 60); }
  if (left <= 0) finishEpso();
}
function drawEpso() {
  var q = E.qs[E.i], t = EPSO.byId[q.type], sim = E.mode === "sim", n = E.qs.length;
  var left = Math.max(0, Math.round((E.end - Date.now()) / 1000));
  var h = '<div class="card"><div class="top"><div class="row"><span class="pill">' + (sim ? "⏱ Simulacro" : "🎓 Entrenamiento") + "</span>" + (sim ? "" : '<span class="pill">' + t.e + " " + esc(t.name) + "</span>") + "</div>" +
    (sim ? '<span class="pill timer' + (left <= 60 ? " low" : "") + '" id="tm">⏱ ' + clock(left) + "</span>" : '<span class="pill">🔥 Racha ' + E.streak + "</span>") +
    '<span class="pill">🏅 ' + E.pts + "</span></div>" +
    '<div class="small">Pregunta ' + (E.i + 1) + " de " + n + '</div><div class="bar"><i style="width:' + (E.i / n * 100) + '%"></i></div>' +
    '<div class="eq">' + q.prompt + "</div>" + q.data + '<div id="opts">';
  q.options.forEach(function (o, k) { h += '<button class="opt" data-k="' + k + '"><b class="l">' + "ABCD".charAt(k) + "</b><span>" + o + "</span></button>"; });
  h += '</div><div id="fb"></div><div class="row" style="justify-content:space-between;margin-top:12px"><button class="sec" id="quit">Salir</button>' +
    '<button id="nx"' + (sim ? "" : " disabled") + ">" + (E.i === n - 1 ? "Terminar ✔" : "Siguiente →") + "</button></div>" +
    '<p class="small" style="margin-top:10px">Atajos: A–D o 1–4 para responder · Enter para continuar · 🧮 calculadora abajo a la derecha</p></div>';
  app.innerHTML = h;
  E.t0 = Date.now(); E.picked = null; E.locked = false;
  Array.prototype.forEach.call(app.querySelectorAll(".opt"), function (b) { b.onclick = function () { pickOpt(parseInt(b.getAttribute("data-k"), 10)); }; });
  document.getElementById("nx").onclick = nextE;
  document.getElementById("quit").onclick = function () { if (confirm("¿Salir? Se perderá este intento" + (E.mode === "sim" ? " de simulacro." : "."))) epsoHub(); };
}
function recQ(type, ok) {
  var ep = cur.epso;
  ep.types[type] = ep.types[type] || [0, 0];
  ep.types[type][ok ? 0 : 1]++;
  if (ok) ep.correct++; else ep.wrong++;
}
function pickOpt(k) {
  if (!E || E.locked) return;
  var q = E.qs[E.i];
  if (k >= q.options.length) return;
  var btns = app.querySelectorAll(".opt");
  if (E.mode === "sim") {
    E.picked = k;
    Array.prototype.forEach.call(btns, function (b, i) { b.classList.toggle("sel", i === k); });
    return;
  }
  E.locked = true; E.ans[E.i] = k;
  var secs = (Date.now() - E.t0) / 1000, ok = k === q.correct, msg;
  if (ok) {
    E.correct++; E.streak++; if (E.streak > E.maxStreak) E.maxStreak = E.streak;
    if (E.streak > cur.epso.bestStreak) cur.epso.bestStreak = E.streak;
    var pts = 10 + Math.min(E.streak, 5) * 2 + (secs < 45 ? 5 : 0);
    E.pts += pts; cur.score += pts; sOk();
    msg = "✅ ¡Correcto! +" + pts + " pts" + (E.streak >= 3 ? " 🔥 x" + E.streak : "");
  } else {
    E.streak = 0; sBad();
    msg = "❌ La respuesta correcta es la " + "ABCD".charAt(q.correct) + ": " + q.answerText;
  }
  recQ(q.type, ok); save();
  Array.prototype.forEach.call(btns, function (b, i) {
    b.disabled = true;
    if (i === q.correct) b.classList.add("ok"); else if (i === k) b.classList.add("bad");
  });
  document.getElementById("fb").innerHTML = '<div class="msg">' + msg + '</div><div class="expl"><b>Explicación.</b> ' + q.explain + "</div>";
  document.getElementById("nx").disabled = false;
}
function nextE() {
  if (!E) return;
  if (E.mode === "train" && !E.locked) return;
  if (E.mode === "sim") E.ans[E.i] = E.picked === null ? -1 : E.picked;
  E.i++;
  if (E.i >= E.qs.length) { finishEpso(); return; }
  drawEpso();
}
function qReview(q, i, sel) {
  var ok = sel === q.correct, t = EPSO.byId[q.type];
  var h = '<details class="rev' + (ok ? "" : " badq") + '"><summary>' + (ok ? "✅" : "❌") + " Pregunta " + (i + 1) + " · " + t.e + " " + esc(t.name) + "</summary>" +
    '<div class="eq">' + q.prompt + "</div>" + q.data;
  q.options.forEach(function (o, k) {
    var c = k === q.correct ? " ok" : (k === sel ? " bad" : "");
    h += '<div class="opt static' + c + '"><b class="l">' + "ABCD".charAt(k) + "</b><span>" + o + (k === sel && k !== q.correct ? " ← tu respuesta" : "") + (sel === -1 && k === q.correct ? " ← sin responder" : "") + "</span></div>";
  });
  return h + '<div class="expl"><b>Explicación.</b> ' + q.explain + "</div></details>";
}
function finishEpso() {
  if (!E) return;
  var e = E; stopTimer(); showCalc(false);
  var ep = cur.epso, n = e.qs.length, sim = e.mode === "sim", i, secs = Math.min(SIM_SECS, Math.round((Date.now() - e.start) / 1000));
  if (sim) {
    if (e.ans[e.i] === undefined && e.i < n) e.ans[e.i] = e.picked === null ? -1 : e.picked;
    e.correct = 0;
    for (i = 0; i < n; i++) {
      if (e.ans[i] === undefined) e.ans[i] = -1;
      var ok = e.ans[i] === e.qs[i].correct;
      if (ok) e.correct++;
      recQ(e.qs[i].type, ok);
    }
    cur.score += e.correct * 15;
    ep.sims.push({ t: Date.now(), c: e.correct, n: n, secs: secs });
    if (ep.sims.length > 20) ep.sims.shift();
  }
  ep.rounds++;
  var pass = !sim && e.correct >= 8, levelUp = false;
  if (pass) { if (ep.level < EPSO_MAX) { ep.level++; levelUp = true; } cur.score += 50; }
  var news = checkBadges();
  save();
  var good = sim ? e.correct >= 7 : pass;
  if (good) { sWin(); confetti(50); } else sLose();
  var h = '<div class="card center pop"><div class="mascot">' + (good ? "🥳" : "🦉") + "</div>";
  if (sim) {
    var pc = e.correct / n;
    var band = pc >= .8 ? "¡Nivel excelente! Vas sobrado." : pc >= .6 ? "¡Buen nivel! Pule los errores y mejora la rapidez." : pc >= .4 ? "Vas por buen camino. Repasa los tipos donde fallaste." : "Necesitas más práctica: entrena por tipos y vuelve a intentarlo.";
    h += "<h1>Simulacro: " + e.correct + "/" + n + '</h1><p class="sub">' + band + "</p>";
    h += '<div class="stat"><div><b>' + e.correct + "/" + n + "</b>aciertos</div><div><b>" + clock(secs) + "</b>tiempo usado</div><div><b>" + Math.round(pc * 100) + "%</b>acierto</div><div><b>" + cur.score + "</b>puntos totales</div></div>";
  } else {
    h += "<h1>" + (pass ? (levelUp ? "¡Subes de nivel EPSO!" : "¡Muy bien!") : "¡Sigue entrenando!") + "</h1>" +
      '<p class="sub">' + (pass ? (levelUp ? "Pasas al nivel EPSO " + ep.level + ": datos y cálculos más exigentes." : "Has alcanzado el nivel EPSO máximo. ¡Practica el simulacro!") : "Con 8 aciertos o más subes de nivel. Revisa las explicaciones y repite.") + "</p>" +
      '<div class="stat"><div><b>' + e.correct + "/" + n + "</b>aciertos</div><div><b>" + e.pts + "</b>puntos</div><div><b>" + e.maxStreak + "</b>mejor racha</div><div><b>" + cur.score + "</b>total</div></div>";
  }
  h += badgesHTML(news);
  var wrongs = 0, rv = "";
  for (i = 0; i < n; i++) {
    var sel = e.ans[i] === undefined ? -1 : e.ans[i];
    if (sim || sel !== e.qs[i].correct) { rv += qReview(e.qs[i], i, sel); if (sel !== e.qs[i].correct) wrongs++; }
  }
  if (rv) h += '<h2 style="margin-top:16px">' + (sim ? "Revisión del simulacro" : "Para repasar (" + wrongs + ")") + '</h2><div style="text-align:left">' + rv + "</div>";
  h += '<div class="row" style="justify-content:center;margin-top:14px"><button class="big" id="again">' + (sim ? "Nuevo simulacro" : "Otra ronda") + '</button><button class="sec" id="hub">Tipos EPSO</button><button class="sec" id="mn">Menú</button></div></div>';
  var mode = e.mode, type = e.type;
  E = null;
  app.innerHTML = h;
  document.getElementById("again").onclick = function () { epsoStart(mode, type); };
  document.getElementById("hub").onclick = epsoHub;
  document.getElementById("mn").onclick = menu;
}

/* =====================================================
   RESULTADOS
   ===================================================== */
function stats() {
  leave();
  var p = cur, ep = p.epso;
  var tot = p.correct + p.wrong, acc = tot ? Math.round(p.correct / tot * 100) : 0;
  var h = '<div class="card pop"><div class="top"><h2 style="margin:0">📊 Resultados de ' + esc(p.name) + '</h2><button class="sec" id="bk">← Volver</button></div>' +
    '<h2>🎮 Operaciones básicas</h2>' +
    '<div class="stat"><div><b>' + p.level + "</b>nivel</div><div><b>" + p.score + "</b>puntos</div><div><b>" + p.correct + "</b>aciertos</div><div><b>" + p.wrong + "</b>errores</div><div><b>" + acc + "%</b>precisión</div><div><b>" + p.bestStreak + "</b>mejor racha</div><div><b>" + p.rounds + "</b>rondas</div></div>";
  OPKEYS.forEach(function (k) {
    var c = p.ops[k][0], w = p.ops[k][1], t = c + w, pc = t ? Math.round(c / t * 100) : 0;
    h += '<div class="opbar"><span class="l">' + OPS[k].e + " " + OPS[k].name + '</span><div class="bar"><i style="width:' + pc + '%"></i></div><span style="width:110px" class="small">' + pc + "% (" + c + "/" + t + ")</span></div>";
  });
  var et = ep.correct + ep.wrong, eacc = et ? Math.round(ep.correct / et * 100) : 0;
  h += '<hr class="sep"><h2>🎓 EPSO · razonamiento numérico</h2>' +
    '<div class="stat"><div><b>' + ep.level + "/" + EPSO_MAX + "</b>nivel EPSO</div><div><b>" + ep.correct + "</b>aciertos</div><div><b>" + ep.wrong + "</b>errores</div><div><b>" + eacc + "%</b>precisión</div><div><b>" + ep.bestStreak + "</b>mejor racha</div><div><b>" + ep.rounds + "</b>sesiones</div></div>";
  EPSO.types.forEach(function (t) {
    var a = ep.types[t.id] || [0, 0], tt = a[0] + a[1], pc = tt ? Math.round(a[0] / tt * 100) : 0;
    h += '<div class="opbar"><span class="l wide">' + t.e + " " + esc(t.name) + '</span><div class="bar"><i style="width:' + pc + '%"></i></div><span style="width:110px" class="small">' + pc + "% (" + a[0] + "/" + tt + ")</span></div>";
  });
  var wk = weakType(p);
  if (wk) h += '<div class="tip">💡 Punto débil: ' + wk.e + " " + esc(wk.name) + ". Entrénalo desde «Entrenar por tipos».</div>";
  h += '<h2 style="margin-top:16px">Simulacros</h2>';
  if (ep.sims.length) {
    h += '<div class="errs" style="background:#f6f4ff">';
    ep.sims.slice().reverse().slice(0, 8).forEach(function (s) {
      h += "<div>" + new Date(s.t).toLocaleDateString("es-ES") + " · <b>" + s.c + "/" + s.n + "</b> · " + clock(s.secs) + "</div>";
    });
    h += "</div>";
  } else h += '<p class="small">Todavía no has hecho ningún simulacro.</p>';
  h += '<h2 style="margin-top:16px">Insignias</h2><div class="badges">';
  BADGES.forEach(function (b) {
    var on = p.badges.indexOf(b[0]) >= 0;
    h += '<div class="badge' + (on ? "" : " off") + '">' + b[1] + " " + esc(b[2]) + "</div>";
  });
  h += '</div><div class="row" style="margin-top:18px"><button class="warn" id="rs">Reiniciar mi progreso</button></div></div>';
  app.innerHTML = h;
  document.getElementById("bk").onclick = menu;
  document.getElementById("rs").onclick = function () {
    if (confirm("¿Seguro que quieres borrar todo el progreso de " + p.name + "? No se puede deshacer.")) {
      db.players[pk(p.name)] = newPlayer(p.name); cur = db.players[pk(p.name)]; save(); menu();
    }
  };
}

/* ---------- teclado ---------- */
document.addEventListener("keydown", function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (E) {
    var map = { a: 0, b: 1, c: 2, d: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
    var k = map[String(e.key).toLowerCase()];
    if (k !== undefined) { pickOpt(k); e.preventDefault(); }
    else if (e.key === "Enter") { nextE(); e.preventDefault(); }
    return;
  }
  if (!g) return;
  if (e.key >= "0" && e.key <= "9" && e.key.length === 1) { press(e.key); e.preventDefault(); }
  else if (e.key === "Backspace") { back(); e.preventDefault(); }
  else if (e.key === "Enter") { submit(); e.preventDefault(); }
});

/* ---------- PWA ---------- */
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
  window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
}

/* ---------- arranque ---------- */
home();

})();

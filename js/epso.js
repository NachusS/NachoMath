/* NachoMath · generador de preguntas estilo EPSO (razonamiento numérico) */
(function () {
"use strict";

function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function pick(a) { return a[rnd(0, a.length - 1)]; }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function r(n, dec) { var m = Math.pow(10, dec || 0); return Math.round(n * m) / m; }
function fmt(n, dec) {
  dec = dec || 0;
  var v = r(n, dec), neg = v < 0, s = Math.abs(v).toFixed(dec), p = s.split(".");
  p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  var out = p[0];
  if (p[1]) { var dd = p[1].replace(/0+$/, ""); if (dd) out += "," + dd; }
  return (neg ? "−" : "") + out;
}
function B(x) { return "<b>" + x + "</b>"; }
function until(fn) { for (var i = 0; i < 400; i++) { var x = fn(); if (x) return x; } return null; }
function sum(a) { return a.reduce(function (s, x) { return s + x; }, 0); }
function partition(n, total, step, minUnits) {
  var units = total / step, v = [], i;
  for (i = 0; i < n; i++) v.push(minUnits);
  var left = units - n * minUnits;
  while (left-- > 0) v[rnd(0, n - 1)]++;
  return v.map(function (u) { return u * step; });
}
function listNames(a) { return a.length === 1 ? a[0] : a.slice(0, -1).join(", ") + " y " + a[a.length - 1]; }

/* ---------- opciones A-D ---------- */
function build(q) {
  var dec = q.dec || 0, pre = q.pre || "", suf = q.suf || "";
  var c = r(q.answer, dec), seen = {}, list = [c], unit = Math.pow(10, -dec), t = 0;
  seen[c] = 1;
  (q.wrong || []).forEach(function (w) {
    w = r(w, dec);
    if (isFinite(w) && w > 0 && !seen[w] && list.length < 4) { seen[w] = 1; list.push(w); }
  });
  while (list.length < 4) {
    t++;
    var w;
    if (t <= 24) w = r(c * pick([0.5, 0.75, 0.8, 0.9, 1.1, 1.2, 1.25, 1.5, 2]), dec);
    else w = r(c + (t - 24) * unit * (t % 2 ? 1 : -1), dec);
    if (isFinite(w) && w > 0 && !seen[w]) { seen[w] = 1; list.push(w); }
  }
  list = shuffle(list);
  return {
    prompt: q.prompt, data: q.data || "", explain: q.explain || "",
    options: list.map(function (v) { return pre + fmt(v, dec) + suf; }),
    correct: list.indexOf(c),
    answerText: pre + fmt(c, dec) + suf
  };
}

/* ---------- porcentajes ---------- */
function gPct(d) {
  var k = rnd(0, 3);
  var p = pick(d < 3 ? [10, 20, 25, 50, 5] : [5, 10, 15, 20, 25, 30, 35, 40, 45, 60, 75, 80]);
  var n = rnd(2, d < 3 ? 15 : 40) * 20 * (d >= 4 ? pick([1, 5]) : 1);
  var a, part;
  if (k === 0) {
    a = n * p / 100;
    return { prompt: "El presupuesto anual de un servicio es de " + B(fmt(n) + " €") + ". Si el " + B(p + "%") + " se destina a formación, ¿cuántos euros son?",
      answer: a, suf: " €", wrong: [n * p / 10, n * (100 - p) / 100, n / p],
      explain: "El " + p + "% de " + fmt(n) + " = " + fmt(n) + " × " + p + " ÷ 100 = " + fmt(a) + " €." };
  }
  if (k === 1) {
    part = n * p / 100;
    return { prompt: "En una unidad trabajan " + B(fmt(n)) + " personas y " + B(fmt(part)) + " de ellas tienen más de 10 años de antigüedad. ¿Qué porcentaje representan?",
      answer: p, suf: "%", wrong: [100 - p, p + 5, p + 10],
      explain: "Porcentaje = parte ÷ total × 100 = " + fmt(part) + " ÷ " + fmt(n) + " × 100 = " + p + "%." };
  }
  if (k === 2) {
    a = n * (100 + p) / 100;
    return { prompt: "Un artículo cuesta " + B(fmt(n) + " €") + ". Tras una subida del " + B(p + "%") + ", ¿cuál es su nuevo precio?",
      answer: a, suf: " €", wrong: [n * (100 - p) / 100, n + p, n * p / 100],
      explain: "Nuevo precio = " + fmt(n) + " × (1 + " + p + "/100) = " + fmt(n) + " × " + fmt(1 + p / 100, 2) + " = " + fmt(a) + " €." };
  }
  a = n * (100 - p) / 100;
  return { prompt: "Una licencia de software cuesta " + B(fmt(n) + " €") + ". Con un descuento del " + B(p + "%") + ", ¿cuánto hay que pagar?",
    answer: a, suf: " €", wrong: [n * (100 + p) / 100, n - p, n * p / 100],
    explain: "Precio con descuento = " + fmt(n) + " × (1 − " + p + "/100) = " + fmt(n) + " × " + fmt(1 - p / 100, 2) + " = " + fmt(a) + " €." };
}

/* ---------- variación porcentual ---------- */
function gChange(d) {
  var p = pick(d < 3 ? [10, 20, 25, 50] : [5, 10, 15, 20, 25, 30, 40, 50, 60, 75]);
  var A = rnd(3, 40) * 20, up = rnd(0, 1) === 1;
  var Bv = up ? A * (100 + p) / 100 : A * (100 - p) / 100;
  var ctx = pick(["Las exportaciones de un país", "Las solicitudes recibidas por una agencia", "Los visitantes de un museo"]);
  var unit = pick(["miles", "millones", "unidades"]);
  var diff = Math.abs(Bv - A);
  return { prompt: ctx + " pasaron de " + B(fmt(A)) + " a " + B(fmt(Bv)) + " (" + unit + "). ¿En qué porcentaje " + (up ? "aumentaron" : "disminuyeron") + "?",
    answer: p, suf: "%", dec: 1, wrong: [diff / Bv * 100, diff, p + 10],
    explain: "Variación = (final − inicial) ÷ inicial × 100 = (" + fmt(Bv) + " − " + fmt(A) + ") ÷ " + fmt(A) + " × 100 = " + (up ? "+" : "−") + p + "%. El error típico es dividir entre el valor final." };
}

/* ---------- porcentaje inverso ---------- */
function gReverse(d) {
  var p = pick([10, 20, 25, 30, 40, 50]), O = rnd(3, 40) * 20, up = d >= 2 && rnd(0, 1) === 1, Bv;
  if (!up) {
    Bv = O * (100 - p) / 100;
    return { prompt: "Tras un descuento del " + B(p + "%") + ", un equipo informático cuesta " + B(fmt(Bv) + " €") + ". ¿Cuál era su precio original?",
      answer: O, suf: " €", wrong: [Bv * (100 + p) / 100, Bv + p, Bv * 100 / (100 + p)],
      explain: "El precio final es el " + (100 - p) + "% del original, así que original = " + fmt(Bv) + " ÷ " + fmt(1 - p / 100, 2) + " = " + fmt(O) + " €. No se puede sumar el " + p + "% al precio rebajado." };
  }
  Bv = O * (100 + p) / 100;
  return { prompt: "El alquiler de una sala subió un " + B(p + "%") + " y ahora cuesta " + B(fmt(Bv) + " €") + ". ¿Cuánto costaba antes de la subida?",
    answer: O, suf: " €", wrong: [Bv * (100 - p) / 100, Bv - p, Bv * (100 - p) / 100 + p],
    explain: "El precio actual es el " + (100 + p) + "% del anterior: anterior = " + fmt(Bv) + " ÷ " + fmt(1 + p / 100, 2) + " = " + fmt(O) + " €." };
}

/* ---------- proporciones y reparto ---------- */
function gRatio(d) {
  var names = ["Ana", "Luis", "Marta"];
  var sets = d < 3 ? [[1, 2], [2, 3], [3, 5], [1, 3], [2, 5], [3, 4]] : [[1, 2, 3], [2, 3, 5], [1, 3, 4], [2, 2, 3], [3, 4, 5], [1, 1, 2]];
  var parts = pick(sets), s = sum(parts), k = rnd(3, 40) * (d >= 3 ? 10 : 5), T = k * s;
  var who = names.slice(0, parts.length), ratio = parts.join(":"), i = rnd(0, parts.length - 1), j;
  if (d < 2 || rnd(0, 2) < 2) {
    return { prompt: "Se reparten " + B(fmt(T) + " €") + " entre " + listNames(who) + " en proporción " + B(ratio) + ". ¿Cuánto recibe " + B(who[i]) + "?",
      answer: k * parts[i], suf: " €", wrong: [T / parts.length, k, k * (parts[i] + 1)],
      explain: "Total de partes = " + parts.join(" + ") + " = " + s + ". Cada parte vale " + fmt(T) + " ÷ " + s + " = " + fmt(k) + " €. " + who[i] + " recibe " + parts[i] + " × " + fmt(k) + " = " + fmt(k * parts[i]) + " €." };
  }
  do { j = rnd(0, parts.length - 1); } while (parts[j] === parts[i]);
  return { prompt: "Un premio se reparte entre " + listNames(who) + " en proporción " + B(ratio) + ". Si " + B(who[i]) + " recibe " + B(fmt(k * parts[i]) + " €") + ", ¿cuánto recibe " + B(who[j]) + "?",
    answer: k * parts[j], suf: " €", wrong: [k * parts[i], k * parts[j] + k, k * parts[i] * parts[j]],
    explain: "Si " + who[i] + " tiene " + parts[i] + " partes = " + fmt(k * parts[i]) + " €, cada parte vale " + fmt(k) + " €. " + who[j] + " tiene " + parts[j] + " partes: " + parts[j] + " × " + fmt(k) + " = " + fmt(k * parts[j]) + " €." };
}

/* ---------- conversiones y divisas ---------- */
function gConvert(d) {
  var rates = [["coronas danesas (DKK)", 7.5], ["zlotys polacos (PLN)", 4.5], ["coronas suecas (SEK)", 11], ["libras esterlinas (GBP)", 0.85], ["dólares (USD)", 1.2], ["francos suizos (CHF)", 0.95]];
  var rt = pick(rates), E = rnd(2, 40) * 20, k = rnd(0, 2), N, v;
  if (k === 0) {
    return { prompt: "Tipo de cambio: 1 € = " + B(fmt(rt[1], 2)) + " " + rt[0].replace(/ \(.*\)/, "") + ". ¿Cuántas " + rt[0].replace(/ \(.*\)/, "") + " se obtienen por " + B(fmt(E) + " €") + "?",
      answer: E * rt[1], wrong: [E / rt[1], E + rt[1], E * rt[1] / 10],
      explain: "Se multiplica por el tipo de cambio: " + fmt(E) + " × " + fmt(rt[1], 2) + " = " + fmt(E * rt[1]) + "." };
  }
  if (k === 1) {
    N = E * rt[1];
    return { prompt: "Tipo de cambio: 1 € = " + B(fmt(rt[1], 2)) + " " + rt[0].replace(/ \(.*\)/, "") + ". Un viaje cuesta " + B(fmt(N) + " " + rt[0].replace(/ \(.*\)/, "")) + ". ¿Cuántos euros son?",
      answer: E, suf: " €", wrong: [N * rt[1], N / 10, N - rt[1] * 10],
      explain: "Para volver a euros se divide por el tipo de cambio: " + fmt(N) + " ÷ " + fmt(rt[1], 2) + " = " + fmt(E) + " €." };
  }
  v = pick([54, 72, 90, 108, 126, 144, 162]);
  return { prompt: "Un vehículo circula a " + B(v + " km/h") + ". ¿A cuántos metros por segundo equivale?",
    answer: v / 3.6, dec: 1, suf: " m/s", wrong: [v * 3.6, v / 6, v / 10],
    explain: "1 km/h = 1000 m ÷ 3600 s = 1/3,6 m/s. Por tanto " + v + " ÷ 3,6 = " + fmt(v / 3.6, 1) + " m/s." };
}

/* ---------- velocidad y ritmos ---------- */
function gSpeed(d) {
  var k = rnd(0, d >= 3 ? 3 : (d >= 2 ? 2 : 1)), v, t, dist;
  if (k === 0) {
    v = pick([60, 72, 84, 90, 96, 120]); t = pick([10, 20, 30, 40, 50, 70, 80]); dist = v * t / 60;
    return { prompt: "Un tren circula a una velocidad media de " + B(v + " km/h") + " durante " + B(t + " minutos") + ". ¿Cuántos kilómetros recorre?",
      answer: dist, suf: " km", wrong: [v * t, v * t / 100, v / t],
      explain: "Distancia = velocidad × tiempo. " + t + " min = " + fmt(t / 60, 2) + " h, así que " + v + " × " + t + " ÷ 60 = " + fmt(dist) + " km." };
  }
  if (k === 1) {
    v = pick([60, 72, 84, 90, 96, 120]); t = pick([10, 20, 30, 40, 50, 70, 80]); dist = v * t / 60;
    return { prompt: "Un autobús debe recorrer " + B(fmt(dist) + " km") + " a una velocidad constante de " + B(v + " km/h") + ". ¿Cuántos minutos tarda?",
      answer: t, suf: " min", wrong: [dist / v, t + 10, t * 2],
      explain: "Tiempo = distancia ÷ velocidad = " + fmt(dist) + " ÷ " + v + " h = " + fmt(dist / v, 3) + " h = " + t + " minutos (× 60)." };
  }
  if (k === 2) {
    var pair = pick([[60, 40], [30, 60], [60, 90], [50, 75], [20, 30], [80, 120], [45, 90], [40, 60]]);
    var hm = 2 * pair[0] * pair[1] / (pair[0] + pair[1]);
    return { prompt: "Un mensajero hace el trayecto de ida a " + B(pair[0] + " km/h") + " y el de vuelta, por el mismo camino, a " + B(pair[1] + " km/h") + ". ¿Cuál es su velocidad media en el trayecto completo?",
      answer: hm, dec: 1, suf: " km/h", wrong: [(pair[0] + pair[1]) / 2, pair[0] + pair[1], hm + 5],
      explain: "Con distancias iguales la media no es aritmética. Tomando una distancia D: tiempo total = D/" + pair[0] + " + D/" + pair[1] + ". Velocidad media = 2D ÷ tiempo = 2·" + pair[0] + "·" + pair[1] + " ÷ (" + pair[0] + " + " + pair[1] + ") = " + fmt(hm, 1) + " km/h." };
  }
  var ppm = rnd(4, 20), m0 = pick([5, 10, 15]), T = pick([30, 45, 60, 75, 90, 105, 120]);
  var hh = Math.floor(T / 60), mm = T % 60;
  var tt = (hh ? hh + " h " : "") + (mm ? mm + " min" : "");
  return { prompt: "Una impresora produce " + B(fmt(ppm * m0) + " páginas") + " en " + B(m0 + " minutos") + ". Al mismo ritmo, ¿cuántas páginas produce en " + B(tt.trim()) + "?",
    answer: ppm * T, wrong: [ppm * m0 * (T / 60), ppm * m0 * T / 10, ppm * (T + m0)],
    explain: "Ritmo = " + fmt(ppm * m0) + " ÷ " + m0 + " = " + ppm + " páginas/min. En " + T + " minutos: " + ppm + " × " + T + " = " + fmt(ppm * T) + " páginas." };
}

/* ---------- medias ---------- */
function gAvg(d) {
  var k = rnd(0, d >= 3 ? 2 : 1), n, m, devs, nums, i, last;
  if (k === 2) {
    var w = until(function () {
      var n1 = rnd(2, 8), n2 = rnd(2, 8), a1 = rnd(20, 60), a2 = rnd(20, 60);
      if (n1 === n2 || a1 === a2 || (n1 * a1 + n2 * a2) % (n1 + n2) !== 0) return null;
      return [n1, n2, a1, a2];
    }) || [3, 2, 30, 20];
    var avg = (w[0] * w[2] + w[1] * w[3]) / (w[0] + w[1]);
    return { prompt: "En el grupo A hay " + B(w[0]) + " funcionarios con una edad media de " + B(w[2] + " años") + ", y en el grupo B hay " + B(w[1]) + " con una media de " + B(w[3] + " años") + ". ¿Cuál es la edad media de los dos grupos juntos?",
      answer: avg, suf: " años", dec: 1, wrong: [(w[2] + w[3]) / 2, avg + 2, avg - 2],
      explain: "Media ponderada = (" + w[0] + " × " + w[2] + " + " + w[1] + " × " + w[3] + ") ÷ (" + w[0] + " + " + w[1] + ") = " + fmt(w[0] * w[2] + w[1] * w[3]) + " ÷ " + (w[0] + w[1]) + " = " + fmt(avg, 1) + ". No vale promediar las dos medias." };
  }
  n = rnd(4, 6); m = rnd(20, 200); devs = []; nums = [];
  var tot = 0;
  for (i = 0; i < n - 1; i++) { var dv = rnd(-15, 15); devs.push(dv); tot += dv; }
  devs.push(-tot);
  for (i = 0; i < n; i++) nums.push(Math.max(1, m + devs[i]));
  // recalcula la media real por si algún valor se recortó
  var s = sum(nums), mean = s / n;
  if (k === 0) {
    return { prompt: "Un servicio recibió estas consultas en " + n + " semanas: " + B(nums.map(function (x) { return fmt(x); }).join(", ")) + ". ¿Cuál es la media semanal? (redondea a un decimal)",
      answer: mean, dec: 1, wrong: [mean + rnd(1, 4), mean - rnd(1, 4), Math.max.apply(null, nums)],
      explain: "Media = suma ÷ número de datos = " + fmt(s) + " ÷ " + n + " = " + fmt(mean, 1) + "." };
  }
  last = nums[n - 1];
  var known = nums.slice(0, n - 1);
  var mI = Math.round(mean);
  var lastFix = mI * n - sum(known);
  if (lastFix < 1) { mI = Math.ceil((sum(known) + 1) / n); lastFix = mI * n - sum(known); }
  return { prompt: "La media de " + B(n) + " cifras de ventas es " + B(fmt(mI)) + ". Si " + (n - 1) + " de ellas son " + B(known.map(function (x) { return fmt(x); }).join(", ")) + ", ¿cuál es la cifra que falta?",
    answer: lastFix, wrong: [mI, sum(known) / (n - 1), lastFix + mI - Math.round(sum(known) / (n - 1))],
    explain: "Suma total = media × n = " + fmt(mI) + " × " + n + " = " + fmt(mI * n) + ". Falta: " + fmt(mI * n) + " − " + fmt(sum(known)) + " = " + fmt(lastFix) + "." };
}

/* ---------- tablas ---------- */
var THEMES = [
  { rows: ["Francia", "Alemania", "Italia", "España", "Polonia", "Bélgica", "Irlanda", "Portugal"], title: "Gasto en I+D", unit: "millones de €" },
  { rows: ["Dirección A", "Dirección B", "Dirección C", "Dirección D", "Dirección E", "Dirección F"], title: "Expedientes tramitados", unit: "unidades" },
  { rows: ["Oficina Madrid", "Oficina Bruselas", "Oficina Roma", "Oficina París", "Oficina Viena", "Oficina Praga"], title: "Visitantes recibidos", unit: "miles" }
];
function tableHTML(title, unit, cols, names, vals) {
  var h = '<div class="dtw"><table class="dt"><caption>' + title + " <span>(" + unit + ")</span></caption><thead><tr><th></th>" +
    cols.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr></thead><tbody>";
  names.forEach(function (n, i) {
    h += "<tr><th>" + n + "</th>" + vals[i].map(function (x) { return "<td>" + fmt(x) + "</td>"; }).join("") + "</tr>";
  });
  return h + "</tbody></table></div>";
}
function gTable(d) {
  var th = pick(THEMES), nr = d >= 4 ? 5 : 4, ny = d >= 4 ? 4 : 3, y0 = rnd(2016, 2021), i, c;
  var names = shuffle(th.rows).slice(0, nr), years = [];
  for (i = 0; i < ny; i++) years.push(y0 + i);
  var v = [];
  for (i = 0; i < nr; i++) {
    var base = rnd(6, 60) * 10, row = [];
    for (c = 0; c < ny; c++) row.push(Math.max(10, base + rnd(-3, 8) * 10 * c));
    v.push(row);
  }
  var k = rnd(0, 4), yi = rnd(0, ny - 1), ri = rnd(0, nr - 1), rj = (ri + rnd(1, nr - 1)) % nr;
  var q, col, tot, a, b;
  if (k === 0) {
    col = v.map(function (row) { return row[yi]; }); tot = sum(col);
    var other = sum(v.map(function (row) { return row[(yi + 1) % ny]; }));
    q = { prompt: "Según la tabla, ¿cuál es el total de " + B(th.title.toLowerCase()) + " en " + B(years[yi]) + " sumando todas las filas?",
      answer: tot, wrong: [other, tot - v[ri][yi], tot + v[rj][yi]],
      explain: "Se suman los valores de la columna " + years[yi] + ": " + col.map(function (x) { return fmt(x); }).join(" + ") + " = " + fmt(tot) + "." };
  } else if (k === 1) {
    a = v[ri][yi]; b = v[rj][yi];
    if (a === b) { a += 10; v[ri][yi] = a; }
    var oy = (yi + 1) % ny;
    q = { prompt: "En " + B(years[yi]) + ", ¿cuál es la diferencia entre el valor de " + B(names[ri]) + " y el de " + B(names[rj]) + "?",
      answer: Math.abs(a - b), wrong: [a + b, Math.abs(v[ri][oy] - v[rj][oy]), Math.max(a, b)],
      explain: "Se restan los dos valores de " + years[yi] + ": " + fmt(Math.max(a, b)) + " − " + fmt(Math.min(a, b)) + " = " + fmt(Math.abs(a - b)) + "." };
  } else if (k === 2) {
    var v0 = rnd(3, 30) * 20, p = pick([10, 20, 25, 30, 40, 50]), v1 = v0 * (100 + p) / 100;
    v[ri][0] = v0; v[ri][ny - 1] = v1;
    q = { prompt: "¿En qué porcentaje creció el valor de " + B(names[ri]) + " entre " + B(years[0]) + " y " + B(years[ny - 1]) + "?",
      answer: p, suf: "%", dec: 1, wrong: [(v1 - v0) / v1 * 100, v1 - v0, p + 5],
      explain: "Crecimiento = (" + fmt(v1) + " − " + fmt(v0) + ") ÷ " + fmt(v0) + " × 100 = " + p + "%." };
  } else if (k === 3) {
    var T = pick([200, 400, 500]);
    col = partition(nr, T, T / 20, 2);
    for (i = 0; i < nr; i++) v[i][yi] = col[i];
    var sh = col[ri] * 100 / T;
    q = { prompt: "¿Qué porcentaje del total de " + B(years[yi]) + " (suma de todas las filas) representa " + B(names[ri]) + "?",
      answer: sh, suf: "%", dec: 1, wrong: [100 - sh, sh + 5, sh * 2],
      explain: "Total de " + years[yi] + " = " + fmt(T) + ". Porcentaje = " + fmt(col[ri]) + " ÷ " + fmt(T) + " × 100 = " + fmt(sh, 1) + "%." };
  } else {
    var m = rnd(20, 90) * 10, devs = [], t0 = 0;
    for (c = 0; c < ny - 1; c++) { var dv = rnd(-4, 6) * 10; devs.push(dv); t0 += dv; }
    devs.push(-t0);
    for (c = 0; c < ny; c++) v[ri][c] = m + devs[c];
    q = { prompt: "¿Cuál es el valor medio anual de " + B(names[ri]) + " en el periodo " + B(years[0] + "–" + years[ny - 1]) + "?",
      answer: m, wrong: [m + 10, v[ri][ny - 1], (v[ri][0] + v[ri][ny - 1]) / 2 + 5],
      explain: "Media = (" + v[ri].map(function (x) { return fmt(x); }).join(" + ") + ") ÷ " + ny + " = " + fmt(m * ny) + " ÷ " + ny + " = " + fmt(m) + "." };
  }
  q.data = tableHTML(th.title, th.unit, years, names, v);
  return q;
}

/* ---------- gráficos de barras ---------- */
function barSVG(title, unit, cats, vals) {
  var W = 520, H = 270, L = 48, R = 16, T = 40, Bt = 36, mx = Math.max.apply(null, vals);
  var p = Math.pow(10, Math.floor(Math.log(mx) / Math.LN10)), qq = p / 2, top = Math.ceil(mx * 1.05 / (4 * qq)) * 4 * qq;
  var pw = W - L - R, ph = H - T - Bt, n = vals.length, slot = pw / n, bw = slot * 0.6, i;
  var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="chart" role="img" aria-label="' + title + '">';
  s += '<text x="' + (W / 2) + '" y="22" text-anchor="middle" class="ct">' + title + " (" + unit + ")</text>";
  for (i = 0; i <= 4; i++) {
    var y = T + ph - ph * i / 4;
    s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" class="gl"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end" class="gt">' + fmt(top * i / 4) + "</text>";
  }
  var cols = ["#7c4dff", "#1c6bd1", "#ff9f1c", "#1fbf6b", "#ff4b91", "#13a8b8"];
  for (i = 0; i < n; i++) {
    var h = ph * vals[i] / top, x = L + slot * i + (slot - bw) / 2, yy = T + ph - h;
    s += '<rect x="' + x + '" y="' + yy + '" width="' + bw + '" height="' + h + '" rx="5" fill="' + cols[i % cols.length] + '"/>';
    s += '<text x="' + (x + bw / 2) + '" y="' + (yy - 5) + '" text-anchor="middle" class="vl">' + fmt(vals[i]) + "</text>";
    s += '<text x="' + (x + bw / 2) + '" y="' + (H - 14) + '" text-anchor="middle" class="xt">' + cats[i] + "</text>";
  }
  return s + "</svg>";
}
function gChart(d) {
  var themes = [
    { t: "Pedidos por trimestre", u: "unidades", c: ["T1", "T2", "T3", "T4", "T5", "T6"] },
    { t: "Visitas web por mes", u: "miles", c: ["Ene", "Feb", "Mar", "Abr", "May", "Jun"] },
    { t: "Proyectos aprobados por año", u: "proyectos", c: ["2018", "2019", "2020", "2021", "2022", "2023"] },
    { t: "Gasto por departamento", u: "miles de €", c: ["RR.HH.", "TI", "Legal", "Finanzas", "Prensa", "Logística"] }
  ];
  var th = pick(themes), n = d >= 4 ? 6 : 5, cats = th.c.slice(0, n), vals, i;
  vals = until(function () {
    var a = [];
    for (var z = 0; z < n; z++) a.push(rnd(3, 20) * 10);
    var seen = {}, ok = true;
    a.forEach(function (x) { if (seen[x]) ok = false; seen[x] = 1; });
    return ok ? a : null;
  }) || [30, 50, 70, 90, 110, 130].slice(0, n);
  var k = rnd(0, 4), q, ia = rnd(0, n - 1), ib = (ia + rnd(1, n - 1)) % n;
  if (k === 0) {
    var mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
    q = { prompt: "¿Cuál es la diferencia entre el valor más alto y el más bajo del gráfico?",
      answer: mx - mn, wrong: [mx + mn, mx, (mx - mn) / 2],
      explain: "Valor más alto " + fmt(mx) + " − valor más bajo " + fmt(mn) + " = " + fmt(mx - mn) + "." };
  } else if (k === 1) {
    q = { prompt: "¿Cuánto suman juntos los valores de " + B(cats[ia]) + " y " + B(cats[ib]) + "?",
      answer: vals[ia] + vals[ib], wrong: [Math.abs(vals[ia] - vals[ib]), sum(vals), vals[ia] + vals[ib] + 10],
      explain: fmt(vals[ia]) + " + " + fmt(vals[ib]) + " = " + fmt(vals[ia] + vals[ib]) + "." };
  } else if (k === 2) {
    var tot = pick([200, 400]);
    vals = partition(n, tot, tot / 20, 2);
    var sh = vals[ia] * 100 / tot;
    q = { prompt: "¿Qué porcentaje del total del gráfico representa " + B(cats[ia]) + "?",
      answer: sh, suf: "%", dec: 1, wrong: [100 - sh, sh + 5, sh * 2],
      explain: "Total = " + vals.map(function (x) { return fmt(x); }).join(" + ") + " = " + fmt(tot) + ". " + fmt(vals[ia]) + " ÷ " + fmt(tot) + " × 100 = " + fmt(sh, 1) + "%." };
  } else if (k === 3) {
    var i0 = rnd(0, n - 2), v0 = rnd(3, 12) * 20, p = pick([10, 20, 25, 50]), v1 = v0 * (100 + p) / 100;
    vals[i0] = v0; vals[i0 + 1] = v1;
    q = { prompt: "¿En qué porcentaje aumentó el valor entre " + B(cats[i0]) + " y " + B(cats[i0 + 1]) + "?",
      answer: p, suf: "%", dec: 1, wrong: [(v1 - v0) / v1 * 100, v1 - v0, p + 5],
      explain: "(" + fmt(v1) + " − " + fmt(v0) + ") ÷ " + fmt(v0) + " × 100 = " + p + "%." };
  } else {
    var s0 = sum(vals), rem = s0 % n;
    vals[n - 1] += (n - rem) % n;
    var avg = sum(vals) / n;
    q = { prompt: "¿Cuál es el valor medio de todas las barras del gráfico?",
      answer: avg, wrong: [avg + 10, Math.max.apply(null, vals) / 2, avg - 10],
      explain: "Media = " + vals.map(function (x) { return fmt(x); }).join(" + ") + " = " + fmt(sum(vals)) + "; ÷ " + n + " = " + fmt(avg) + "." };
  }
  q.data = barSVG(th.t, th.u, cats, vals);
  return q;
}

/* ---------- problemas combinados ---------- */
function gCompound(d) {
  var pool = d < 2 ? [0, 3] : d < 3 ? [0, 1, 3] : [0, 1, 2, 3];
  var k = pick(pool);
  if (k === 0) {
    var b = until(function () {
      var S = rnd(10, 40) * 100, p = pick([20, 25, 30, 40]), q = pick([10, 20, 25, 50]);
      var rent = S * p / 100, rest = S - rent, food = rest * q / 100;
      return (Number.isInteger(rent) && Number.isInteger(food)) ? [S, p, q, rent, rest, food] : null;
    }) || [2000, 30, 20, 600, 1400, 280];
    return { prompt: "Un funcionario cobra " + B(fmt(b[0]) + " €") + " al mes. Destina el " + B(b[1] + "%") + " al alquiler y el " + B(b[2] + "%") + " <u>del resto</u> a alimentación. ¿Cuánto dinero le queda?",
      answer: b[4] - b[5], suf: " €", wrong: [b[0] * (100 - b[1] - b[2]) / 100, b[4], b[0] - b[3] - b[5] + b[5] * 0 + b[2]],
      explain: "Alquiler = " + fmt(b[3]) + " €, resto = " + fmt(b[4]) + " €. Alimentación = " + b[2] + "% de " + fmt(b[4]) + " = " + fmt(b[5]) + " €. Queda " + fmt(b[4]) + " − " + fmt(b[5]) + " = " + fmt(b[4] - b[5]) + " €. Los porcentajes no se suman porque el segundo se aplica sobre el resto." };
  }
  if (k === 1) {
    var P = rnd(1, 10) * 200, up = pick([10, 20, 25, 50]), dn = pick([10, 20, 25, 50]);
    var fin = P * (100 + up) * (100 - dn) / 10000;
    return { prompt: "El precio de un producto, " + B(fmt(P) + " €") + ", sube un " + B(up + "%") + " y después se rebaja un " + B(dn + "%") + ". ¿Cuál es el precio final?",
      answer: fin, suf: " €", wrong: [P * (100 + up - dn) / 100, P, P * (100 - dn) / 100 + up],
      explain: "Primero: " + fmt(P) + " × " + fmt(1 + up / 100, 2) + " = " + fmt(P * (100 + up) / 100) + " €. Después: × " + fmt(1 - dn / 100, 2) + " = " + fmt(fin) + " €. Subir y bajar el mismo % no devuelve al precio inicial." };
  }
  if (k === 2) {
    var yrs = d >= 4 && rnd(0, 1) ? 3 : 2, C, rate;
    if (yrs === 3) { C = rnd(1, 9) * 1000; rate = 10; } else { C = rnd(1, 20) * 100; rate = pick([10, 20]); }
    var fv = C * Math.pow(1 + rate / 100, yrs);
    return { prompt: "Se invierten " + B(fmt(C) + " €") + " con un interés <u>compuesto</u> del " + B(rate + "%") + " anual. ¿Cuánto dinero habrá al cabo de " + B(yrs + " años") + "?",
      answer: fv, suf: " €", wrong: [C * (1 + yrs * rate / 100), C * (1 + rate / 100), fv + C * rate / 100],
      explain: "Capital final = " + fmt(C) + " × " + fmt(1 + rate / 100, 2) + "^" + yrs + " = " + fmt(fv) + " €. Con interés simple serían " + fmt(C * (1 + yrs * rate / 100)) + " €." };
  }
  var N = rnd(1, 20) * 5, units = rnd(2, 12), iva = 20, tot = N * units * (100 + iva) / 100;
  return { prompt: "Un lote de " + B(units) + " artículos cuesta " + B(fmt(N) + " €") + " cada uno sin IVA. Con un IVA del " + B(iva + "%") + ", ¿cuál es el coste total del lote?",
    answer: tot, suf: " €", wrong: [N * units + iva, N * units, N * (100 + iva) / 100],
    explain: "Base = " + units + " × " + fmt(N) + " = " + fmt(N * units) + " €. Con IVA: " + fmt(N * units) + " × 1,20 = " + fmt(tot) + " €." };
}

/* ---------- registro ---------- */
var TYPES = [
  { id: "pct", name: "Porcentajes", e: "％", f: gPct },
  { id: "change", name: "Variación porcentual", e: "📈", f: gChange },
  { id: "reverse", name: "Porcentaje inverso", e: "↩️", f: gReverse },
  { id: "ratio", name: "Proporciones y reparto", e: "⚖️", f: gRatio },
  { id: "convert", name: "Conversiones y divisas", e: "💱", f: gConvert },
  { id: "speed", name: "Velocidad y ritmos", e: "🚆", f: gSpeed },
  { id: "avg", name: "Medias", e: "📐", f: gAvg },
  { id: "table", name: "Tablas de datos", e: "📋", f: gTable },
  { id: "chart", name: "Gráficos de barras", e: "📊", f: gChart },
  { id: "compound", name: "Problemas combinados", e: "🧩", f: gCompound }
];
var byId = {};
TYPES.forEach(function (t) { byId[t.id] = t; });

window.EPSO = {
  types: TYPES.map(function (t) { return { id: t.id, name: t.name, e: t.e }; }),
  byId: byId,
  fmt: fmt,
  make: function (id, d) {
    d = Math.max(1, Math.min(5, d || 1));
    var q = build(byId[id].f(d));
    q.type = id;
    return q;
  }
};
})();

// ===== CHATA, PYČO! – společný skript =====

// Mobilní menu
document.addEventListener("click", function (e) {
  var t = e.target.closest(".nav-toggle");
  if (t) document.querySelector(".nav").classList.toggle("open");
});

// ---------- Odpočet (jen na úvodní stránce) ----------
(function () {
  var box = document.getElementById("countdown");
  if (!box) return;

  var nameEl = document.getElementById("event-name");
  var dateEl = document.getElementById("event-date");
  var DNY = ["neděle", "pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota"];

  function pad(n) { return n < 10 ? "0" + n : "" + n; }

  // Přečte datum.txt: řádek s datem (např. "14.5.2027 15:00") a volitelně řádek s názvem akce.
  // Pořadí řádků nevadí, řádky začínající # se ignorují.
  var DATE_RE = /(\d{1,2})\s*\.\s*(\d{1,2})\s*\.\s*(\d{4}|\d{2})(?!\d)(?:\s*(?:v|,)?\s*(\d{1,2})\s*[:.]\s*(\d{2}))?/;

  function fail(msg) {
    dateEl.textContent = "Termín se ještě vaří…";
    box.innerHTML = "";
    if (window.console) console.warn("Odpočet: " + msg);
  }

  if (location.protocol === "file:") {
    fail("Stránka je otevřená přímo ze souboru – prohlížeč nedovolí načíst datum.txt. Otevři ji přes chatapyco.cz.");
    return;
  }

  fetch("datum.txt?v=" + Date.now(), { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("datum.txt nenalezen (" + r.status + ")"); return r.text(); })
    .then(function (txt) {
      var lines = txt.replace(/^﻿/, "").split(/\r?\n/).map(function (l) { return l.trim(); })
        .filter(function (l) { return l && l.charAt(0) !== "#"; });
      var m = null, name = "";
      lines.forEach(function (l) {
        var mm = l.match(DATE_RE);
        if (mm && !m) m = mm;
        else if (!mm && !name) name = l;
      });
      if (!m) throw new Error("v datum.txt není datum ve tvaru 14.5.2027 15:00");
      var year = +m[3] < 100 ? 2000 + +m[3] : +m[3];
      var target = new Date(year, +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0));
      start(name, target);
    })
    .catch(function (e) { fail(e.message); });

  function start(name, target) {
    nameEl.textContent = name;
    nameEl.hidden = !name;
    dateEl.textContent = DNY[target.getDay()] + " " + target.getDate() + ". " + (target.getMonth() + 1) + ". " +
      target.getFullYear() + " v " + target.getHours() + ":" + pad(target.getMinutes());

    box.innerHTML =
      '<div class="unit"><span class="num" data-u="d">0</span><span class="lbl">dní</span></div>' +
      '<div class="unit"><span class="num" data-u="h">00</span><span class="lbl">hodin</span></div>' +
      '<div class="unit"><span class="num" data-u="m">00</span><span class="lbl">minut</span></div>' +
      '<div class="unit"><span class="num" data-u="s">00</span><span class="lbl">sekund</span></div>';
    var el = {};
    box.querySelectorAll(".num").forEach(function (n) { el[n.dataset.u] = n; });

    function tick() {
      var diff = target - new Date();
      if (diff <= 0) {
        clearInterval(timer);
        box.innerHTML = '<div class="countdown-done">CHATA, PYČO! Už se jede!</div>';
        return;
      }
      var s = Math.floor(diff / 1000);
      el.d.textContent = Math.floor(s / 86400);
      el.h.textContent = pad(Math.floor(s % 86400 / 3600));
      el.m.textContent = pad(Math.floor(s % 3600 / 60));
      el.s.textContent = pad(s % 60);
    }
    var timer = setInterval(tick, 1000);
    tick();
  }
})();

// ---------- Lightbox pro galerie ----------
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll("a[data-lb]"));
  if (!links.length) return;

  var lb = document.createElement("div");
  lb.className = "lightbox";
  lb.innerHTML = '<img alt=""><button class="lb-close" aria-label="Zavřít">×</button>' +
    '<button class="lb-prev" aria-label="Předchozí">‹</button><button class="lb-next" aria-label="Další">›</button>' +
    '<div class="lb-count"></div>';
  document.body.appendChild(lb);
  var img = lb.querySelector("img"), count = lb.querySelector(".lb-count");
  var group = [], idx = 0;

  function show(i) {
    idx = (i + group.length) % group.length;
    img.src = group[idx].href;
    count.textContent = (idx + 1) + " / " + group.length;
  }
  function open(a) {
    group = links.filter(function (l) { return l.dataset.lb === a.dataset.lb; });
    show(group.indexOf(a));
    lb.classList.add("open");
  }
  function close() { lb.classList.remove("open"); img.src = ""; }

  links.forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); open(a); });
  });
  lb.addEventListener("click", function (e) {
    if (e.target.classList.contains("lb-prev")) show(idx - 1);
    else if (e.target.classList.contains("lb-next")) show(idx + 1);
    else if (e.target !== img) close();
  });
  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "ArrowRight") show(idx + 1);
  });
})();

// ---------- Kouř z komína (jen na úvodní stránce) ----------
(function () {
  var hero = document.querySelector(".hero");
  if (!hero || !window.requestAnimationFrame) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Poloha vrcholu komína ve fotce (podíl šířky a výšky obrázku) a poměr stran fotky
  var CHIMNEY_X = 0.497, CHIMNEY_Y = 0.212, IMG_RATIO = 2400 / 1800;

  var canvas = document.createElement("canvas");
  canvas.className = "smoke";
  canvas.setAttribute("aria-hidden", "true");
  hero.insertBefore(canvas, hero.firstChild);
  var ctx = canvas.getContext("2d");

  // Předkreslený měkký obláček
  var sprite = document.createElement("canvas");
  sprite.width = sprite.height = 128;
  var s = sprite.getContext("2d");
  var g = s.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(150,146,142,1)");
  g.addColorStop(0.45, "rgba(130,126,122,.5)");
  g.addColorStop(1, "rgba(115,112,108,0)");
  s.fillStyle = g;
  s.fillRect(0, 0, 128, 128);

  var W, H, dpr, cx, cy, scale, parts = [], last = 0, acc = 0;

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    // stejný výpočet jako background-size: cover; background-position podle style.css
    var iw, ih;
    if (W / H > IMG_RATIO) { iw = W; ih = W / IMG_RATIO; } else { ih = H; iw = H * IMG_RATIO; }
    cx = (W - iw) * 0.5 + iw * CHIMNEY_X;
    var off = 0; // o kolik je fotka posunutá nahoru
    if (window.matchMedia && matchMedia("(min-width: 900px) and (min-aspect-ratio: 5/4)").matches) {
      off = Math.min(0, Math.max(H - ih, 155 - ih * CHIMNEY_Y));
    }
    hero.style.backgroundPosition = "center " + off + "px";
    cy = off + ih * CHIMNEY_Y;
    scale = iw / 1600;
  }

  function spawn() {
    parts.push({
      x: cx + (Math.random() - 0.5) * 8 * scale,
      y: cy,
      vx: (Math.random() - 0.3) * 6 * scale,
      vy: -(22 + Math.random() * 14) * scale,
      r: (7 + Math.random() * 5) * scale,
      grow: (11 + Math.random() * 7) * scale,
      life: 0,
      max: 7 + Math.random() * 3,
      rot: Math.random() * 6.28,
      a: 0.34 + Math.random() * 0.1
    });
  }

  function step(dt, t) {
    acc += dt;
    while (acc > 0.13) { spawn(); acc -= 0.13; }
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life += dt;
      if (p.life > p.max) { parts.splice(i, 1); continue; }
      p.vx += 13 * scale * dt;            // vítr doprava, s výškou sílí
      p.vy *= 1 - 0.12 * dt;              // kouř se nahoře zpomaluje
      p.x += p.vx * dt + Math.sin(t / 900 + p.rot) * 4 * scale * dt;
      p.y += p.vy * dt;
      p.r += p.grow * dt;
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], k = p.life / p.max;
      ctx.globalAlpha = p.a * Math.min(1, k * 6) * (1 - k) * (1 - k);
      ctx.drawImage(sprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    ctx.globalAlpha = 1;
  }

  function frame(t) {
    var dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    step(dt, t);
    draw();
    requestAnimationFrame(frame);
  }

  function relayout() {
    var ox = cx, oy = cy, os = scale;
    layout();
    // posune rozjetý kouř spolu s komínem
    parts.forEach(function (p) {
      p.x = cx + (p.x - ox) * scale / os; p.y = cy + (p.y - oy) * scale / os;
      p.r *= scale / os; p.vx *= scale / os; p.vy *= scale / os; p.grow *= scale / os;
    });
  }

  layout();
  window.addEventListener("resize", relayout);
  // předehřátí: kouř je vidět hned po načtení, nezačíná od nuly
  for (var w = 0; w < 160; w++) step(0.05, w * 50);
  requestAnimationFrame(frame);
})();

// ---------- Hlavy místo písmene O v nápisu PYČO ----------
// Obrázky: img/hlavy/01.webp, 02.webp, … Při přidání další hlavy stačí zvýšit POCET.
(function () {
  var o = document.getElementById("o");
  if (!o) return;
  var POCET = 7, ZOBRAZIT = 1000, PAUZA_MIN = 2500, PAUZA_MAX = 6000;
  var img = document.createElement("img"), bag = [], prev = 0;
  img.alt = "";
  o.appendChild(img);

  // Zamíchaný balíček: vystřídají se všichni, než se někdo zopakuje
  function next() {
    if (!bag.length) {
      for (var i = 1; i <= POCET; i++) bag.push(i);
      for (var j = bag.length - 1; j > 0; j--) {
        var k = Math.floor(Math.random() * (j + 1)), t = bag[j]; bag[j] = bag[k]; bag[k] = t;
      }
      if (bag[bag.length - 1] === prev) bag.unshift(bag.pop());
    }
    return (prev = bag.pop());
  }

  function plan() {
    var ready = false, waited = false;
    function show() {
      if (!ready || !waited) return;
      o.classList.add("head-on");
      setTimeout(function () {
        o.classList.remove("head-on");
        setTimeout(plan, 250);
      }, ZOBRAZIT);
    }
    var n = next();
    img.onload = function () { ready = true; show(); };
    img.onerror = function () { setTimeout(plan, 3000); };
    img.src = "img/hlavy/" + (n < 10 ? "0" + n : n) + ".webp?v=8";
    setTimeout(function () { waited = true; show(); }, PAUZA_MIN + Math.random() * (PAUZA_MAX - PAUZA_MIN));
  }
  plan();
})();

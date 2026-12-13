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

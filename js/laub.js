// Jahreszeiten-Effekt im Hintergrund:
//   Herbst (Sep–Nov)  fallendes Laub        Winter (Dez–Feb)  Schneefall
//   Frühling (Mär–Mai) Blütenblätter        Sommer (Jun–Aug)  Pusteblumen-Samen
// Liegendes wird von Windstößen aufgewirbelt (automatisch oder per Klick auf eine freie Stelle).
// Aus bei "reduzierter Bewegung"; im Fußbereich abschaltbar. Vorschau: ?saison=winter|fruehling|sommer|herbst
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var KEY = 'saison-aus';
  var canvas, ctx, W, H, parts = [], running = false, last = 0, raf = 0;
  var wind = 0, pointerWind = 0, gusts = [], nextGust = 0, lastPointer = null;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pickSeason() {
    var q = new URLSearchParams(location.search).get('saison');
    if (q && /^(herbst|winter|fruehling|sommer)$/.test(q)) return q;
    var m = new Date().getMonth();
    return m >= 8 && m <= 10 ? 'herbst' : (m === 11 || m <= 1) ? 'winter' : m <= 4 ? 'fruehling' : 'sommer';
  }
  var SEASON = pickSeason();

  var KINDS = {
    herbst:    { count: [15, 28], fall: [0.35, 0.7], size: [8, 14], rest: true,
                 colors: ['#b9945c', '#c4843f', '#a35f36', '#8a5a35', '#7c8f4e', '#d0a85c'] },
    winter:    { count: [35, 70], fall: [0.35, 0.9], size: [2, 5], rest: true,
                 colors: ['#dbe5ec', '#e6edf2', '#f4f7f9'] },
    fruehling: { count: [16, 30], fall: [0.3, 0.6], size: [7, 11], rest: true,
                 colors: ['#eab4c4', '#f2c9d5', '#f7dbe3', '#e39fb4'] },
    sommer:    { count: [8, 14], fall: [-0.08, 0.12], size: [9, 13], rest: false,
                 colors: ['#ffffff'] }
  };
  var K = KINDS[SEASON];
  var FLUTTER = SEASON === 'herbst' || SEASON === 'fruehling';

  function resize() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function make(spread) {
    var p = {
      x: rand(-20, W + 20), y: spread ? rand(-H, H * 0.85) : rand(-80, -20),
      vx: 0, vy: rand(K.fall[0], K.fall[1]), base: 0, size: rand(K.size[0], K.size[1]),
      rot: rand(0, Math.PI * 2), vr: rand(-0.02, 0.02), flip: rand(0, Math.PI * 2), vf: rand(0.02, 0.05),
      sway: rand(0, Math.PI * 2), color: K.colors[(Math.random() * K.colors.length) | 0],
      resting: false, restT: 0, alpha: 1,
      lieRot: rand(-0.3, 0.3) + (Math.random() < .5 ? Math.PI / 2 : -Math.PI / 2)
    };
    p.base = p.vy;
    if (SEASON === 'sommer') { p.y = spread ? rand(0, H) : rand(H * 0.2, H * 0.9); p.x = spread ? rand(0, W) : -30; p.vx = rand(0.2, 0.5); }
    if (FLUTTER) {
      // Pendelmodell: Blatt gleitet schräg zur Seite, wird am Wendepunkt langsam, kippt und segelt zurück
      p.tumble = Math.random() < 0.18;                 // einige trudeln statt zu pendeln
      p.th = rand(0, Math.PI * 2);                     // Pendelphase
      p.om = rand(1.1, 2.0);                           // Pendelgeschwindigkeit (rad/s)
      p.amp = rand(16, 48) * (p.tumble ? 0.4 : 1);     // seitlicher Ausschlag (px)
      p.vb = rand(26, 46) * (p.tumble ? 1.5 : 1) * (12 / p.size); // Sinkgeschwindigkeit (px/s), große Blätter langsamer
      p.r0 = rand(-0.6, 0.6);                          // Grundneigung
      p.spin = rand(2.2, 4.5) * (Math.random() < .5 ? -1 : 1);
      p.dx = 0; p.up = 0; p.jit = rand(0, 100);
    }
    return p;
  }

  // Windstoß mit weichem An- und Abschwellen
  function gust(x, power) { gusts.push({ x: x, power: power, t: 0, dur: 2600 }); }

  function stepFlutter(p, i, dt, t) {
    var s = dt / 1000, ground = H - 4;
    var push = 0, lift = 0;
    gusts.forEach(function (g) {
      var env = Math.sin(Math.PI * Math.min(1, g.t / g.dur));
      var reach = Math.max(0, 1 - Math.abs(p.x - g.x) / (W * 0.9));
      var f = g.power * reach * env;
      if (f < 0.3) return;
      var dir = p.x >= g.x ? 1 : -1;
      push += dir * f; lift += f;
      if (p.resting && f > 2) { p.resting = false; p.alpha = 1; p.up = rand(70, 150) * Math.min(1.5, f / 5); p.th = rand(0, 6.28); }
    });
    if (p.resting) {
      p.restT += dt;
      p.rot += (p.lieRot - p.rot) * Math.min(1, s * 8);
      if (p.restT > 9000) p.alpha -= s * 0.6;
      if (p.alpha <= 0) parts[i] = make(false);
      return;
    }
    // Pendel leicht unregelmäßig, damit nicht alle gleich schwingen
    p.th += p.om * s * (0.85 + 0.3 * Math.sin(t / 1700 + p.jit));
    var c = Math.cos(p.th), sn = Math.sin(p.th);
    // Seitendrift folgt sanft dem Wind und den Böen
    var target = (wind * 40) + push * 26;
    p.dx += (target - p.dx) * Math.min(1, s * 1.4);
    p.up *= Math.pow(0.18, s);                         // Aufwind klingt ab
    var swing = p.tumble ? 0 : p.amp * p.om * c;       // Pendelgeschwindigkeit seitlich
    var sink = p.vb * (p.tumble ? 1 : 0.32 + 1.05 * c * c) - lift * 6 - p.up;
    p.x += (swing + p.dx) * s;
    p.y += sink * s;
    if (p.tumble) { p.rot += p.spin * s; p.sx = Math.abs(Math.cos(p.rot * 0.9)); }
    else { p.rot = p.r0 + 0.75 * sn; p.sx = 1 - 0.5 * sn * sn; }
    if (p.y >= ground - p.size * 0.3 && sink > 0) { p.y = ground - p.size * 0.3; p.resting = true; p.restT = 0; p.sx = 1; }
    if (p.x < -60 || p.x > W + 60 || p.y < -H || p.y > H + 40) parts[i] = make(false);
  }

  function step(dt) {
    var t = performance.now();
    if (t > nextGust) { gust(Math.random() < .5 ? -W * 0.2 : W * 1.2, rand(5, 8)); nextGust = t + rand(12000, 20000); }
    wind = (SEASON === 'sommer' ? 0.35 : 0) + 0.25 * Math.sin(t / 5200) + pointerWind;
    pointerWind *= 0.94;
    var k = dt / 16.7, ground = H - 4;
    gusts = gusts.filter(function (g) { g.t += dt; return g.t < g.dur; });

    parts.forEach(function (p, i) {
      if (FLUTTER) { stepFlutter(p, i, dt, t); return; }
      gusts.forEach(function (g) {
        var dir = p.x >= g.x ? 1 : -1;
        var reach = Math.max(0, 1 - Math.abs(p.x - g.x) / (W * 0.9));
        var f = g.power * reach * (1 - g.t / g.dur);
        if (f < 0.4) return;
        if (p.resting) { p.resting = false; p.alpha = 1; p.vy = -rand(2.5, 5) * Math.min(1.4, f / 4); p.vr = rand(-0.12, 0.12); }
        p.vx += dir * f * 0.06 * k;
        p.vy -= f * 0.012 * k;
      });

      if (p.resting) {
        p.restT += dt;
        p.rot += (p.lieRot - p.rot) * 0.1;
        if (p.restT > (SEASON === 'winter' ? 6000 : 9000)) p.alpha -= 0.01 * k;
        if (p.alpha <= 0) parts[i] = make(false);
        return;
      }
      p.sway += 0.03 * k; p.flip += p.vf * k; p.rot += p.vr * k;
      p.vx += (wind - p.vx) * 0.02 * k;
      p.vy += (p.base - p.vy) * 0.02 * k;
      p.x += (p.vx + Math.sin(p.sway) * (SEASON === 'winter' ? 0.3 : 0.45)) * k;
      p.y += p.vy * k;
      if (K.rest && p.y >= ground - p.size * 0.3) { p.y = ground - p.size * 0.3; p.resting = true; p.restT = 0; p.vx = 0; }
      if (p.x < -60 || p.x > W + 60 || p.y < -H || p.y > H + 40) parts[i] = make(false);
    });
  }

  function drawLeaf(p) {
    var s = p.size;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.75, -s * 0.25, 0, s);
    ctx.quadraticCurveTo(-s * 0.75, -s * 0.25, 0, -s);
    ctx.fillStyle = p.color; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.8); ctx.lineTo(0, s * 1.35);
    ctx.strokeStyle = 'rgba(40,30,20,.28)'; ctx.lineWidth = 1; ctx.stroke();
  }
  function drawPetal(p) {
    var s = p.size;
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.bezierCurveTo(s * 0.9, s * 0.4, s * 0.7, -s * 0.9, 0.2 * s, -s * 0.7);
    ctx.lineTo(0, -s * 0.45);
    ctx.lineTo(-0.2 * s, -s * 0.7);
    ctx.bezierCurveTo(-s * 0.7, -s * 0.9, -s * 0.9, s * 0.4, 0, s);
    ctx.fillStyle = p.color; ctx.fill();
    ctx.strokeStyle = 'rgba(190,120,140,.35)'; ctx.lineWidth = 0.8; ctx.stroke();
  }
  function drawSnow(p) {
    if (p.size > 4) {
      // größere Flocken als kleiner Kristall
      ctx.rotate(p.rot);
      ctx.strokeStyle = 'rgba(120,150,170,.75)'; ctx.lineWidth = 1.2;
      for (var a = 0; a < 3; a++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath(); ctx.moveTo(-p.size * 1.6, 0); ctx.lineTo(p.size * 1.6, 0); ctx.stroke();
      }
      return;
    }
    ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.color; ctx.fill();
    ctx.strokeStyle = 'rgba(110,135,150,.55)'; ctx.lineWidth = 0.8; ctx.stroke();
  }
  function drawFluff(p) {
    var s = p.size;
    ctx.strokeStyle = 'rgba(120,110,90,.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, s * 1.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(140,130,105,.7)';
    for (var a = 0; a < 9; a++) {
      var ang = -Math.PI / 2 + (a - 4) * 0.32;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * s, Math.sin(ang) * s); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(150,140,120,.35)';
    ctx.beginPath(); ctx.arc(0, 0, s, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    parts.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = p.alpha * 0.92;
      ctx.translate(p.x, p.y);
      if (SEASON === 'winter') drawSnow(p);
      else if (SEASON === 'sommer') { ctx.rotate(Math.sin(p.sway) * 0.25); drawFluff(p); }
      else {
        ctx.rotate(p.rot);
        ctx.scale(p.resting ? 1 : Math.max(0.25, FLUTTER ? p.sx : Math.abs(Math.cos(p.flip))), 1);
        SEASON === 'fruehling' ? drawPetal(p) : drawLeaf(p);
      }
      ctx.restore();
    });
  }

  function frame(t) {
    if (!running) return;
    var dt = Math.min(50, t - (last || t)); last = t;
    step(dt); draw();
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'leaf-layer';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      resize();
      var n = W < 720 ? K.count[0] : K.count[1];
      for (var i = 0; i < n; i++) parts.push(make(true));
      nextGust = performance.now() + rand(6000, 9000);
    }
    canvas.hidden = false;
    running = true; last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false; cancelAnimationFrame(raf);
    if (canvas) canvas.hidden = true;
  }

  document.addEventListener('click', function (e) {
    if (!running || e.target.closest('a,button,input,select,textarea,label,summary')) return;
    gust(e.clientX, 9);
  });
  document.addEventListener('pointermove', function (e) {
    if (!running || e.pointerType !== 'mouse') return;
    if (lastPointer) {
      var dx = e.clientX - lastPointer.x, dtp = Math.max(8, e.timeStamp - lastPointer.t);
      pointerWind = Math.max(-2.5, Math.min(2.5, pointerWind + (dx / dtp) * 0.08));
    }
    lastPointer = { x: e.clientX, t: e.timeStamp };
  });
  window.addEventListener('resize', function () { if (canvas) resize(); });
  var paused = false;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (running) { cancelAnimationFrame(raf); running = false; paused = true; } }
    else if (paused) { paused = false; start(); }
  });

  var NAMES = { herbst: 'Laubfall', winter: 'Schneefall', fruehling: 'Blütenregen', sommer: 'Pusteblumen' };
  var off = false;
  try { off = localStorage.getItem(KEY) === '1'; } catch (e) {}
  var host = document.querySelector('.footer-bottom');
  if (host) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'leaf-toggle';
    var label = function () { b.textContent = NAMES[SEASON] + (off ? ' einschalten' : ' ausschalten'); };
    label();
    b.addEventListener('click', function () {
      off = !off; label();
      try { localStorage.setItem(KEY, off ? '1' : '0'); } catch (e) {}
      off ? stop() : start();
    });
    host.appendChild(b);
  }
  if (!off) start();
})();

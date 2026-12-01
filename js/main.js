// Mobiles Menü
(function () {
  var btn = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');
  if (!btn || !nav) return;
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open ? 'Schließen' : 'Menü';
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { btn.click(); btn.focus(); }
  });
})();

// Paketwahl aus der Abo-Seite ins Kontaktformular übernehmen (?paket=...)
(function () {
  var select = document.getElementById('anliegen');
  if (!select) return;
  var paket = new URLSearchParams(location.search).get('paket');
  if (paket) {
    for (var i = 0; i < select.options.length; i++) {
      if (select.options[i].value === 'Pflege-Abo ' + paket) select.selectedIndex = i;
    }
  }
})();

// Kontaktformular: öffnet das E-Mail-Programm mit vorausgefüllter Nachricht.
// Es werden keine Daten an einen Server gesendet.
(function () {
  var form = document.getElementById('anfrage');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var f = form.elements;
    var body = [
      'Name: ' + f.name.value,
      'Telefon: ' + (f.telefon.value || '-'),
      'Ort: ' + (f.ort.value || '-'),
      'Anliegen: ' + f.anliegen.value,
      'Kontaktwunsch: ' + f.weg.value + (f.weg.value === 'Rückruf' ? ' (' + f.rueckruf.value + ')' : ''),
      '',
      f.nachricht.value
    ].join('\n');
    lastBody = body;
    var to = form.getAttribute('data-mail');
    location.href = 'mailto:' + to +
      '?subject=' + encodeURIComponent('Anfrage über die Website: ' + f.anliegen.value) +
      '&body=' + encodeURIComponent(body);
    var status = document.getElementById('form-status');
    status.textContent = 'Ihr E-Mail-Programm öffnet sich mit der fertigen Nachricht. Bitte dort auf „Senden“ klicken.';
    var fb = form.querySelector('.form-fallback'); if (fb) fb.hidden = false;
  });
  // Rückruf: Telefon wird Pflicht, Zeitauswahl erscheint
  var cb = form.querySelector('.callback-time');
  form.addEventListener('change', function () {
    var ruf = form.elements.weg && form.elements.weg.value === 'Rückruf';
    if (cb) cb.hidden = !ruf;
    form.elements.telefon.required = !!ruf;
    var l = form.querySelector('label[for="telefon"]'); if (l) l.textContent = ruf ? 'Telefon' : 'Telefon (optional)';
  });
  // Fallback, wenn kein E-Mail-Programm da ist: Nachricht kopieren
  var lastBody = '';
  var copy = document.getElementById('copy-msg');
  if (copy) copy.addEventListener('click', function () {
    var done = function () { copy.textContent = 'Kopiert ✓'; };
    if (navigator.clipboard) navigator.clipboard.writeText(lastBody).then(done, function () {});
  });
})();

// Gartenpflege: zeitbasierte Gelenkbewegungen und werkzeuggebundene Effekte.
(function () {
  const svg = document.querySelector('.section-cut');
  if (!svg) return;
  const $ = id => svg.querySelector('#' + id);
  const mower = $('mower'), worker = $('worker'), fx = $('cut-fx');
  if (!mower || !worker || !fx) return;
  const replay = document.querySelector('.cut-replay');
  const labels = svg.querySelectorAll('.lbl');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 20000;
  const clamp = x => Math.max(0, Math.min(1,x));
  const seg = (t,a,b) => clamp((t-a)/(b-a));
  const smooth = x => x*x*(3-2*x);
  const mix = (a,b,t) => a+(b-a)*t;
  const attr = (id,k,v) => $(id).setAttribute(k,v);
  const opacity = (el,v) => el.style.opacity = v;
  const path = (id,points) => attr(id,'d',points.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' '));
  const weeds = $('weeds');
  const weedXs = [742,842,962,1004,1176];
  // Einzelne Unkrautbüschel, damit sie erst beim tatsächlichen Griff verschwinden.
  // Unkraut: Löwenzahn-Rosette mit Blüte, Klee, Gras-Büschel
  const WEED=[
    x=>{let o='';for(let k=0;k<7;k++){const a=-170+k*26,r=a*Math.PI/180,L=9+(k%3)*2,ex=x+Math.cos(r)*L,ey=122+Math.sin(r)*L*.55;o+=`<path d="M${x} 122 L${(x+ex)/2-1.5} ${(122+ey)/2-1.2} L${(x+ex)/2+1} ${(122+ey)/2} L${ex} ${ey} L${(x+ex)/2+.5} ${(122+ey)/2+1.6}Z" fill="#5f8a32" stroke="none"/>`;}
        return o+`<path d="M${x} 121 Q${x+1} 112 ${x+2} 104" stroke="#6f8f3a" stroke-width="1.2" fill="none"/><circle cx="${x+2}" cy="103" r="3.4" fill="#e8c22e" stroke="#c99a1a" stroke-width=".6"/>`;},
    x=>{let o='';[[-4,113],[0,110],[4,114],[-1,116]].forEach(([dx,y])=>{o+=`<path d="M${x} 122 Q${x+dx/2} ${(122+y)/2} ${x+dx} ${y}" stroke="#4f7a2c" stroke-width=".9" fill="none"/>`;[0,120,240].forEach(a=>{const r=(a-90)*Math.PI/180;o+=`<circle cx="${(x+dx+Math.cos(r)*2).toFixed(1)}" cy="${(y+Math.sin(r)*2).toFixed(1)}" r="1.9" fill="#5e8c35" stroke="none"/>`;});});return o;},
    x=>{let o='';for(let k=0;k<9;k++){const l=(k-4)*1.6,h=9+(k%4)*2.5;o+=`<path d="M${x+l*.3} 122 Q${x+l*.6} ${122-h*.6} ${x+l*1.8} ${122-h}" stroke="${['#6f8f3a','#86a04a','#5b7d30'][k%3]}" stroke-width="1.1" fill="none"/>`;}return o;}
  ];
  weeds.replaceChildren();
  weedXs.forEach((x,i)=>{
    const g=document.createElementNS(svg.namespaceURI,'g');
    g.innerHTML=WEED[i%WEED.length](x);
    weeds.append(g);
  });
  const particles=Array.from({length:24},(_,i)=>{
    const el=document.createElementNS(svg.namespaceURI,'path');
    el.setAttribute('stroke', ['#668b40','#416b31','#a0a45b'][i%3]);
    el.setAttribute('stroke-width','1.5'); el.setAttribute('stroke-linecap','round'); fx.append(el); return el;
  });
  function pose(x,ground,dir,phase,walk,bend,hand,tool,alpha){
    attr('worker','transform',`translate(${x} ${ground}) scale(${dir} 1)`); opacity(worker,alpha);
    const bob=walk?Math.sin(phase*2)*1.6:0;
    const hip=-48+bend*13+bob;
    [ ['back',Math.PI],['front',0] ].forEach(([name,offset])=>{
      const q=phase+offset, stride=walk?Math.sin(q)*16:0;
      const lift=walk?Math.max(0,Math.cos(q))*7:0;
      const foot=[stride,-3-lift], knee=[stride*.48+5+bend*8,(hip+foot[1])/2];
      // Hosenbein endet gerade über dem Stiefelschaft (fällt über den Stiefel, ragt nicht heraus)
      const hem=[foot[0]-.4,foot[1]-4.6];
      path('leg-'+name,[[name==='back'?-4:3,hip],knee,hem]);
      if($('leg-'+name+'-hl')) path('leg-'+name+'-hl',[[name==='back'?-4:3,hip+4],knee,[hem[0],hem[1]-1.5]]);
      if($('knee-'+name)){attr('knee-'+name,'cx',knee[0]+1);attr('knee-'+name,'cy',knee[1]);}
      // Arbeitsstiefel mit Sohle und Absatz
      const [fx,fy]=foot;
      attr('boot-'+name,'d',`M${fx-5.2} ${fy-7.5} L${fx+4} ${fy-7.5} Q${fx+4.4} ${fy-2.8} ${fx+9} ${fy-1.8} Q${fx+11.6} ${fy-1.1} ${fx+11.2} ${fy+1.6} L${fx+10.8} ${fy+3} L${fx-5.6} ${fy+3} L${fx-5.8} ${fy+.4} Z`);
    });
    const angle=bend*58, r=angle*Math.PI/180, dy=hip+48;
    attr('worker-body','transform',`translate(0 ${dy}) rotate(${angle} 0 -48)`);
    // Inverse Oberkörpertransformation: Hände bleiben am Werkzeug.
    const hx=hand[0],hy=hand[1]-dy+48;
    const local=[hx*Math.cos(r)+hy*Math.sin(r),-hx*Math.sin(r)+hy*Math.cos(r)-48];
    // Lange Ärmel bis zum Handgelenk, Arbeitshandschuhe an den Händen
    const hB=[local[0]-3,local[1]+2], eB=[local[0]*.52-4,(local[1]-73)/2+5], eF=[local[0]*.55+3,(local[1]-72)/2+6];
    const wrist=(e,h)=>[h[0]+(e[0]-h[0])*.22,h[1]+(e[1]-h[1])*.22];
    path('arm-back',[[-5,-73],eB,wrist(eB,hB)]);
    path('arm-front',[[8,-72],eF,wrist(eF,local)]);
    // Handschuh-Hände: am Unterarm ausgerichtet (Bündchen am Ärmel, Finger um den Griff)
    const ang=(e,h)=>Math.atan2(h[1]-e[1],h[0]-e[0])*180/Math.PI;
    if($('glove-back')) attr('glove-back','transform',`translate(${hB[0]} ${hB[1]}) rotate(${ang(eB,hB)}) scale(.92)`);
    if($('glove-front')) attr('glove-front','transform',`translate(${local[0]} ${local[1]}) rotate(${ang(eF,local)})`);
    $('worker-tool').innerHTML=tool||'';
  }
  function apply(t){
    const m=smooth(seg(t,0,7)), x=mix(-5,700,m);
    attr('mower','transform',`translate(${x} 132)`);
    opacity(mower,t<7.4?1-smooth(seg(t,7,7.4)):0);
    attr('wheel-back','transform',`translate(-43 -5) rotate(${x/7*57.3})`);
    attr('wheel-front','transform',`translate(-8 -5) rotate(${x/6*57.3})`);
    const cut=clamp(x/700)*700;
    attr('unmown','x',cut); attr('unmown','width',700-cut); opacity($('grass-tall'),1);
    const e=smooth(seg(t,7.7,9.2)); opacity($('edge-overgrowth'),1-e);
    attr('edge-cut','transform',`translate(0 ${118*(1-e)}) scale(1 ${e})`);
    // Heckenschnitt: Austriebe verschwinden von rechts nach links (der Gärtner steht rechts)
    // Heckenschnitt: der Gärtner läuft an der Hecke entlang, der Messerbalken sitzt an der Schnittkante
    const hp=mix(380,80,smooth(seg(t,11.1,13.2))), cutX=hp-58;
    opacity($('hedge-overgrowth'),1); attr('uncut','width',t<11.1?330:t>=13.2?0:Math.max(0,cutX+6));
    opacity(weeds,1);
    Array.from(weeds.children).forEach((g,i)=>{
      const pull=smooth(seg(t,14.7+i*.88,15.05+i*.88));
      g.setAttribute('transform',`translate(0 ${-12*pull})`); opacity(g,1-pull);
    });
    let px=x-112, dir=1, ground=132, phase=x/10, walk=true, bend=.12, hand=[25,-62], tool='', alpha=1;
    if(t>=7 && t<9.5){px=mix(588,675,smooth(seg(t,7,7.7)));walk=t<7.7;phase=t*12;bend=.22;hand=[27,-57+9*Math.sin(t*12)];tool='<path d="M27 -65L32 -7"/><path d="M25 -9L39 -9L37 2L29 2Z" fill="#778076"/>';}
    else if(t>=9.5 && t<11.1){px=mix(675,380,smooth(seg(t,9.5,11.1)));dir=-1;phase=px/10;bend=0;hand=[15,-55];}
    else if(t>=11.1 && t<13.2){px=hp;dir=-1;walk=true;phase=px/6;bend=.08;hand=[35,-78-13*Math.sin((t-11.1)*7)];tool=`<path d="M30 ${hand[1]}h16" stroke="#526a3a" stroke-width="8"/><path d="M46 ${hand[1]}h28" stroke="#a0a59b" stroke-width="4"/><path d="M49 ${hand[1]-3}h24" stroke-dasharray="2 3"/>`;}
    else if(t>=13.2){const i=Math.min(4,Math.max(0,Math.floor((t-14.3)/.88)));const local=seg(t,14.3+i*.88,15.18+i*.88);const prev=i?weedXs[i-1]-30:710;px=t<14.3?mix(80,710,smooth(seg(t,13.2,14.3))):mix(prev,weedXs[i]-30,smooth(seg(local,0,.35)));ground=122;walk=t<14.3||local<.35;phase=px/9;bend=walk?0:.85*Math.sin(Math.PI*seg(local,.35,1));hand=[30,-12-10*(1-bend)];if(t>19){alpha=1-smooth(seg(t,19,20));}}
    pose(px,ground,dir,phase,walk,bend,hand,tool,alpha);
    // Handy: Kamera folgt der Arbeit (Mähen -> Rasenkante -> Hecke -> Beet), am Ende zurück zur Mitte
    camera(t<7 ? x-45 : (t>=11.1&&t<13.2) ? hp-70 : t>=19.4 ? 600 : px+dir*25, t<.05);
    const hint=document.querySelector('.cut-swipe'); if(hint) hint.hidden=t<20;
    opacity(fx,1);
    particles.forEach((el,i)=>{const active=t<7||(t>11.1&&t<13.2);const age=(t*2.2+i*.137)%1;const bx=t<7?x-35:cutX,by=t<7?126:54;const dx=(t<7?-1:1)*(8+i%7*3)*age;const yy=by-25*age+34*age*age;el.setAttribute('d',`M${bx+dx} ${yy}l${2+i%3} -3`);opacity(el,active?(1-age)*.8:0);});
    const times=[13.5,7,0,9.2,18.6,18.6,0];labels.forEach((l,i)=>l.classList.toggle('on',t>=times[i]));
    if(t>=20){opacity(worker,0);opacity(mower,0);opacity(fx,0);}
  }
  // Kamera für schmale Bildschirme: zeigt einen Ausschnitt in Bildschirmformat und fährt mit.
  let camX=null, camFocus=600, userCam=false, drag=null;
  function camera(focus,instant){
    camFocus=focus;
    const r=svg.getBoundingClientRect();
    if(!r.width||!r.height) return;
    const w=Math.min(1200,300*r.width/r.height);
    if(w>=1199){ if(camX!==null){svg.setAttribute('viewBox','0 0 1200 300');camX=null;} return; }
    if(instant) userCam=false;
    if(userCam && camX!==null) return;            // wer selbst wischt, behält seinen Ausschnitt
    const target=Math.max(0,Math.min(1200-w,focus-w/2));
    camX=(camX===null||instant)?target:camX+(target-camX)*.06;
    svg.setAttribute('viewBox',`${camX.toFixed(1)} 0 ${w.toFixed(1)} 300`);
  }
  addEventListener('resize',()=>camera(camFocus,true));
  // Handy: Szene mit dem Finger seitlich verschieben (senkrechtes Scrollen bleibt normal)
  svg.style.touchAction='pan-y';
  svg.addEventListener('pointerdown',e=>{ if(camX===null) return; drag={x:e.clientX,cam:camX}; });
  svg.addEventListener('pointermove',e=>{
    if(!drag) return;
    const r=svg.getBoundingClientRect(), w=Math.min(1200,300*r.width/r.height);
    if(Math.abs(e.clientX-drag.x)>4) userCam=true;
    camX=Math.max(0,Math.min(1200-w,drag.cam-(e.clientX-drag.x)*w/r.width));
    svg.setAttribute('viewBox',`${camX.toFixed(1)} 0 ${w.toFixed(1)} 300`);
  });
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>svg.addEventListener(ev,()=>{drag=null;}));
  let raf=0;
  function play(){cancelAnimationFrame(raf);if(replay)replay.hidden=true;if(reduce.matches){apply(20);return;}let start;function frame(now){if(start===undefined)start=now;const t=Math.min(20,(now-start)/1000);apply(t);if(t<20)raf=requestAnimationFrame(frame);else if(replay)replay.hidden=false;}raf=requestAnimationFrame(frame);}
  svg.classList.add('is-animated');
  if(reduce.matches){apply(20);if(replay)replay.hidden=true;return;}
  apply(0);
  if('IntersectionObserver' in window){const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();play();}},{threshold:.25});io.observe(svg);}else play();
  if(replay)replay.addEventListener('click',play);
})();

// Gartenkalender: zeigt die Arbeiten des aktuellen Monats, andere Monate per Klick.
(function () {
  var root = document.querySelector('[data-cal]');
  if (!root) return;
  var M = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  var T = [
    ['Gehölze auf Frost- und Sturmschäden prüfen', 'Schnee von Hecken und Sträuchern abschütteln, damit nichts bricht', 'Laubreste aus Beeten und Rasen holen'],
    ['Letzte Gelegenheit für starken Rückschnitt – ab 1. März gilt die Schonzeit', 'Sommerblühende Sträucher zurückschneiden', 'Obstgehölze und Ziersträucher auslichten'],
    ['Beete aufräumen und Stauden zurückschneiden', 'Rasen von Laub und Moos befreien', 'Erste Rasendüngung, sobald das Gras wächst'],
    ['Rasen vertikutieren und kahle Stellen nachsäen', 'Erster Rasenschnitt der Saison', 'Beete mulchen, bevor das Unkraut startet'],
    ['Rasen regelmäßig mähen – jetzt wächst er am schnellsten', 'Unkraut in Beeten und Fugen entfernen', 'Verblühte Frühlingsblüher zurückschneiden'],
    ['Hecken in Form schneiden – schonend, Vogelnester haben Vorrang', 'Rasen mähen, bei Hitze etwas höher', 'Beete von Unkraut freihalten'],
    ['Rasen bei Trockenheit höher schneiden', 'Verblühtes an Stauden entfernen', 'Unkraut in Fugen und auf Wegen'],
    ['Zweiter Heckenschnitt zum Monatsende', 'Rasen nachsäen – der Boden ist warm', 'Beete pflegen und nachmulchen'],
    ['Rasen mit Herbstdünger stärken', 'Vertikutieren und Nachsaat sind noch möglich', 'Heckenschnitt abschließen'],
    ['Laub von Rasen und Wegen entfernen', 'Letzter Rasenschnitt vor dem Winter', 'Starker Rückschnitt von Gehölzen ist ab jetzt wieder erlaubt'],
    ['Laub entfernen und entsorgen', 'Garten winterfest machen', 'Sträucher und Hecken kräftig zurückschneiden – jetzt die richtige Zeit'],
    ['Empfindliche Stauden und Kübelpflanzen vor Frost schützen', 'Rückschnitt an frostfreien Tagen', 'Letztes Laub aus Ecken und Beeten']
  ];
  var now = new Date().getMonth();
  var bar = root.querySelector('.cal-months'), panel = root.querySelector('.cal-panel');
  M.forEach(function (name, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = name.slice(0, 3);
    b.setAttribute('aria-label', name);
    if (i === now) b.classList.add('is-now');
    b.addEventListener('click', function () { show(i); });
    bar.appendChild(b);
  });
  function show(i) {
    [].forEach.call(bar.children, function (b, j) {
      b.setAttribute('aria-selected', j === i ? 'true' : 'false');
      b.tabIndex = j === i ? 0 : -1;
    });
    panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
    panel.innerHTML =
      '<div class="cal-month"><span class="cal-name">' + M[i] + '</span>' +
      (i === now ? '<span class="cal-now">Jetzt im Garten</span>' : '') + '</div>' +
      '<ul class="cal-tasks">' + T[i].map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
      '<a class="btn btn-primary cal-cta" href="kontakt.html">Das übernehme ich für Sie</a>';
  }
  bar.addEventListener('keydown', function (e) {
    var cur = [].indexOf.call(bar.children, document.activeElement);
    if (cur < 0) return;
    var n = e.key === 'ArrowRight' ? (cur + 1) % 12 : e.key === 'ArrowLeft' ? (cur + 11) % 12 : -1;
    if (n >= 0) { e.preventDefault(); show(n); bar.children[n].focus(); }
  });
  show(now);
  var active = bar.children[now];
  bar.scrollLeft = active.offsetLeft - bar.clientWidth / 2 + active.clientWidth / 2;
})();

// Abo-Finder: empfiehlt live ein Paket und hebt es in der Übersicht hervor.
(function () {
  var form = document.querySelector('[data-finder]');
  if (!form) return;
  var out = document.getElementById('f-area-out');
  var nameEl = form.querySelector('.fr-name'), why = form.querySelector('.fr-why'),
      note = form.querySelector('.fr-note'), cta = form.querySelector('.fr-cta');
  var cards = document.querySelectorAll('[data-plan]');

  function pick(v) {
    var r = [];
    if (v.all) return { plan: 'Rundum-Sorglos', why: ['Sie möchten sich um nichts kümmern', 'Hecke, Beete und Laub sind komplett dabei', 'Bevorzugte Termine'] };
    var full = v.mow === '1w' && v.hedge === 'cut' && v.beds && v.leaves;
    if (full) return { plan: 'Rundum-Sorglos', why: ['Wöchentlicher Rasenschnitt', 'Hecke nach Bedarf geschnitten', 'Beete und Laub inklusive'] };
    if (v.mow === '1w' || v.hedge === 'cut' || v.leaves) {
      if (v.mow === '1w') r.push('Wöchentlicher Rasenschnitt');
      if (v.hedge === 'cut') r.push('Heckenschnitt alle 9 Wochen – 4 Schnitte im Jahr');
      if (v.leaves) r.push('Laub im Herbst inklusive');
      if (v.beds) r.push('Regelmäßige Unkrautpflege');
      return { plan: 'Grün Premium', why: r };
    }
    if (v.beds || v.hedge === 'check') {
      r.push('Rasenschnitt alle 2 Wochen');
      if (v.beds) r.push('Unkraut in Beeten wird entfernt');
      if (v.hedge === 'check') r.push('Hecke wird vierteljährlich geprüft');
      return { plan: 'Grün Komfort', why: r };
    }
    return { plan: 'Rasen Basis', why: ['Rasenschnitt alle 2 Wochen', 'Kanten sauber nachgeschnitten', 'Grasschnitt wird mitgenommen'] };
  }

  function update() {
    var f = form.elements;
    var v = { area: +f.area.value, mow: f.mow.value, hedge: f.hedge.value,
              beds: f.beds.checked, leaves: f.leaves.checked, all: f.all.checked };
    out.textContent = (v.area >= 1500 ? 'über ' : '') + v.area.toLocaleString('de-DE') + ' m²';
    var res = pick(v);
    if (nameEl.textContent !== res.plan) {
      nameEl.textContent = res.plan;
      nameEl.classList.remove('pop'); void nameEl.offsetWidth; nameEl.classList.add('pop');
    }
    why.innerHTML = res.why.map(function (w) { return '<li>' + w + '</li>'; }).join('');
    note.hidden = v.area <= 800;
    cta.textContent = res.plan + ' anfragen';
    cta.href = 'kontakt.html?paket=' + encodeURIComponent(res.plan);
    cards.forEach(function (c) { c.classList.toggle('plan-match', c.getAttribute('data-plan') === res.plan); });
  }
  form.addEventListener('input', update);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
})();

// Wunschpaket: Leistungen und Häufigkeit selbst wählen, Auswahl geht ins Kontaktformular.
(function () {
  var form = document.querySelector('[data-builder]');
  if (!form) return;
  var S = [
    ['Rasen mähen', 'inkl. Abtransport des Grasschnitts', ['alle 2 Wochen', 'jede Woche', 'einmal im Monat']],
    ['Rasenkanten schneiden', 'saubere Kanten an Beeten und Wegen', ['bei jedem Mähen', 'einmal im Monat']],
    ['Vertikutieren und Nachsäen', 'gegen Moos und kahle Stellen', ['einmal im Frühjahr', 'Frühjahr und Herbst']],
    ['Rasen düngen', 'passend zur Jahreszeit', ['2-mal im Jahr', '3-mal im Jahr']],
    ['Hecke schneiden', 'Form- und Pflegeschnitt', ['1-mal im Jahr', '2-mal im Jahr', '4-mal im Jahr']],
    ['Sträucher zurückschneiden', 'Zier- und Blütensträucher', ['1-mal im Jahr', '2-mal im Jahr']],
    ['Unkraut in Beeten', 'von Hand, ohne Chemie', ['einmal im Monat', 'alle 2 Wochen']],
    ['Unkraut in Fugen und Wegen', 'Pflaster, Terrasse, Einfahrt', ['einmal im Monat', 'alle 3 Monate']],
    ['Beete mulchen', 'hält Unkraut und Feuchtigkeit in Schach', ['einmal im Jahr', '2-mal im Jahr']],
    ['Laub entfernen', 'Rasen, Beete und Wege', ['2-mal im Herbst', 'alle 2 Wochen im Herbst']],
    ['Grünschnitt entsorgen', 'alles, was anfällt, kommt weg', ['bei jedem Einsatz']]
  ];
  var list = form.querySelector('.build-list');
  S.forEach(function (s, i) {
    var li = document.createElement('li');
    li.innerHTML =
      '<label class="check"><input type="checkbox" name="s' + i + '"><span><b>' + s[0] + '</b><small>' + s[1] + '</small></span></label>' +
      '<select name="f' + i + '" aria-label="Wie oft: ' + s[0] + '" disabled>' +
      s[2].map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select>';
    list.appendChild(li);
  });
  var count = form.querySelector('.bs-count'), out = form.querySelector('.bs-list'),
      cta = form.querySelector('.bs-cta'), extra = form.querySelector('.bs-extra');

  function chosen() {
    return S.map(function (s, i) {
      var on = form.elements['s' + i].checked;
      form.elements['f' + i].disabled = !on;
      list.children[i].classList.toggle('is-on', on);
      return on ? s[0] + ' – ' + form.elements['f' + i].value : null;
    }).filter(Boolean);
  }
  function update() {
    var c = chosen();
    var txt = c.length ? c.length + (c.length === 1 ? ' Leistung' : ' Leistungen') : 'Noch nichts ausgewählt';
    if (count.textContent !== txt) { count.textContent = txt; count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop'); }
    out.innerHTML = c.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    cta.disabled = !c.length && !extra.value.trim();
    bar.querySelector('span').textContent = txt + ' gewählt';
    bar.hidden = !c.length || summaryVisible;
  }
  // Handy: kleine Leiste unten, solange die Zusammenfassung nicht im Bild ist
  var summary = form.querySelector('.build-summary'), summaryVisible = false;
  var bar = document.createElement('div');
  bar.className = 'bs-bar'; bar.hidden = true;
  bar.innerHTML = '<span></span><button type="button">Zur Anfrage</button>';
  bar.querySelector('button').addEventListener('click', function () { summary.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  document.body.appendChild(bar);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { summaryVisible = en[0].isIntersecting; update(); }, { threshold: .15 }).observe(summary);
  }
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var c = chosen();
    var msg = 'Mein Wunschpaket:\n' + c.map(function (x) { return '- ' + x; }).join('\n') +
      (extra.value.trim() ? '\n\nAußerdem: ' + extra.value.trim() : '');
    try { sessionStorage.setItem('wunschpaket', msg); } catch (err) {}
    location.href = 'kontakt.html?paket=Wunschpaket';
  });
  update();
})();

// Kontaktseite: Wunschpaket, Gutschein oder Hausverwaltung vorauswählen und Nachricht vorbefüllen
(function () {
  var ta = document.getElementById('nachricht'), sel = document.getElementById('anliegen');
  if (!ta || !sel) return;
  var paket = new URLSearchParams(location.search).get('paket');
  var KEYS = { 'Wunschpaket': 'wunschpaket', 'Gutschein': 'gutschein', 'Hausverwaltung': null };
  if (!(paket in KEYS)) return;
  sel.value = paket;
  if (paket === 'Hausverwaltung' && !ta.value) { ta.value = 'Objektadresse:\nAnzahl Wohneinheiten / Größe der Außenanlage:\nGewünschte Leistungen (z. B. Rasen, Hecken, Beete, Laub):\n'; return; }
  var msg = null;
  try { msg = sessionStorage.getItem(KEYS[paket]); } catch (e) {}
  if (msg && !ta.value) ta.value = msg + (paket === 'Wunschpaket' ? '\n\nUngefähre Größe des Gartens: ' : '');
})();

// Gutschein: Live-Vorschau und Übergabe ins Kontaktformular
(function () {
  var form = document.querySelector('[data-gift]');
  if (!form) return;
  var f = form.elements, V = {};
  document.querySelectorAll('[data-v]').forEach(function (el) { V[el.getAttribute('data-v')] = el; });
  function update() {
    V.what.textContent = f.what.value;
    V['for'].textContent = f['for'].value.trim() || '…';
    V.from.textContent = f.from.value.trim() || '…';
    V.occ.textContent = f.occ.value;
    V.msg.textContent = f.msg.value.trim() ? '„' + f.msg.value.trim() + '“' : '';
  }
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = 'Ich möchte einen Gutschein verschenken:\n- Leistung: ' + f.what.value +
      '\n- Für: ' + (f['for'].value.trim() || '-') +
      '\n- Von: ' + (f.from.value.trim() || '-') +
      '\n- Anlass: ' + f.occ.value +
      (f.msg.value.trim() ? '\n- Nachricht auf dem Gutschein: ' + f.msg.value.trim() : '') +
      '\n\nBitte als PDF / per Post (Zutreffendes stehen lassen).';
    try { sessionStorage.setItem('gutschein', msg); } catch (err) {}
    location.href = 'kontakt.html?paket=Gutschein';
  });
  update();
})();

// Steuerrechner § 35a EStG: 20 % der Arbeitskosten, höchstens 4.000 € Ermäßigung im Jahr.
(function () {
  var form = document.querySelector('[data-tax]');
  if (!form) return;
  var inp = form.querySelector('input'), out = form.querySelector('.tax-out'), cap = form.querySelector('.tax-cap');
  var fmt = function (n) { return Math.round(n).toLocaleString('de-DE') + ' €'; };
  function update() {
    var v = Math.max(0, parseFloat(inp.value) || 0);
    var back = Math.min(4000, v * 0.2);
    out.textContent = fmt(back);
    cap.hidden = v * 0.2 <= 4000;
  }
  form.addEventListener('input', update);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
})();

// "Komme ich zu Ihnen?" – Prüfung der Postleitzahl, nur im Browser.
(function () {
  var forms = document.querySelectorAll('[data-plz]');
  if (!forms.length) return;
  // Kerngebiet: ganz Dortmund. Umgebung: nach Absprache. Liste bei Bedarf anpassen.
  var NEAR = {
    'Lünen': ['44532', '44534', '44536'], 'Castrop-Rauxel': ['44575', '44577', '44579', '44581'],
    'Witten': ['58452', '58453', '58454', '58455', '58456'], 'Herdecke': ['58313'], 'Schwerte': ['58239'],
    'Holzwickede': ['59439'], 'Unna': ['59423', '59425', '59427'], 'Kamen': ['59174'], 'Waltrop': ['45731']
  };
  function check(plz) {
    if (!/^\d{5}$/.test(plz)) return { cls: '', text: 'Bitte geben Sie eine fünfstellige Postleitzahl ein.' };
    var n = +plz;
    if (n >= 44135 && n <= 44388) return { cls: 'yes', text: 'Ja – Dortmund liegt direkt in meinem Einsatzgebiet.' };
    for (var city in NEAR) if (NEAR[city].indexOf(plz) > -1) return { cls: 'maybe', text: 'Ja, ' + city + ' fahre ich nach Absprache an. Schreiben Sie mir einfach.' };
    return { cls: 'no', text: 'Das liegt etwas außerhalb. Fragen Sie trotzdem gern an – manchmal passt es auf dem Weg.' };
  }
  forms.forEach(function (form) {
    var inp = form.querySelector('input'), out = form.querySelector('.plz-out');
    function run(force) {
      var v = inp.value.replace(/\D/g, '').slice(0, 5);
      inp.value = v;
      if (v.length < 5 && !force) { out.textContent = ''; out.className = 'plz-out'; return; }
      var r = check(v);
      out.textContent = r.text; out.className = 'plz-out ' + r.cls;
    }
    inp.addEventListener('input', function () { run(false); });
    form.addEventListener('submit', function (e) { e.preventDefault(); run(true); });
  });
})();

// Vorher-Nachher-Schieber
(function () {
  document.querySelectorAll('[data-ba]').forEach(function (box) {
    var r = box.querySelector('.ba-range');
    var set = function () { box.style.setProperty('--pos', r.value + '%'); };
    r.addEventListener('input', set); set();
  });
})();

/* ============================================================================
   BIKAR · VERIFICACIÓN GRATIS (rostro + DNI, 100% en el navegador)
   Motor: @vladmandic/face-api (TensorFlow.js) vía CDN — sin API keys, sin saldo,
   verificaciones ilimitadas. Prueba de vida: parpadeo x1 + sonrisa (landmarks).
   Compara el rostro en vivo contra la foto del DNI (distancia de descriptores).
   Expone: window.BikarVerificacionGratis.abrir({usuario, supabase}) -> Promise<bool>
   ============================================================================ */
(function () {
  'use strict';
  if (window.BikarVerificacionGratis) return;

  var VERSIONES = ['1.7.13'];
  var CDNS = [
    'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@' + VERSIONES[0],
    'https://unpkg.com/@vladmandic/face-api@' + VERSIONES[0]
  ];
  var UMBRAL_OK = 0.50, UMBRAL_REVISION = 0.60;
  var K_LOCAL = 'bikar_kyc_gratis_';

  /* ---------------- estilos propios (paleta BIKAR) ---------------- */
  var css = '' +
  '#bvg-ov{position:fixed;inset:0;z-index:4000;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(5,10,16,.72);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}' +
  '#bvg-ov.on{display:flex;animation:bvgFade .25s ease}' +
  '#bvg-card{position:relative;width:min(96vw,470px);max-height:calc(100dvh - 24px);display:flex;flex-direction:column;overflow:hidden;border-radius:24px;border:1px solid rgba(71,133,168,.4);background:linear-gradient(180deg,rgba(24,26,30,.97),rgba(16,18,22,.97));color:#f8f9fa;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.04) inset;font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif}' +
  '#bvg-card *{box-sizing:border-box}' +
  '.bvg-scroll{overflow-y:auto;padding:18px 18px 20px;scrollbar-width:thin;scrollbar-color:#4785A8 transparent}' +
  '.bvg-scroll::-webkit-scrollbar{width:8px}.bvg-scroll::-webkit-scrollbar-track{background:transparent}.bvg-scroll::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#4785A8,#2F6079);border-radius:8px}' +
  '.bvg-top{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(71,133,168,.10)}' +
  '.bvg-logo{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(135deg,#4785A8,#2F6079);color:#fff;box-shadow:0 8px 20px rgba(71,133,168,.45)}' +
  '.bvg-logo svg{width:18px;height:18px}' +
  '.bvg-top b{font-size:.95rem;font-weight:800;display:block;line-height:1.1}' +
  '.bvg-top small{display:block;font-size:.56rem;font-weight:800;letter-spacing:.24em;color:#6fb1d6;text-transform:uppercase}' +
    '.bvg-ico-btn{flex-shrink:0;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#f8f9fa;cursor:pointer;display:grid;place-items:center;font-size:14px;transition:all .2s}' +
  '.bvg-ico-btn:hover{border-color:#4785A8;color:#6fb1d6}' +
  '.bvg-steps{display:flex;gap:6px;margin:2px 0 14px}' +
  '.bvg-steps span{flex:1;height:4px;border-radius:99px;background:rgba(255,255,255,.12);transition:background .3s}' +
  '.bvg-steps span.on{background:linear-gradient(90deg,#2F6079,#4785A8,#6fb1d6)}' +
  '.bvg-h{font-size:1.06rem;font-weight:800;margin:0 0 4px}' +
  '.bvg-p{font-size:.78rem;line-height:1.5;color:rgba(248,249,250,.66);margin:0 0 12px}' +
  '.bvg-p b{color:#6fb1d6}' +
  '.bvg-camwrap{position:relative;border-radius:18px;overflow:hidden;background:#000;aspect-ratio:4/3;border:1px solid rgba(71,133,168,.45)}' +
  '.bvg-camwrap video,.bvg-camwrap canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}' +
  '.bvg-camwrap canvas{pointer-events:none}' +
  '.bvg-aro{position:absolute;left:50%;top:50%;width:62%;aspect-ratio:3/4;transform:translate(-50%,-50%);border:3px dashed rgba(111,177,214,.85);border-radius:50%;pointer-events:none;transition:border-color .3s,box-shadow .3s}' +
  '.bvg-aro.ok{border-style:solid;border-color:#10b981;box-shadow:0 0 0 200vmax rgba(0,0,0,.25),0 0 24px rgba(16,185,129,.5)}' +
  '.bvg-cam-estado{position:absolute;left:0;right:0;bottom:0;padding:26px 12px 10px;text-align:center;font-size:.78rem;font-weight:800;background:linear-gradient(180deg,transparent,rgba(0,0,0,.75));color:#fff}' +
  '.bvg-retos{display:flex;gap:8px;margin:12px 0 4px}' +
  '.bvg-reto{flex:1;display:flex;align-items:center;gap:8px;padding:10px 11px;border-radius:13px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);font-size:.74rem;font-weight:800;transition:all .25s}' +
  '.bvg-reto .pt{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-size:.62rem;background:rgba(255,255,255,.12);color:#fff;flex-shrink:0}' +
  '.bvg-reto.hecho{border-color:rgba(16,185,129,.6);background:rgba(16,185,129,.12);color:#10b981}' +
  '.bvg-reto.hecho .pt{background:#10b981}' +
  '.bvg-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:13px 16px;border-radius:14px;border:0;cursor:pointer;font-family:inherit;font-size:.9rem;font-weight:800;color:#fff;background:linear-gradient(90deg,#4785A8,#2F6079);box-shadow:0 10px 26px rgba(71,133,168,.4);transition:transform .15s,filter .2s,opacity .2s;margin-top:12px}' +
  '.bvg-btn:hover{filter:brightness(1.1);transform:translateY(-1px)}' +
  '.bvg-btn:disabled{opacity:.5;cursor:not-allowed;transform:none}' +
  '.bvg-btn.sec{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.18);box-shadow:none;font-size:.78rem;padding:11px}' +
  '.bvg-btn.ok{background:linear-gradient(90deg,#10b981,#0b8a63);box-shadow:0 10px 26px rgba(16,185,129,.4)}' +
  '.bvg-file{position:relative;overflow:hidden}' +
  '.bvg-file input{position:absolute;inset:0;opacity:0;cursor:pointer}' +
  '.bvg-dni-prev{position:relative;border-radius:16px;overflow:hidden;border:1px solid rgba(71,133,168,.45);background:#0b0d10;min-height:150px;display:grid;place-items:center;margin-bottom:10px}' +
  '.bvg-dni-prev img{display:block;width:100%;max-height:240px;object-fit:contain}' +
  '.bvg-dni-prev .vacio{padding:34px 16px;text-align:center;font-size:.76rem;color:rgba(248,249,250,.55)}' +
  '.bvg-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:.66rem;font-weight:800;margin:2px}' +
  '.bvg-chip.ok{background:rgba(16,185,129,.14);border:1px solid rgba(16,185,129,.5);color:#10b981}' +
  '.bvg-chip.warn{background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.5);color:#f59e0b}' +
  '.bvg-chip.err{background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.5);color:#ef4444}' +
  '.bvg-nota{font-size:.68rem;line-height:1.5;color:rgba(248,249,250,.55);border-left:3px solid #4785A8;padding:7px 10px;border-radius:0 10px 10px 0;background:rgba(71,133,168,.10);margin-top:12px}' +
  '.bvg-nota.warn{border-color:#f59e0b;background:rgba(245,158,11,.10)}' +
  '.bvg-gauge{display:block;margin:6px auto 2px;width:190px;max-width:70%}' +
  '.bvg-resultado{text-align:center}' +
  '.bvg-resultado .tit{font-size:1.25rem;font-weight:900;margin:6px 0 2px}' +
  '.bvg-resultado .tit.ok{color:#10b981}.bvg-resultado .tit.warn{color:#f59e0b}.bvg-resultado .tit.err{color:#ef4444}' +
  '.bvg-pares{display:flex;gap:10px;justify-content:center;margin:10px 0}' +
  '.bvg-par{width:96px}.bvg-par img{width:96px;height:96px;object-fit:cover;border-radius:14px;border:2px solid rgba(71,133,168,.55);background:#000}' +
  '.bvg-par small{display:block;margin-top:4px;font-size:.6rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:rgba(248,249,250,.55)}' +
  '.bvg-load{display:flex;flex-direction:column;align-items:center;gap:12px;padding:34px 10px;text-align:center}' +
  '.bvg-spin{width:44px;height:44px;border-radius:50%;border:4px solid rgba(71,133,168,.25);border-top-color:#6fb1d6;animation:bvgSpin 1s linear infinite}' +
  '.bvg-barra{width:100%;height:7px;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden}' +
  '.bvg-barra span{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#2F6079,#6fb1d6);transition:width .3s}' +
  '@keyframes bvgSpin{to{transform:rotate(360deg)}}' +
  '@keyframes bvgFade{from{opacity:0}to{opacity:1}}' +
  '@keyframes bvgPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}' +
  '.bvg-pop{animation:bvgPop .35s ease both}' +
  '@media (prefers-reduced-motion:reduce){#bvg-ov.on,.bvg-pop{animation:none}.bvg-spin{animation-duration:2s}}';

  /* ---------------- DESBLOQUEO CON SONRISA (interfaz propia, simple) ---------------- */
  var cssUnlock = '' +
  '#bvg-unlock{position:fixed;inset:0;z-index:4200;display:none;align-items:center;justify-content:center;padding:18px;background:radial-gradient(700px 460px at 50% -10%,rgba(71,133,168,.35),transparent 60%),rgba(8,12,17,.9);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
  '#bvg-unlock.on{display:flex;animation:bvgFade .25s ease}' +
  '.bvu-card{position:relative;width:min(92vw,340px);border-radius:28px;padding:26px 22px 20px;text-align:center;color:#f8f9fa;font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif;background:linear-gradient(180deg,rgba(28,32,38,.96),rgba(16,19,24,.96));border:1px solid rgba(111,177,214,.35);box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.04) inset;animation:bvgPop .35s ease both}' +
  'body.light .bvu-card,#bvg-unlock.claro .bvu-card{background:linear-gradient(180deg,#ffffff,#f2ede2);color:#1a232c;border-color:rgba(71,133,168,.35)}' +
  '.bvu-top{position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:space-between}' +
  '.bvu-ico{width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:inherit;cursor:pointer;font-size:14px;display:grid;place-items:center;transition:all .2s}' +
  '.bvu-ico:hover{border-color:#6fb1d6}' +
  '.bvu-kicker{font-size:.56rem;font-weight:800;letter-spacing:.3em;text-transform:uppercase;color:#6fb1d6;margin:6px 0 14px}' +
  '.bvu-ring{position:relative;width:212px;height:212px;margin:0 auto}' +
  '.bvu-ring svg{position:absolute;inset:0;transform:rotate(-90deg)}' +
  '.bvu-video{position:absolute;inset:10px;width:192px;height:192px;border-radius:50%;object-fit:cover;transform:scaleX(-1);background:#000}' +
  '.bvu-foto{position:absolute;inset:10px;width:192px;height:192px;border-radius:50%;object-fit:cover;background:#000;display:none}' +
  '.bvu-ring .track{stroke:rgba(255,255,255,.14)}' +
  '.bvu-ring .fill{stroke:#6fb1d6;stroke-linecap:round;transition:stroke-dashoffset .18s linear,stroke .3s}' +
  '.bvu-ring.ok .fill{stroke:#10b981}' +
  '.bvu-ring.ok{animation:bvgPop .35s ease}' +
  '.bvu-emoji{position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);font-size:1.6rem;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}' +
  '.bvu-h{font-size:1.22rem;font-weight:900;margin:18px 0 4px;letter-spacing:-.01em}' +
  '.bvu-p{font-size:.8rem;line-height:1.5;color:rgba(248,249,250,.62);min-height:2.4em}' +
  'body.light .bvu-p,#bvg-unlock.claro .bvu-p{color:#5b6b78}' +
  '.bvu-p b{color:#6fb1d6}' +
  '.bvu-btn{margin-top:12px;width:100%;padding:12px;border-radius:14px;border:0;cursor:pointer;font-family:inherit;font-weight:800;font-size:.88rem;color:#fff;background:linear-gradient(90deg,#4785A8,#2F6079);box-shadow:0 10px 24px rgba(71,133,168,.4);display:none}' +
  '.bvu-btn.on{display:block;animation:bvgFade .25s ease}' +
  '.bvu-btn.sec{background:transparent;border:1px solid rgba(255,255,255,.22);box-shadow:none;font-size:.74rem;color:inherit;margin-top:8px}' +
  '#bvg-unlock.claro .bvu-btn.sec{border-color:rgba(71,133,168,.4)}' +
  '.bvu-pie{margin-top:14px;font-size:.6rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:rgba(248,249,250,.4)}' +
  '#bvg-unlock.claro .bvu-pie{color:#8a97a3}' +
  '.bvu-spin{position:absolute;inset:10px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.5)}' +
  '.bvu-spin i{width:44px;height:44px;border-radius:50%;border:4px solid rgba(111,177,214,.25);border-top-color:#6fb1d6;animation:bvgSpin 1s linear infinite;display:block}' +
  '.bvu-shake{animation:bvuShake .4s ease}' +
  '@keyframes bvuShake{20%{transform:translateX(-7px)}40%{transform:translateX(7px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}' +
  '@media (prefers-reduced-motion:reduce){.bvu-card,.bvu-ring.ok{animation:none}.bvu-ring .fill{transition:none}}';

  /* ---------------- audio (ligado a eventos visibles, con mute) ---------------- */
  var ac = null, sonidosOn = true;
  try { sonidosOn = localStorage.getItem('bvg_sonido') !== 'off'; } catch (e) {}
  function beep(freq, dur, vol, cuando) {
    if (!sonidosOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state !== 'running') ac.resume().catch(function(){});
      var t = ac.currentTime + (cuando || 0);
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
    } catch (e) {}
  }
  function sonReto() { beep(880, 0.16, 0.15); }
  function sonExito() { beep(659, 0.18, 0.16); beep(880, 0.18, 0.16, 0.14); beep(1318, 0.4, 0.16, 0.28); }
  function sonError() { beep(220, 0.3, 0.14); }

  /* ---------------- carga perezosa de face-api + modelos ---------------- */
  var cargando = null, baseModelo = null;
  function cargarScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = res; s.onerror = function () { s.remove(); rej(new Error('cdn')); };
      document.head.appendChild(s);
    });
  }
  function asegurarMotor(prog) {
    if (window.faceapi && baseModelo) return Promise.resolve();
    if (cargando) return cargando;
    cargando = (async function () {
      if (!window.faceapi) {
        var ultimo = null;
        for (var i = 0; i < CDNS.length; i++) {
          try { await cargarScript(CDNS[i] + '/dist/face-api.js'); break; }
          catch (e) { ultimo = e; if (i === CDNS.length - 1) throw new Error('No se pudo cargar el motor de rostro (revisa tu conexión).'); }
        }
      }
      prog('Descargando modelos de IA (una sola vez, quedan en caché)…', 20);
      var fallos = [];
      for (var j = 0; j < CDNS.length; j++) {
        try {
          var base = CDNS[j] + '/model';
          await window.faceapi.nets.tinyFaceDetector.loadFromUri(base); prog('Detector de rostro listo', 45);
          await window.faceapi.nets.faceLandmark68Net.loadFromUri(base); prog('Puntos faciales listos', 70);
          await window.faceapi.nets.faceRecognitionNet.loadFromUri(base); prog('Reconocimiento listo', 100);
          baseModelo = base; return;
        } catch (e) { fallos.push(e); }
      }
      throw new Error('No se pudieron descargar los modelos de IA. Reintenta con mejor conexión.');
    })();
    cargando.catch(function () { cargando = null; });
    return cargando;
  }

  /* ---------------- utilidades de rostro ---------------- */
  function opts() { return new window.faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.45 }); }
  function ear(ojo) {
    function d(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    return (d(ojo[1], ojo[5]) + d(ojo[2], ojo[4])) / (2 * d(ojo[0], ojo[3]));
  }
  function sonrisa(lm) {
    var m = lm.getMouth();
    var ancho = Math.hypot(m[6].x - m[0].x, m[6].y - m[0].y);
    var alto = Math.hypot(m[9].x - m[3].x, m[9].y - m[3].y);
    return ancho > 0 ? alto / ancho : 0;
  }
  function promedioDescriptores(list) {
    var n = list.length, out = new Float32Array(128);
    for (var i = 0; i < n; i++) for (var k = 0; k < 128; k++) out[k] += list[i].descriptor[k];
    for (var k2 = 0; k2 < 128; k2++) out[k2] /= n;
    return out;
  }
  function recortarRostro(fuente, box, margen, lado) {
    var w = fuente.videoWidth || fuente.naturalWidth || fuente.width;
    var h = fuente.videoHeight || fuente.naturalHeight || fuente.height;
    var x = Math.max(0, box.x - box.width * margen), y = Math.max(0, box.y - box.height * margen);
    var cw = Math.min(w - x, box.width * (1 + margen * 2)), ch = Math.min(h - y, box.height * (1 + margen * 2));
    var c = document.createElement('canvas'); c.width = lado; c.height = lado;
    var ctx = c.getContext('2d');
    var rec = Math.min(cw, ch), sx = x + (cw - rec) / 2, sy = y + (ch - rec) / 2;
    ctx.drawImage(fuente, sx, sy, rec, rec, 0, 0, lado, lado);
    return c;
  }

  /* ---------------- UI ---------------- */
  var ov = null, resolviendo = null, stream = null, rafId = null, bucleTimer = null, dniImg = null, dniDescriptor = null;
  var modoRostro = false;
  var selfieCanvas = null, selfieDescriptor = null, ctxUsuario = null, ctxSupabase = null;
  var retos = null, ultimoTick = 0;

  function inject() {
    if (ov) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    ov = document.createElement('div'); ov.id = 'bvg-ov';
    ov.innerHTML =
      '<div id="bvg-card" role="dialog" aria-modal="true" aria-label="Verificación gratuita de identidad">' +
        '<div class="bvg-top">' +
          '<span class="bvg-logo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg></span>' +
          '<span><small>BIKAR · Identidad</small><b>Verificación de rostro</b></span>' +
                    '<button type="button" class="bvg-ico-btn" id="bvg-sonido" title="Sonido"></button>' +
          '<button type="button" class="bvg-ico-btn" id="bvg-cerrar" title="Cerrar" aria-label="Cerrar">✕</button>' +
        '</div>' +
        '<div class="bvg-scroll"><div class="bvg-steps"><span id="bvg-s1"></span><span id="bvg-s2"></span><span id="bvg-s3"></span></div><div id="bvg-cuerpo"></div></div>' +
      '</div>';
    document.body.appendChild(ov);
    document.getElementById('bvg-cerrar').addEventListener('click', function () { cerrar(false); });
    ov.addEventListener('click', function (e) { if (e.target === ov) cerrar(false); });
    var bs = document.getElementById('bvg-sonido');
    function pintarSon() { bs.textContent = sonidosOn ? '🔊' : '🔇'; bs.title = sonidosOn ? 'Silenciar' : 'Activar sonido'; }
    bs.addEventListener('click', function () { sonidosOn = !sonidosOn; try { localStorage.setItem('bvg_sonido', sonidosOn ? 'on' : 'off'); } catch (e) {} pintarSon(); if (sonidosOn) sonReto(); });
    pintarSon();
  }
  function paso(n) { for (var i = 1; i <= 3; i++) document.getElementById('bvg-s' + i).classList.toggle('on', i <= n); }
  function cuerpo(html) { document.getElementById('bvg-cuerpo').innerHTML = html; }
  function pararCamara() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (bucleTimer) { clearInterval(bucleTimer); bucleTimer = null; }
    try { if (srRec) { srRec.stop(); srRec = null; } } catch (e) {}
    try { if (vozCtx) { vozCtx.close(); vozCtx = null; analizador = null; } } catch (e) {}
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
  }
  function cerrar(resultado) {
    pararCamara();
    if (ov) ov.classList.remove('on');
    if (resolviendo) { var r = resolviendo; resolviendo = null; r(resultado); }
  }

  /* ---------------- pantalla: carga ---------------- */
  function pantallaCarga() {
    paso(1);
    cuerpo('<div class="bvg-load"><div class="bvg-spin"></div><b id="bvg-load-txt">Preparando verificación gratuita…</b>' +
      '<div class="bvg-barra"><span id="bvg-load-bar"></span></div>' +
      '<p class="bvg-p" style="margin:0">La IA se ejecuta <b>en tu dispositivo</b>. Tus fotos no salen a servicios de pago.</p></div>');
  }
  function prog(txt, pct) {
    var t = document.getElementById('bvg-load-txt'), b = document.getElementById('bvg-load-bar');
    if (t) t.textContent = txt; if (b) b.style.width = pct + '%';
  }

  /* ---------------- pantalla 1: selfie con vida ---------------- */
  /* ---------------- Paso 1: encaja tu rostro (rápido, ~3 s, sin voz) ---------------- */
  async function pantallaSelfie() {
    paso(1);
    retos = { capturando: false, hold: 0, need: 18 };
    cuerpo(
      '<h3 class="bvg-h">Paso 1 · Encaja tu rostro</h3>' +
      '<p class="bvg-p">Mira de frente y <b>encaja tu cara dentro del óvalo</b>. En cuanto esté bien ubicada, seguimos solos (≈3 segundos).</p>' +
      '<div class="bvg-camwrap"><video id="bvg-video" autoplay playsinline muted></video><canvas id="bvg-lienzo"></canvas><div class="bvg-aro" id="bvg-aro"></div><div class="bvg-cam-estado" id="bvg-cam-estado">Iniciando cámara…</div></div>' +
      '<div class="bvg-barra" style="margin-top:10px"><span id="bvg-voz-bar"></span></div>' +
      '<div class="bvg-retos"><div class="bvg-reto" id="bvg-r1" style="flex:1"><span class="pt" id="bvg-r1n">🙂</span> <span id="bvg-r1txt">Centra tu rostro en el óvalo…</span></div></div>' +
      '<button type="button" class="bvg-btn sec bvg-file" id="bvg-selfie-archivo">Sin cámara: subir una selfie<input type="file" accept="image/*" id="bvg-selfie-file"></button>' +
      '<div class="bvg-nota">Solo necesitamos ver tu rostro bien encuadrado. No se pide voz, ni sonrisa, ni parpadeo.</div>'
    );
    document.getElementById('bvg-selfie-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = '';
      if (f) selfieDesdeArchivo(f);
    });
    var camPromise = navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    try {
      stream = await camPromise;
      var v = document.getElementById('bvg-video');
      v.srcObject = stream; await v.play().catch(function(){});
      document.getElementById('bvg-cam-estado').textContent = 'Preparando detección…';
    } catch (e) {
      var est0 = document.getElementById('bvg-cam-estado');
      if (est0) est0.textContent = 'Cámara no disponible: usa “subir una selfie”.';
      return;
    }
    try {
      await asegurarMotor(function (t, p) {
        var el = document.getElementById('bvg-cam-estado');
        if (el) el.textContent = 'Cargando detección… ' + p + '%';
        var bar = document.getElementById('bvg-voz-bar'); if (bar) bar.style.width = (p * 0.25) + '%';
      });
    } catch (e) {
      cuerpo('<div class="bvg-resultado"><div class="tit err">Sin conexión al motor de IA</div>' +
        '<p class="bvg-p" style="text-align:center">' + ((e && e.message) || 'No se pudo cargar') + '</p>' +
        '<button type="button" class="bvg-btn" id="bvg-reint">Reintentar</button>' +
        '<button type="button" class="bvg-btn sec" id="bvg-omit">Continuar sin verificar (se pedirá luego)</button></div>');
      document.getElementById('bvg-reint').addEventListener('click', function () { pantallaSelfie(); });
      document.getElementById('bvg-omit').addEventListener('click', function () { cerrar(true); });
      return;
    }
    document.getElementById('bvg-cam-estado').textContent = 'Encaja tu rostro en el óvalo';
    bucleVida();
  }
  function bucleVida() {
    var v = document.getElementById('bvg-video'), c = document.getElementById('bvg-lienzo');
    if (!v || !c) return;
    var tick = async function () {
      var ahora = Date.now();
      if (!v.videoWidth || ahora - ultimoTick < 150) return;
      ultimoTick = ahora;
      try {
        var det = await window.faceapi.detectSingleFace(v, opts()).withFaceLandmarks();
        var ctx = c.getContext('2d');
        c.width = v.videoWidth; c.height = v.videoHeight;
        ctx.clearRect(0, 0, c.width, c.height);
        var est = document.getElementById('bvg-cam-estado'), aro = document.getElementById('bvg-aro');
        var bar = document.getElementById('bvg-voz-bar'), r1 = document.getElementById('bvg-r1'), r1t = document.getElementById('bvg-r1txt'), r1n = document.getElementById('bvg-r1n');
        if (!det) {
          retos.hold = Math.max(0, retos.hold - 2);
          if (aro) aro.classList.remove('ok');
          if (est) est.textContent = 'No veo tu rostro: acércate a la cámara';
          if (r1t) r1t.textContent = 'Buscando tu rostro…';
          if (bar) bar.style.width = (25 + Math.min(1, retos.hold / retos.need) * 75) + '%';
          return;
        }
        var box = det.detection.box;
        var w = v.videoWidth, h = v.videoHeight;
        var cx = box.x + box.width / 2, cy = box.y + box.height / 2;
        var tam = box.width / w;
        var centradoX = Math.abs(cx - w * 0.5) < w * 0.18;
        var centradoY = Math.abs(cy - h * 0.47) < h * 0.20;
        var tamOk = tam >= 0.30 && tam <= 0.80;
        var bien = centradoX && centradoY && tamOk;
        ctx.strokeStyle = bien ? 'rgba(16,185,129,.95)' : 'rgba(111,177,214,.9)';
        ctx.lineWidth = 3; ctx.strokeRect(box.x, box.y, box.width, box.height);
        if (aro) aro.classList.toggle('ok', bien);
        var msg;
        if (!tamOk) msg = tam < 0.30 ? 'Acércate un poco más' : 'Aléjate un poco';
        else if (!centradoX || !centradoY) msg = 'Centra tu rostro en el óvalo';
        else msg = '¡Así! Mantén un momento…';
        if (bien) retos.hold++; else retos.hold = Math.max(0, retos.hold - 1);
        var prog = Math.min(1, retos.hold / retos.need);
        if (bar) bar.style.width = (25 + prog * 75) + '%';
        if (est) est.textContent = prog >= 1 ? '¡Listo! Capturando…' : msg;
        if (r1t) r1t.textContent = prog >= 1 ? 'Rostro confirmado ✓' : msg;
        if (r1n) r1n.textContent = prog >= 1 ? '✓' : (bien ? '😃' : '🙂');
        if (r1) r1.classList.toggle('hecho', bien);
        if (prog >= 1 && !retos.capturando) {
          retos.capturando = true;
          if (bucleTimer) { clearInterval(bucleTimer); bucleTimer = null; }
          await capturarSelfieEnVivo(v);
        }
      } catch (err) { /* frame ignorado */ }
    };
    if (bucleTimer) clearInterval(bucleTimer);
    bucleTimer = setInterval(tick, 150);
  }
  async function capturarSelfieEnVivo(v) {
    var descs = [], mejorBox = null, frame = null;
    for (var i = 0; i < 3; i++) {
      var det = await window.faceapi.detectSingleFace(v, opts()).withFaceLandmarks().withFaceDescriptor();
      if (det) { descs.push(det); mejorBox = det.detection.box; }
      await new Promise(function (r) { setTimeout(r, 180); });
    }
    if (!descs.length) { retos.capturando = false; return; }
    frame = document.createElement('canvas');
    frame.width = v.videoWidth; frame.height = v.videoHeight;
    var fx = frame.getContext('2d');
    fx.translate(frame.width, 0); fx.scale(-1, 1); // enderezar el espejo para la evidencia
    fx.drawImage(v, 0, 0);
    var boxEspejo = { x: frame.width - mejorBox.x - mejorBox.width, y: mejorBox.y, width: mejorBox.width, height: mejorBox.height };
    selfieCanvas = recortarRostro(frame, boxEspejo, 0.45, 320);
    selfieDescriptor = promedioDescriptores(descs);
    pararCamara();
    sonExito();
    if (modoRostro) verificarSoloRostro(); else pantallaDni(true);
  }
  function selfieDesdeArchivo(file) {
    var reader = new FileReader();
    reader.onload = function (evt) {
      var img = new Image();
      img.onload = async function () {
        try {
          prog('Analizando tu selfie…', 60);
          var det = await window.faceapi.detectSingleFace(img, opts()).withFaceLandmarks().withFaceDescriptor();
          if (!det) { alertBIKA('No se detectó un rostro en la foto. Prueba otra con buena luz.'); return; }
          selfieCanvas = recortarRostro(img, det.detection.box, 0.45, 320);
          selfieDescriptor = det.descriptor;
          pararCamara();
          if (modoRostro) verificarSoloRostro(); else pantallaDni(false); // sin prueba de vida → revisión
        } catch (e) { alertBIKA('No se pudo analizar la foto.'); }
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
  }
  function alertBIKA(msg) {
    var est = document.getElementById('bvg-cam-estado');
    if (est) est.textContent = msg; else window.alert(msg);
    sonError();
  }

  /* ---------------- pantalla 2: DNI ---------------- */
  var vidaOk = true;
  function pantallaDni(conVida) {
    vidaOk = !!conVida; paso(2); dniImg = null; dniDescriptor = null;
    cuerpo(
      '<h3 class="bvg-h">Paso 2 · Foto de tu DNI</h3>' +
      '<p class="bvg-p">Sube o toma una foto de la <b>cara frontal de tu documento</b> donde se vea tu rostro. Se compara contigo <b>en tu dispositivo</b>.</p>' +
      '<div class="bvg-dni-prev" id="bvg-dni-prev"><div class="vacio">Aún no hay documento<br>PNG o JPG, nítido y sin reflejos</div></div>' +
      '<div id="bvg-dni-estado"></div>' +
      '<button type="button" class="bvg-btn bvg-file">Subir foto del DNI<input type="file" accept="image/*" id="bvg-dni-file"></button>' +
      '<button type="button" class="bvg-btn sec bvg-file">Tomar foto con la cámara<input type="file" accept="image/*" capture="environment" id="bvg-dni-cam"></button>' +
      '<button type="button" class="bvg-btn" id="bvg-comparar" disabled>Comparar rostro con DNI</button>' +
      (!vidaOk ? '<div class="bvg-nota warn">Selfie por archivo: sin prueba de vida, el resultado quedará <b>en revisión</b> como máximo.</div>' : '')
    );
    function alArchivo(e) {
      var f = e.target.files && e.target.files[0]; e.target.value = '';
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function (evt) {
        var img = new Image();
        img.onload = async function () {
          dniImg = img;
          document.getElementById('bvg-dni-prev').innerHTML = '';
          document.getElementById('bvg-dni-prev').appendChild(img);
          var est = document.getElementById('bvg-dni-estado');
          est.innerHTML = '<span class="bvg-chip warn">Buscando rostro en el documento…</span>';
          try {
            var det = await window.faceapi.detectSingleFace(img, opts()).withFaceLandmarks().withFaceDescriptor();
            if (!det) {
              dniDescriptor = null;
              est.innerHTML = '<span class="bvg-chip err">No se ve un rostro en el DNI</span><div class="bvg-nota warn">Acerca la cámara al retrato del documento, evita reflejos y sube una foto más nítida (o recorta la imagen al carnet).</div>';
              document.getElementById('bvg-comparar').disabled = true;
              sonError();
              return;
            }
            dniDescriptor = det.descriptor;
            var px = Math.round(det.detection.box.width);
            est.innerHTML = '<span class="bvg-chip ok">Rostro detectado ✓ (' + px + ' px)</span>' + (px < 70 ? '<span class="bvg-chip warn">Foto pequeña: mejor si te acercas más</span>' : '');
            document.getElementById('bvg-comparar').disabled = false;
            sonReto();
          } catch (err) {
            est.innerHTML = '<span class="bvg-chip err">No se pudo analizar el documento</span>';
          }
        };
        img.src = evt.target.result;
      };
      rd.readAsDataURL(f);
    }
    document.getElementById('bvg-dni-file').addEventListener('change', alArchivo);
    document.getElementById('bvg-dni-cam').addEventListener('change', alArchivo);
    document.getElementById('bvg-comparar').addEventListener('click', comparar);
  }

  /* ---------------- pantalla 3: resultado ---------------- */
  async function comparar() {
    paso(3);
    cuerpo('<div class="bvg-load"><div class="bvg-spin"></div><b>Comparando tu rostro con el documento…</b><p class="bvg-p" style="margin:0">Cálculo local de 128 puntos biométricos</p></div>');
    await new Promise(function (r) { setTimeout(r, 350); });
    var dist = window.faceapi.euclideanDistance(selfieDescriptor, dniDescriptor);
    var estado = dist <= UMBRAL_OK ? 'aprobado' : (dist <= UMBRAL_REVISION ? 'revision' : 'rechazado');
    if (!vidaOk && estado === 'aprobado') estado = 'revision';
    var similitud = Math.max(0, Math.min(100, Math.round((1 - dist / 0.8) * 100)));
    var guardado = await guardarResultado(estado, dist);
    pintarResultado(estado, similitud, dist, guardado);
  }
  async function guardarResultado(estado, dist) {
    var u = ctxUsuario || {}, sb = ctxSupabase;
    var doc = String(u.numero_documento || '').trim();
    var selfieUrl = null;
    try {
      if (selfieCanvas && sb) {
        var blob = await new Promise(function (r) { selfieCanvas.toBlob(r, 'image/jpeg', 0.82); });
        if (blob) {
          var ruta = 'kyc-gratis/' + (doc || u.id || 'user') + '_' + Date.now() + '.jpg';
          var up = await sb.storage.from('fotos-perfil').upload(ruta, blob, { contentType: 'image/jpeg', upsert: true });
          if (!up.error) {
            var pu = sb.storage.from('fotos-perfil').getPublicUrl(ruta);
            selfieUrl = pu && pu.data ? pu.data.publicUrl : null;
          }
        }
      }
    } catch (e) {}
    var patch = {
      kyc_gratis_estado: estado,
      kyc_gratis_score: Math.round(dist * 10000) / 10000,
      kyc_gratis_fecha: new Date().toISOString()
    };
    if (selfieUrl) patch.kyc_gratis_selfie = selfieUrl;
    try {
      if (sb && estado !== 'rechazado') {
        var q = sb.from('usuarios').update(patch);
        q = doc ? q.eq('numero_documento', doc) : q.eq('id', u.id);
        var r = await q;
        if (r.error) throw r.error;
      }
    } catch (e) {
      try { localStorage.setItem(K_LOCAL + (doc || u.id || 'x'), JSON.stringify({ estado: estado, dist: dist, ts: Date.now() })); } catch (e2) {}
      return { ok: false, motivo: (e && e.message) || 'sin columnas' };
    }
    if (estado !== 'rechazado') { try { localStorage.setItem(K_LOCAL + (doc || u.id || 'x'), JSON.stringify({ estado: estado, dist: dist, ts: Date.now() })); } catch (e3) {} guardarReferenciaLocal(); }
    return { ok: true };
  }
  function gaugeSVG(pct, color) {
    var r = 52, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
    return '<svg class="bvg-gauge" viewBox="0 0 140 140">' +
      '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="12"/>' +
      '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + off + '" transform="rotate(-90 70 70)" style="transition:stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)"/>' +
      '<text x="70" y="66" text-anchor="middle" font-size="26" font-weight="900" fill="#f8f9fa">' + pct + '%</text>' +
      '<text x="70" y="88" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="2" fill="rgba(248,249,250,.55)">SIMILITUD</text></svg>';
  }
  function pintarResultado(estado, pct, dist, guardado) {
    var color = estado === 'aprobado' ? '#10b981' : estado === 'revision' ? '#f59e0b' : '#ef4444';
    var tit = estado === 'aprobado' ? '¡Identidad verificada!' : estado === 'revision' ? 'Verificación en revisión' : 'No coincide';
    var msg = estado === 'aprobado'
      ? 'Tu rostro coincide con tu documento. Esta verificación vale para <b>todos tus roles</b> (pasajero, conductor y comercio).'
      : estado === 'revision'
      ? 'Tu rostro es similar al del documento. Puedes usar BIKAR; quedará marcada para una revisión rápida.'
      : 'El rostro no coincide con el del documento. Reintenta con mejor luz, sin lentes, y un DNI nítido.';
    var selfie = selfieCanvas ? selfieCanvas.toDataURL('image/jpeg', 0.8) : '';
    cuerpo(
      '<div class="bvg-resultado bvg-pop">' +
      gaugeSVG(pct, color) +
      '<div class="tit ' + (estado === 'aprobado' ? 'ok' : estado === 'revision' ? 'warn' : 'err') + '">' + tit + '</div>' +
      '<p class="bvg-p" style="text-align:center">' + msg + '</p>' +
      '<div class="bvg-pares">' +
        (selfie ? '<div class="bvg-par"><img src="' + selfie + '" alt="Tu selfie"><small>En vivo</small></div>' : '') +
        (dniImg ? '<div class="bvg-par"><img src="' + dniImg.src + '" alt="Documento"><small>Documento</small></div>' : '') +
      '</div>' +
      '<span class="bvg-chip ' + (estado === 'aprobado' ? 'ok' : estado === 'revision' ? 'warn' : 'err') + '">distancia ' + dist.toFixed(3) + ' · umbral ' + UMBRAL_OK.toFixed(2) + '</span>' +
      (!guardado.ok && estado !== 'rechazado' ? '<div class="bvg-nota warn">Resultado guardado en este dispositivo. Para que valga en todos: ejecuta <b>bikar-verificacion-gratis.sql</b> en Supabase.</div>' : '') +
      (estado === 'rechazado'
        ? '<button type="button" class="bvg-btn" id="bvg-reintentar">Reintentar verificación</button>'
        : '<button type="button" class="bvg-btn ok" id="bvg-entrar">Continuar a BIKAR</button>') +
      '<button type="button" class="bvg-btn sec" id="bvg-salir">' + (estado === 'rechazado' ? 'Ahora no' : 'Cerrar') + '</button>' +
      '</div>'
    );
    if (estado === 'aprobado') sonExito(); else if (estado === 'rechazado') sonError(); else sonReto();
    var ent = document.getElementById('bvg-entrar');
    if (ent) ent.addEventListener('click', function () { cerrar(true); });
    var rei = document.getElementById('bvg-reintentar');
    if (rei) rei.addEventListener('click', function () { pantallaSelfie(); });
    document.getElementById('bvg-salir').addEventListener('click', function () { cerrar(estado !== 'rechazado'); });
  }

  /* ---------------- MODO SOLO-ROSTRO (desbloqueo al reabrir la app) ---------------- */
  function claveRostroRef() {
    var u = ctxUsuario || {};
    return 'bikar_rostro_ref_' + (String(u.numero_documento || '').trim() || u.id || 'x');
  }
  function guardarReferenciaLocal() {
    try {
      if (!selfieDescriptor) return;
      localStorage.setItem(claveRostroRef(), JSON.stringify({ v: Array.prototype.slice.call(selfieDescriptor), ts: Date.now() }));
    } catch (e) {}
  }
  function referenciaLocal() {
    try {
      var r = JSON.parse(localStorage.getItem(claveRostroRef()) || 'null');
      if (r && r.v && r.v.length === 128) return new Float32Array(r.v);
    } catch (e) {}
    return null;
  }
  async function descriptorDeUrl(url) {
    if (!url) return null;
    var img = await new Promise(function (res) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () { res(im); }; im.onerror = function () { res(null); };
      im.src = url;
    });
    if (!img) return null;
    try {
      var det = await window.faceapi.detectSingleFace(img, opts()).withFaceLandmarks().withFaceDescriptor();
      return det ? det.descriptor : null;
    } catch (e) { return null; }
  }
  async function obtenerReferenciasRostro() {
    var refs = [];
    var u = ctxUsuario || {};
    var local = referenciaLocal(); if (local) refs.push(local);
    var url = u.kyc_gratis_selfie;
    if (!url && ctxSupabase) {
      try {
        var q = ctxSupabase.from('usuarios').select('kyc_gratis_selfie');
        var doc = String(u.numero_documento || '').trim();
        q = doc ? q.eq('numero_documento', doc) : q.eq('id', u.id);
        var r = await q.limit(5);
        var filas = (r && r.data) || [];
        for (var i = 0; i < filas.length; i++) { if (filas[i].kyc_gratis_selfie) { url = filas[i].kyc_gratis_selfie; break; } }
      } catch (e) {}
    }
    var rem = await descriptorDeUrl(url); if (rem) refs.push(rem);
    return refs;
  }
  async function verificarSoloRostro() {
    paso(3);
    cuerpo('<div class="bvg-load"><div class="bvg-spin"></div><b>Comparando con tu rostro registrado…</b><p class="bvg-p" style="margin:0">Desbloqueo de BIKAR · solo rostro, sin documento</p></div>');
    var refs = await obtenerReferenciasRostro();
    if (!refs.length) { pantallaSinReferencia(); return; }   // JAMÁS pide el DNI al reabrir
    var dist = Infinity;
    for (var i = 0; i < refs.length; i++) {
      var d = window.faceapi.euclideanDistance(selfieDescriptor, refs[i]);
      if (d < dist) dist = d;
    }
    if (dist <= UMBRAL_REVISION) guardarReferenciaLocal();
    var ok = dist <= UMBRAL_REVISION;
    var pct = Math.max(0, Math.min(100, Math.round((1 - dist / 0.8) * 100)));
    var selfie = selfieCanvas ? selfieCanvas.toDataURL('image/jpeg', 0.8) : '';
    cuerpo('<div class="bvg-resultado bvg-pop">' + gaugeSVG(pct, ok ? '#10b981' : '#ef4444') +
      '<div class="tit ' + (ok ? 'ok' : 'err') + '">' + (ok ? '¡Hola de nuevo! ✓' : 'No coincide tu rostro') + '</div>' +
      '<p class="bvg-p" style="text-align:center">' + (ok ? 'Identidad confirmada. Entrando a BIKAR…' : 'Reintenta con buena luz y mirando de frente.') + '</p>' +
      (selfie ? '<div class="bvg-pares"><div class="bvg-par"><img src="' + selfie + '"><small>Ahora</small></div></div>' : '') +
      (ok ? '<button type="button" class="bvg-btn ok" id="bvg-entrar">Continuar</button>'
          : '<button type="button" class="bvg-btn" id="bvg-reintentar">Reintentar</button>') +
      '<button type="button" class="bvg-btn sec" id="bvg-salir">Cerrar</button></div>');
    if (ok) sonExito(); else sonError();
    var ent = document.getElementById('bvg-entrar');
    if (ent) ent.addEventListener('click', function () { cerrar(true); });
    var rei = document.getElementById('bvg-reintentar');
    if (rei) rei.addEventListener('click', function () { pantallaSelfie(); });
    document.getElementById('bvg-salir').addEventListener('click', function () { cerrar(ok); });
    if (ok) setTimeout(function () { if (resolviendo) cerrar(true); }, 1400);
  }

  function pantallaSinReferencia() {
    cuerpo('<div class="bvg-resultado bvg-pop">' +
      '<div class="tit warn">Falta tu rostro de referencia</div>' +
      '<p class="bvg-p" style="text-align:center">No encuentro tu verificación inicial en este dispositivo ni en tu cuenta. Para el desbloqueo diario <b>solo se usa tu rostro</b>; la verificación completa con documento se hace <b>una sola vez</b>.</p>' +
      '<button type="button" class="bvg-btn" id="bvg-full">Hacer la verificación completa (una sola vez)</button>' +
      '<button type="button" class="bvg-btn sec" id="bvg-salir">Ahora no</button></div>');
    document.getElementById('bvg-full').addEventListener('click', function () { modoRostro = false; pantallaSelfie(); });
    document.getElementById('bvg-salir').addEventListener('click', function () { cerrar(false); });
  }

  /* ---------------- Desbloqueo con sonrisa: una sola acción, sin DNI ---------------- */
  var uOv = null, uStream = null, uTimer = null, uResolviendo = null, uHold = 0, uFallos = 0, uCerrado = false;
  function uCerrar(val) {
    if (uCerrado) return; uCerrado = true;
    if (uTimer) { clearInterval(uTimer); uTimer = null; }
    if (uStream) { uStream.getTracks().forEach(function (t) { t.stop(); }); uStream = null; }
    if (uOv) uOv.classList.remove('on');
    if (uResolviendo) { var r = uResolviendo; uResolviendo = null; r(val); }
  }
  function uTema() {
    return document.body.classList.contains('light') || (!document.body.classList.contains('dark-mode') && !document.body.classList.contains('dark-theme'));
  }
  function uSet(prog, txt, emoji) {
    var C = 2 * Math.PI * 100;
    var f = document.getElementById('bvu-fill'); if (f) { f.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(1, prog))); }
    var p = document.getElementById('bvu-p'); if (p && txt != null) p.innerHTML = txt;
    var e = document.getElementById('bvu-emoji'); if (e && emoji != null) e.textContent = emoji;
  }
  async function uGuardarReferenciaNueva() {
    guardarReferenciaLocal();
    try {
      if (!ctxSupabase || !selfieCanvas) return;
      var u = ctxUsuario || {}; var doc = String(u.numero_documento || '').trim();
      var blob = await new Promise(function (r) { selfieCanvas.toBlob(r, 'image/jpeg', 0.82); });
      if (!blob) return;
      var ruta = 'kyc-gratis/unlock_' + (doc || u.id || 'user') + '_' + Date.now() + '.jpg';
      var up = await ctxSupabase.storage.from('fotos-perfil').upload(ruta, blob, { contentType: 'image/jpeg', upsert: true });
      if (up.error) return;
      var pu = ctxSupabase.storage.from('fotos-perfil').getPublicUrl(ruta);
      var url = pu && pu.data && pu.data.publicUrl; if (!url) return;
      var q = ctxSupabase.from('usuarios').update({ kyc_gratis_selfie: url }).is('kyc_gratis_selfie', null);
      q = doc ? q.eq('numero_documento', doc) : q.eq('id', u.id);
      await q;
    } catch (e) {}
  }
  async function uCapturarYEntrar(video, refs) {
    var ring = document.getElementById('bvu-ring'); if (ring) ring.classList.add('ok');
    uSet(1, refs.length ? 'Comparando…' : 'Guardando tu rostro de desbloqueo…', '✅');
    sonReto();
    var descs = [];
    for (var i = 0; i < 2; i++) {
      try { var d = await window.faceapi.detectSingleFace(video, opts()).withFaceLandmarks().withFaceDescriptor(); if (d) descs.push(d); } catch (e) {}
      await new Promise(function (r) { setTimeout(r, 140); });
    }
    if (!descs.length) { uFallo('Acércate un poco más y sonríe de nuevo'); return; }
    var desc = promedioDescriptores(descs);
    var frame = document.createElement('canvas'); frame.width = video.videoWidth; frame.height = video.videoHeight;
    var fx = frame.getContext('2d'); fx.translate(frame.width, 0); fx.scale(-1, 1); fx.drawImage(video, 0, 0);
    var box = descs[0].detection.box; var boxE = { x: frame.width - box.x - box.width, y: box.y, width: box.width, height: box.height };
    selfieDescriptor = desc; selfieCanvas = recortarRostro(frame, boxE, 0.45, 320);
    var foto = document.getElementById('bvu-foto'); if (foto) { foto.src = selfieCanvas.toDataURL('image/jpeg', 0.85); foto.style.display = 'block'; }
    if (!refs.length) {
      await uGuardarReferenciaNueva();
      if (uTimer) { clearInterval(uTimer); uTimer = null; }
      document.getElementById('bvu-h').textContent = '¡Rostro registrado! ✓';
      uSet(1, 'Desde ahora, al abrir BIKAR solo <b>sonríes</b> y entras.', '😊');
      sonExito(); setTimeout(function () { uCerrar(true); }, 1100); return;
    }
    var dist = Infinity; for (var k = 0; k < refs.length; k++) { var dd = window.faceapi.euclideanDistance(desc, refs[k]); if (dd < dist) dist = dd; }
    if (dist <= UMBRAL_REVISION) {
      guardarReferenciaLocal();
      if (uTimer) { clearInterval(uTimer); uTimer = null; }
      document.getElementById('bvu-h').textContent = '¡Hola de nuevo!';
      uSet(1, 'Entrando a BIKAR…', '😊'); sonExito();
      setTimeout(function () { uCerrar(true); }, 900);
    } else {
      uFallos++;
      if (uFallos >= 3) {
        uSet(0, 'No logro reconocerte. Puedes reintentar o hacer la verificación completa una sola vez.', '🤔');
        var bFull = document.getElementById('bvu-full'); if (bFull) bFull.classList.add('on');
      } else uFallo('No te reconocí. Mira de frente, con luz, y sonríe 😊');
    }
  }
  function uFallo(msg) {
    var card = document.querySelector('.bvu-card'); if (card) { card.classList.remove('bvu-shake'); void card.offsetWidth; card.classList.add('bvu-shake'); }
    var ring = document.getElementById('bvu-ring'); if (ring) ring.classList.remove('ok');
    uHold = 0; sonError(); uSet(0, msg, '😊');
  }
  function abrirDesbloqueoSonrisa() {
    uCerrado = false; uHold = 0; uFallos = 0;
    if (!uOv) {
      var st = document.createElement('style'); st.textContent = cssUnlock; document.head.appendChild(st);
      uOv = document.createElement('div'); uOv.id = 'bvg-unlock';
      var C = 2 * Math.PI * 100;
      uOv.innerHTML =
        '<div class="bvu-card">' +
          '<div class="bvu-top"><button type="button" class="bvu-ico" id="bvu-son" title="Sonido"></button><button type="button" class="bvu-ico" id="bvu-x" title="Cerrar">✕</button></div>' +
          '<div class="bvu-kicker">BIKAR · Desbloqueo con sonrisa</div>' +
          '<div class="bvu-ring" id="bvu-ring">' +
            '<svg width="212" height="212" viewBox="0 0 212 212"><circle class="track" cx="106" cy="106" r="100" fill="none" stroke-width="7"/><circle class="fill" id="bvu-fill" cx="106" cy="106" r="100" fill="none" stroke-width="7" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/></svg>' +
            '<video class="bvu-video" id="bvu-video" autoplay playsinline muted></video>' +
            '<img class="bvu-foto" id="bvu-foto" alt="Tu rostro">' +
            '<div class="bvu-spin" id="bvu-spin"><i></i></div>' +
            '<span class="bvu-emoji" id="bvu-emoji">😊</span>' +
          '</div>' +
          '<div class="bvu-h" id="bvu-h">Sonríe para entrar</div>' +
          '<p class="bvu-p" id="bvu-p">Preparando cámara…</p>' +
          '<button type="button" class="bvu-btn" id="bvu-retry">Reintentar</button>' +
          '<button type="button" class="bvu-btn sec" id="bvu-full">Verificación completa (una sola vez)</button>' +
          '<button type="button" class="bvu-btn sec" id="bvu-salir">Cerrar sesión</button>' +
          '<div class="bvu-pie">Solo tu sonrisa · sin documento · sin parpadeo</div>' +
        '</div>';
      document.body.appendChild(uOv);
      var bs = document.getElementById('bvu-son');
      var pint = function () { bs.textContent = sonidosOn ? '🔊' : '🔇'; };
      bs.addEventListener('click', function () { sonidosOn = !sonidosOn; try { localStorage.setItem('bvg_sonido', sonidosOn ? 'on' : 'off'); } catch (e) {} pint(); if (sonidosOn) sonReto(); });
      pint();
      document.getElementById('bvu-x').addEventListener('click', function () { uCerrar(false); });
      document.getElementById('bvu-salir').addEventListener('click', function () { try { localStorage.removeItem('bikar_usuario'); sessionStorage.removeItem('bikar_face_ok'); } catch (e) {} uCerrar(false); location.href = 'index.html'; });
      document.getElementById('bvu-retry').addEventListener('click', function () { location.reload(); });
      document.getElementById('bvu-full').addEventListener('click', function () {
        uCerrar(true); // permite entrar y lanza el flujo completo una vez
        modoRostro = false; inject(); ov.classList.add('on'); pantallaCarga();
        asegurarMotor(prog).then(function () { pantallaSelfie(); }).catch(function () {});
      });
    }
    uOv.classList.toggle('claro', uTema());
    uOv.classList.add('on');
    var spin = document.getElementById('bvu-spin'); if (spin) spin.style.display = 'grid';
    uSet(0, 'Preparando cámara…', '😊');
    document.getElementById('bvu-h').textContent = 'Sonríe para entrar';
    var foto0 = document.getElementById('bvu-foto'); if (foto0) foto0.style.display = 'none';
    var bF = document.getElementById('bvu-full'); if (bF) bF.classList.remove('on');
    var bR = document.getElementById('bvu-retry'); if (bR) bR.classList.remove('on');
    (async function () {
      try {
        await asegurarMotor(function (t, p) { uSet(p / 100 * 0.5, 'Cargando IA… ' + p + '%', '😊'); });
        var refs = await obtenerReferenciasRostro();
        uStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } }, audio: false });
        var video = document.getElementById('bvu-video'); video.srcObject = uStream; await video.play().catch(function () {});
        if (spin) spin.style.display = 'none';
        uSet(0, refs.length ? 'Mira de frente y <b>sonríe</b> 😊' : 'Primera vez aquí: <b>sonríe</b> y guardo tu rostro para las próximas veces', '😊');
        var ultimo = 0, ocupado = false;
        uTimer = setInterval(async function () {
          if (ocupado || uCerrado || uHold < 0 || !video.videoWidth) return;
          var now = Date.now(); if (now - ultimo < 170) return; ultimo = now; ocupado = true;
          try {
            var det = await window.faceapi.detectSingleFace(video, opts()).withFaceLandmarks();
            if (!det) { uHold = 0; uSet(0, 'Acércate: no veo tu rostro', '🙂'); return; }
            if (det.detection.box.width < video.videoWidth * 0.22) { uHold = 0; uSet(0.1, 'Un poco más cerca…', '🙂'); return; }
            var r = sonrisa(det.landmarks);
            if (r > 0.40) { uHold++; uSet(0.15 + (uHold / 4) * 0.85, '¡Esa sonrisa! 😄', '😄'); }
            else { uHold = Math.max(0, uHold - 1); uSet(0.15, 'Mira de frente y <b>sonríe</b> 😊', '😊'); }
            if (uHold >= 4) { uHold = -999; await uCapturarYEntrar(video, refs); }
          } catch (e) {} finally { ocupado = false; }
        }, 120);
      } catch (e) {
        if (spin) spin.style.display = 'none';
        var sinCam = /Permission|NotFound|NotAllowed|getUserMedia/i.test(String(e && e.name || '') + String(e && e.message || ''));
        document.getElementById('bvu-h').textContent = sinCam ? 'Sin cámara disponible' : 'No se pudo iniciar';
        uSet(0, sinCam ? 'Este equipo no tiene cámara o no dio permiso. Puedes entrar (tu cuenta ya está verificada) o usar tu celular.' : ((e && e.message) || 'Reintenta con mejor conexión.'), '📷');
        var bR2 = document.getElementById('bvu-retry'); if (bR2) { bR2.textContent = sinCam ? 'Entrar sin cámara' : 'Reintentar'; bR2.classList.add('on'); bR2.onclick = sinCam ? function () { uCerrar(true); } : function () { location.reload(); }; }
      }
    })();
    return new Promise(function (r) { uResolviendo = r; });
  }

  /* ---------------- API pública ---------------- */
  window.BikarVerificacionGratis = {
    UMBRAL_OK: UMBRAL_OK,
    abrir: function (ctx) {
      ctxUsuario = (ctx && ctx.usuario) || {};
      ctxSupabase = ctx && ctx.supabase;
      modoRostro = !!(ctx && ctx.modo === 'rostro');
      if (modoRostro) return abrirDesbloqueoSonrisa();
      inject();
      ov.classList.add('on');
      pantallaSelfie();
      return new Promise(function (r) { resolviendo = r; });
    }
  };
})();

/* ==========================================================================
   PÁRAMO OCOYOACAC · «Cota 0»  —  JS vanilla, sin dependencias
   Principio: el CSS base muestra todo; aquí solo se añaden mejoras y cada
   módulo va aislado en try/catch para que uno que falle no rompa a los demás.
   ========================================================================== */

/* Única fuente del número de WhatsApp (formato internacional sin «+»). */
const WHATSAPP_NUMBER = "527221560925";

(function () {
  'use strict';

  var doc = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var safe = function (name, fn) { try { fn(); } catch (e) { if (window.console) console.warn('[' + name + ']', e); } };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var vw = window.innerWidth, vh = window.innerHeight;

  doc.classList.add('js-ready', 'is-loading');

  /* ---------------------------------------------------------------- WhatsApp */
  var waLink = function (msg) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg || '');
  };
  safe('whatsapp', function () {
    var links = $$('a[data-wa]');
    if (!WHATSAPP_NUMBER) {
      links.forEach(function (a) { a.classList.add('wa-off'); });
      var f = $('#form'); if (f) f.classList.add('wa-off');
      var fl = $('#waFloat'); if (fl) fl.classList.add('wa-off');
      return;
    }
    links.forEach(function (a) {
      a.setAttribute('href', waLink(a.getAttribute('data-wa-msg') || ''));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
    $$('[data-tel]').forEach(function (a) { a.setAttribute('href', 'tel:+' + WHATSAPP_NUMBER); });
  });

  /* ---------------------------------------------------------------- Cargador */
  safe('loader', function () {
    var ld = $('#loader'), num = $('#ldNum');
    var t0 = performance.now();
    (function tick(now) {
      var p = clamp((now - t0) / 1700);
      if (num) num.textContent = ('00' + Math.round(p * 100)).slice(-3);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    setTimeout(function () {
      if (ld) ld.classList.add('is-done');
      doc.classList.remove('is-loading');
      doc.classList.add('is-ready');
    }, 1800);
    setTimeout(function () { if (ld) ld.classList.add('is-gone'); }, 2380);
  });

  /* ---------------------------------------------------------------- Utilidades de texto */
  function splitWords(root, wrap) {
    var idx = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(' '));
            else frag.appendChild(wrap(p, idx++));
          });
          ch.parentNode.replaceChild(frag, ch);
        } else if (ch.nodeType === 1) { walk(ch); }
      });
    })(root);
    return idx;
  }
  safe('split', function () {
    $$('[data-split]').forEach(function (el) {
      splitWords(el, function (w, i) {
        var o = document.createElement('span'); o.className = 'wd';
        var s = document.createElement('span'); s.style.setProperty('--wi', i); s.textContent = w;
        o.appendChild(s); return o;
      });
    });
  });

  /* ---------------------------------------------------------------- Contadores */
  function fmt(v, dec, prefix) {
    var s = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
    return (prefix || '') + s;
  }
  function count(el) {
    if (el._counted) return; el._counted = true;
    var end = parseFloat(el.getAttribute('data-count')); if (isNaN(end)) return;
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10), prefix = el.getAttribute('data-prefix') || '';
    if (reduce) return;
    var t0 = performance.now(), dur = 1400;
    (function step(now) {
      var p = clamp((now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(end * e, dec, prefix);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(end, dec, prefix);
    })(t0);
  }

  /* ---------------------------------------------------------------- Revelados (IO + respaldo por geometría) */
  var targets = [];
  function show(el) {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    if (el.hasAttribute('data-count')) count(el);
    $$('[data-count]', el).forEach(count);
  }
  safe('reveal', function () {
    targets = $$('.rv, [data-count]');
    $$('.stats li').forEach(function (li, i) { li.style.setProperty('--k', i % 4); });
    if (!('IntersectionObserver' in window)) { targets.forEach(show); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
    }, { threshold: .15, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (t) { io.observe(t); });
  });
  function revealInView() {
    var lim = window.innerHeight * .92;
    targets.forEach(function (t) {
      if (t.classList.contains('in')) return;
      var r = t.getBoundingClientRect();
      if (r.top < lim) show(t);
    });
  }
  var revRaf = 0;
  function queueReveal() { if (revRaf) return; revRaf = requestAnimationFrame(function () { revRaf = 0; revealInView(); }); }
  window.addEventListener('scroll', queueReveal, { passive: true });
  window.addEventListener('resize', queueReveal, { passive: true });
  window.addEventListener('load', function () { setTimeout(revealInView, 600); });
  setTimeout(revealInView, 2000);
  setTimeout(revealInView, 4500);

  /* ---------------------------------------------------------------- Motor de scroll */
  var fns = [];
  var engine = { add: function (f) { fns.push(f); } };
  var scrollY = window.pageYOffset;
  function onResize() { vw = window.innerWidth; vh = window.innerHeight; }
  window.addEventListener('resize', onResize, { passive: true });
  function prog(el) {
    var r = el.getBoundingClientRect(), total = r.height - vh;
    return total > 0 ? clamp(-r.top / total) : 0;
  }
  (function loop() {
    if (!document.hidden) {
      scrollY = window.pageYOffset;
      for (var i = 0; i < fns.length; i++) { try { fns[i](scrollY); } catch (e) { fns.splice(i, 1); i--; if (window.console) console.warn(e); } }
    }
    requestAnimationFrame(loop);
  })();

  /* Barra de progreso + nav que se oculta + botón flotante */
  safe('chrome', function () {
    var bar = $('.progress i'), nav = $('#nav'), last = 0, wa = $('#waFloat');
    engine.add(function (y) {
      var max = doc.scrollHeight - vh;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max) : 0) + ')';
      if (nav) {
        var open = $('#menu') && $('#menu').classList.contains('is-open');
        if (!open && y > last + 6 && y > 240) nav.classList.add('is-hidden');
        else if (y < last - 6 || y < 120 || open) nav.classList.remove('is-hidden');
      }
      last = y;
      if (wa && y > 140) wa.classList.remove('show-lbl');
    });
    if (wa) setTimeout(function () { if (window.pageYOffset < 140) wa.classList.add('show-lbl'); }, 4000);
  });

  /* Menú móvil */
  safe('menu', function () {
    var b = $('#burger'), m = $('#menu');
    if (!b || !m) return;
    function set(o) {
      b.setAttribute('aria-expanded', o ? 'true' : 'false');
      b.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú');
      m.classList.toggle('is-open', o); m.setAttribute('aria-hidden', o ? 'false' : 'true');
      doc.style.overflow = o ? 'hidden' : '';
    }
    b.addEventListener('click', function () { set(!m.classList.contains('is-open')); });
    $$('a', m).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 900) set(false); }, { passive: true });
  });

  /* Divisores orgánicos (curvas de nivel) */
  safe('waves', function () {
    $$('[data-wave]').forEach(function (s) {
      var d = document.createElement('div');
      d.innerHTML = '<svg class="wave" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70V38C160 8 300 62 520 34S900 2 1120 30s240 14 320 0V70Z" fill="currentColor"/><path d="M0 40C160 10 300 64 520 36S900 4 1120 32s240 14 320 0" fill="none" stroke="#C8A46A" stroke-opacity=".25" stroke-width="1.2"/><path d="M0 52C180 24 320 68 540 48S920 20 1130 44s230 10 310 0" fill="none" stroke="#C8A46A" stroke-opacity=".18" stroke-width="1"/><path d="M0 26C170 0 310 52 530 22S910 -6 1125 18s235 12 315 0" fill="none" stroke="#C8A46A" stroke-opacity=".14" stroke-width="1"/></svg>';
      s.insertBefore(d.firstChild, s.firstChild);
    });
  });

  /* Riel de secciones */
  safe('rail', function () {
    var secs = $$('[data-rail]');
    var nav = document.createElement('nav'); nav.className = 'rail'; nav.setAttribute('aria-label', 'Secciones de la página');
    secs.forEach(function (s, i) {
      var a = document.createElement('a'); a.href = '#' + s.id;
      a.innerHTML = '<span>' + s.getAttribute('data-rail') + '</span><b>' + ('0' + (i + 1)).slice(-2) + '</b><i></i>';
      nav.appendChild(a);
    });
    document.body.appendChild(nav);
    var links = $$('a', nav), cur = -1;
    engine.add(function () {
      var idx = -1;
      secs.forEach(function (s, i) { var r = s.getBoundingClientRect(); if (r.top < vh * .5 && r.bottom > vh * .5) idx = i; });
      if (idx !== cur) { cur = idx; links.forEach(function (l, i) { l.classList.toggle('on', i === idx); }); }
    });
  });

  /* ---------------------------------------------------------------- Cursor y luz que sigue al puntero */
  var pointer = { x: -9999, y: -9999 };
  window.addEventListener('pointermove', function (e) { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  safe('cursor', function () {
    if (!fine) return;
    var cur = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring'), spot = $('.spot');
    var rx = -100, ry = -100, sx = -100, sy = -100;
    document.addEventListener('pointerover', function (e) {
      if (!cur) return;
      cur.classList.toggle('is-big', !!(e.target.closest && e.target.closest('.gcard__img,.pcard__img,.frame,.afig,.expand__media')));
    });
    engine.add(function () {
      rx += (pointer.x - rx) * .16; ry += (pointer.y - ry) * .16;
      sx += (pointer.x - sx) * .06; sy += (pointer.y - sy) * .06;
      if (dot) dot.style.transform = 'translate3d(' + pointer.x + 'px,' + pointer.y + 'px,0)';
      if (ring) ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      if (spot) spot.style.transform = 'translate3d(' + sx + 'px,' + sy + 'px,0)';
    });
  });

  /* Botones magnéticos */
  safe('magnetic', function () {
    if (!fine || reduce) return;
    $$('[data-mag]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .22) + 'px,' + ((e.clientY - r.top - r.height / 2) * .3) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  });

  /* Spotlight del bento */
  safe('bento', function () {
    $$('.bcard').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  });

  /* ---------------------------------------------------------------- Campo de curvas de nivel + luciérnagas */
  function hash(x, y, z) {
    var h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  }
  function sm(t) { return t * t * (3 - 2 * t); }
  function noise(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    var xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    var l = function (a, b, t) { return a + (b - a) * t; };
    return l(
      l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), xf), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), xf), yf),
      l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), xf), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), xf), yf),
      zf);
  }

  var fields = [];
  function ContourField(canvas, opts) {
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.o = Object.assign({ cell: 22, cellM: 30, alpha: 1, flies: 46, fliesM: 28, scrollK: .2 }, opts || {});
    this.sx = -9999; this.sy = -9999; this.vis = true; this.last = 0; this.flies = [];
    var self = this;
    this.resize();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { self.vis = en[0].isIntersecting; if (self.vis) self.draw(performance.now(), true); }, { threshold: 0 }).observe(canvas);
    }
    if ('ResizeObserver' in window) new ResizeObserver(function () { self.resize(); self.draw(performance.now(), true); }).observe(canvas);
    fields.push(this);
  }
  ContourField.prototype.resize = function () {
    var c = this.c, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = c.clientWidth || 1; this.h = c.clientHeight || 1;
    c.width = Math.round(this.w * dpr); c.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var mobile = this.w < 700;
    this.cell = mobile ? this.o.cellM : this.o.cell;
    this.cols = Math.ceil(this.w / this.cell) + 1; this.rows = Math.ceil(this.h / this.cell) + 1;
    this.vals = new Float32Array((this.cols + 1) * (this.rows + 1));
    var n = mobile ? this.o.fliesM : this.o.flies; this.flies = [];
    for (var i = 0; i < n; i++) this.flies.push(this.mkFly(true));
  };
  ContourField.prototype.mkFly = function (any) {
    return { x: Math.random() * this.w, y: any ? Math.random() * this.h : this.h + 10, r: 1 + Math.random() * 1.6, vy: 6 + Math.random() * 14, ph: Math.random() * 6.28, sw: .4 + Math.random() * .8, warm: Math.random() < .35, px: 0, py: 0 };
  };
  ContourField.prototype.draw = function (now, force) {
    var ctx = this.ctx, w = this.w, h = this.h, cell = this.cell, cols = this.cols, rows = this.rows, vals = this.vals;
    var rect = this.c.getBoundingClientRect();
    var tx = pointer.x - rect.left, ty = pointer.y - rect.top;
    this.sx += (tx - this.sx) * .08; this.sy += (ty - this.sy) * .08;
    var t = reduce ? 4000 : now * .00006, off = (window.pageYOffset || 0) * this.o.scrollK, s = 1 / 260;
    var sig2 = 2 * 100 * 100, near = 400 * 400, hasP = fine && this.sx > -5000;
    var idx = 0, i, j, v, dx, dy;
    for (j = 0; j <= rows; j++) {
      for (i = 0; i <= cols; i++) {
        var x = i * cell, y = j * cell;
        v = (noise(x * s, (y + off) * s, t) * .65 + noise(x * s * 2.1 + 31.4, (y + off) * s * 2.1 + 17.7, t * 1.3) * .35) * 2 - 1;
        v *= 1.7;
        if (hasP) { dx = x - this.sx; dy = y - this.sy; var d2 = dx * dx + dy * dy; if (d2 < near) v += .6 * Math.exp(-d2 / sig2); }
        vals[idx++] = v;
      }
    }
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    var W = cols + 1, N = 12, a = this.o.alpha;
    for (var li = 0; li < N; li++) {
      var L = -.8 + li * (1.6 / (N - 1)), master = li % 4 === 0;
      ctx.beginPath();
      for (j = 0; j < rows; j++) {
        for (i = 0; i < cols; i++) {
          var A = vals[j * W + i], B = vals[j * W + i + 1], C = vals[(j + 1) * W + i + 1], D = vals[(j + 1) * W + i];
          var mn = Math.min(A, B, C, D), mx = Math.max(A, B, C, D);
          if (L < mn || L > mx) continue;
          var k = (A > L ? 8 : 0) | (B > L ? 4 : 0) | (C > L ? 2 : 0) | (D > L ? 1 : 0);
          if (k === 0 || k === 15) continue;
          var x0 = i * cell, y0 = j * cell;
          var top = [x0 + cell * (L - A) / (B - A), y0], right = [x0 + cell, y0 + cell * (L - B) / (C - B)],
              bot = [x0 + cell * (L - D) / (C - D), y0 + cell], left = [x0, y0 + cell * (L - A) / (D - A)];
          var segs;
          switch (k) {
            case 1: case 14: segs = [[left, bot]]; break;
            case 2: case 13: segs = [[bot, right]]; break;
            case 3: case 12: segs = [[left, right]]; break;
            case 4: case 11: segs = [[top, right]]; break;
            case 5: segs = [[top, right], [left, bot]]; break;
            case 6: case 9: segs = [[top, bot]]; break;
            case 7: case 8: segs = [[top, left]]; break;
            case 10: segs = [[top, left], [bot, right]]; break;
            default: segs = [];
          }
          for (var q = 0; q < segs.length; q++) { ctx.moveTo(segs[q][0][0], segs[q][0][1]); ctx.lineTo(segs[q][1][0], segs[q][1][1]); }
        }
      }
      if (master) { ctx.strokeStyle = 'rgba(200,164,106,' + (.34 * a).toFixed(3) + ')'; ctx.lineWidth = 1.4; }
      else { ctx.strokeStyle = 'rgba(169,217,140,' + ((.10 + .16 * (1 - Math.abs(L) / .8)) * a).toFixed(3) + ')'; ctx.lineWidth = 1; }
      ctx.stroke();
    }
    /* luciérnagas */
    ctx.globalCompositeOperation = 'lighter';
    var dt = force ? 0 : 1 / 30, tm = now * .001;
    for (var f = 0; f < this.flies.length; f++) {
      var p = this.flies[f];
      p.px = p.x; p.py = p.y;
      if (!reduce) {
        p.y -= p.vy * dt; p.x += Math.sin(tm * p.sw + p.ph) * .35;
        if (hasP) {
          var ddx = p.x - tx, ddy = p.y - ty, dd = Math.sqrt(ddx * ddx + ddy * ddy);
          if (dd < 120 && dd > 0.1) { var push = (120 - dd) / 120 * 3; p.x += ddx / dd * push; p.y += ddy / dd * push; }
        }
        if (p.y < -10) { var np = this.mkFly(false); p.x = np.x; p.y = np.y; p.vy = np.vy; }
      }
      var col = p.warm ? '200,164,106' : '169,217,140', tw = .55 + .45 * Math.sin(tm * 2 * p.sw + p.ph);
      ctx.strokeStyle = 'rgba(' + col + ',' + (.25 * a * tw).toFixed(3) + ')'; ctx.lineWidth = p.r * .8;
      ctx.beginPath(); ctx.moveTo(p.px, p.py + 6); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.fillStyle = 'rgba(' + col + ',' + (.1 * tw).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.5, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(' + col + ',' + (.9 * tw).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  };
  safe('contour', function () {
    var c1 = $('#contour'), c2 = $('#contour2');
    if (c1) new ContourField(c1, { alpha: 1 });
    if (c2) new ContourField(c2, { alpha: .5, flies: 14, fliesM: 14 });
    if (reduce) { fields.forEach(function (f) { f.draw(performance.now(), true); }); return; }
    (function frame(now) {
      if (!document.hidden) {
        for (var i = 0; i < fields.length; i++) {
          var f = fields[i];
          if (f.vis && now - f.last >= 33) { f.last = now; try { f.draw(now, false); } catch (e) { f.vis = false; } }
        }
      }
      requestAnimationFrame(frame);
    })(performance.now());
  });

  /* ---------------------------------------------------------------- S2 Manifiesto */
  safe('manifest', function () {
    var sec = $('.manifest'), txt = $('[data-words]'); if (!sec || !txt) return;
    var n = splitWords(txt, function (w) { var s = document.createElement('span'); s.className = 'w'; s.textContent = w; return s; });
    if (reduce) return;
    var words = $$('.w', txt), sym = $('.manifest__sym', sec), sp = 0;
    words.forEach(function (w) { w._v = -1; w.style.setProperty('--v', 0); });
    doc.classList.add('manifest-ready');
    engine.add(function () {
      var p = prog(sec); sp += (p - sp) * .12; if (Math.abs(p - sp) < .0005) sp = p;
      var lead = clamp(sp / .85) * (n + 6);
      for (var i = 0; i < words.length; i++) {
        var v = clamp((lead - i) / 6);
        if (Math.abs(v - words[i]._v) > .008) { words[i]._v = v; words[i].style.setProperty('--v', v.toFixed(3)); }
      }
      if (sym) sym.style.transform = 'rotate(' + (-8 + 22 * sp) + 'deg)';
    });
  });

  /* ---------------------------------------------------------------- S3 La fachada que se abre */
  safe('expand', function () {
    var sec = $('.expand'); if (!sec || reduce) return;
    var media = $('.expand__media', sec), over = $('.expand__over', sec), wl = $('.expand__w--l', sec), wr = $('.expand__w--r', sec), eye = $('.expand__eye', sec);
    doc.classList.add('expand-ready');
    var sp = 0;
    engine.add(function () {
      var p = prog(sec); sp += (p - sp) * .12; if (Math.abs(p - sp) < .0004) sp = p;
      var e = ease(clamp(sp / .7)), w0 = vw >= 900 ? vw * .30 : vw * .62;
      var is = (vw - w0) / 2 * (1 - e), it = vh * .14 * (1 - e);
      media.style.setProperty('--is', is.toFixed(1) + 'px');
      media.style.setProperty('--it', it.toFixed(1) + 'px');
      media.style.setProperty('--ib', it.toFixed(1) + 'px');
      media.style.setProperty('--rt', (w0 / 2 * (1 - e)).toFixed(1) + 'px');
      media.style.setProperty('--rb', (18 * (1 - e)).toFixed(1) + 'px');
      media.style.setProperty('--sc', (1.25 - .25 * e).toFixed(3));
      media.style.setProperty('--sat', (.85 + .15 * e).toFixed(3));
      var o = (1 - e * 1.5); o = clamp(o);
      if (wl) { wl.style.transform = 'translate(' + (-e * vw * .6) + 'px,-50%)'; wl.style.opacity = o; }
      if (wr) { wr.style.transform = 'translate(' + (e * vw * .6) + 'px,-50%)'; wr.style.opacity = o; }
      if (eye) eye.style.opacity = clamp(1 - e * 2);
      var ov = clamp((sp - .72) / .23);
      over.style.opacity = ov; over.style.transform = 'translateY(' + ((1 - ov) * 30) + 'px)';
      over.style.pointerEvents = ov > .5 ? 'auto' : 'none';
    });
  });

  /* ---------------------------------------------------------------- S4 Prototipos: apilado móvil + tilt 3D */
  safe('protos', function () {
    var cards = $$('.pcard'); if (!cards.length) return;
    function setup() {
      var on = window.innerWidth < 1024 && !reduce;
      doc.classList.toggle('stack-ready', on);
      cards.forEach(function (c, i) {
        if (on) { c.style.setProperty('--st', Math.min(vh * .09 + i * 14, vh - c.offsetHeight - 16) + 'px'); }
        else { c.style.removeProperty('--st'); }
      });
    }
    setup(); window.addEventListener('resize', setup, { passive: true }); window.addEventListener('load', setup);
    engine.add(function () {
      if (!doc.classList.contains('stack-ready')) return;
      cards.forEach(function (c, i) {
        var nx = cards[i + 1], q = 0;
        if (nx) q = clamp(1 - nx.getBoundingClientRect().top / vh);
        c.style.transform = q > 0 ? 'scale(' + (1 - .06 * q).toFixed(4) + ')' : '';
        var sh = $('.pcard__shade', c); if (sh) sh.style.opacity = (.45 * q).toFixed(3);
      });
    });
    if (fine && !reduce) {
      cards.forEach(function (c) {
        c.addEventListener('pointermove', function (e) {
          if (window.innerWidth < 1024) return;
          var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          c.style.transform = 'rotateX(' + (-y * 10).toFixed(2) + 'deg) rotateY(' + (x * 10).toFixed(2) + 'deg)';
          c.style.setProperty('--sx', (x + .5) * 100 + '%'); c.style.setProperty('--sy', (y + .5) * 100 + '%');
        });
        c.addEventListener('pointerleave', function () { if (window.innerWidth >= 1024) c.style.transform = ''; });
      });
    }
  });

  /* ---------------------------------------------------------------- S5 Galería horizontal anclada */
  safe('gallery', function () {
    var sec = $('.gallery'), stage = $('.gallery__stage'), track = $('.gallery__track', sec); if (!sec || !track) return;
    var cards = $$('.gcard', track), bar = $('.gallery__bar', sec), dots = $$('.dots i', sec), dist = 0, sg = 0;
    function setup() {
      var on = window.innerWidth >= 900 && !reduce;
      doc.classList.toggle('gal-ready', on);
      if (on) {
        track.scrollLeft = 0; track.style.transform = '';
        dist = Math.max(0, track.scrollWidth - window.innerWidth);
        sec.style.height = (window.innerHeight + dist) + 'px';
      } else { sec.style.height = ''; track.style.transform = ''; dist = 0; }
    }
    setup(); window.addEventListener('resize', setup, { passive: true }); window.addEventListener('load', setup);
    engine.add(function () {
      if (!doc.classList.contains('gal-ready')) return;
      var p = prog(sec); sg += (p - sg) * .09; if (Math.abs(p - sg) < .0004) sg = p;
      track.style.transform = 'translate3d(' + (-sg * dist).toFixed(1) + 'px,0,0)';
      if (bar) bar.style.setProperty('--gp', sg.toFixed(4));
      cards.forEach(function (c) {
        var r = c.getBoundingClientRect(), px = clamp((r.left + r.width / 2 - vw / 2) / vw, -1, 1) * -6;
        c.style.setProperty('--px', px.toFixed(2) + '%');
      });
    });
    track.addEventListener('scroll', function () {
      if (doc.classList.contains('gal-ready') || !dots.length) return;
      var max = track.scrollWidth - track.clientWidth, i = max > 0 ? Math.round(track.scrollLeft / max * (dots.length - 1)) : 0;
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
    }, { passive: true });
    if (dots[0]) dots[0].classList.add('on');
  });

  /* Video de Carisma: botón de reproducir sobre la portada */
  safe('video', function () {
    $$('.gcard__vid').forEach(function (w) {
      var v = $('video', w), b = $('.vplay', w); if (!v || !b) return;
      b.addEventListener('click', function () { v.play(); });
      v.addEventListener('play', function () { w.classList.add('is-playing'); });
      v.addEventListener('pause', function () { w.classList.remove('is-playing'); });
    });
  });

  /* ---------------------------------------------------------------- S6 Maqueta 3D */
  safe('maqueta', function () {
    var model = $('#maq'); if (!model) return;
    function makeBox(w, h, d, x, y, z) {
      var b = document.createElement('div'); b.className = 'box';
      b.style.cssText = 'left:0;top:0;width:' + w + 'px;height:' + h + 'px;margin:' + (-h / 2) + 'px 0 0 ' + (-w / 2) + 'px;transform:translate3d(' + x + 'px,' + y + 'px,' + z + 'px)';
      var faces = [
        [w, h, 0, 0, 'translateZ(' + d / 2 + 'px)'],
        [w, h, 0, 0, 'rotateY(180deg) translateZ(' + d / 2 + 'px)'],
        [d, h, (w - d) / 2, 0, 'rotateY(90deg) translateZ(' + w / 2 + 'px)'],
        [d, h, (w - d) / 2, 0, 'rotateY(-90deg) translateZ(' + w / 2 + 'px)'],
        [w, d, 0, (h - d) / 2, 'rotateX(90deg) translateZ(' + h / 2 + 'px)'],
        [w, d, 0, (h - d) / 2, 'rotateX(-90deg) translateZ(' + h / 2 + 'px)']
      ];
      faces.forEach(function (f) {
        var i = document.createElement('i');
        i.style.cssText = 'width:' + f[0] + 'px;height:' + f[1] + 'px;left:' + f[2] + 'px;top:' + f[3] + 'px;transform:' + f[4];
        b.appendChild(i);
      });
      model.appendChild(b); return b;
    }
    function win(x, y, z) {
      var d = document.createElement('div'); d.className = 'win';
      d.style.cssText = 'left:0;top:0;width:22px;height:28px;margin:-14px 0 0 -11px;transform:translate3d(' + x + 'px,' + y + 'px,' + z + 'px)';
      model.appendChild(d);
    }
    /* Nivel 1 (planta baja) y nivel 2 (planta alta, ligeramente volada como en el render) */
    makeBox(200, 60, 120, 0, 30, 0);
    makeBox(200, 60, 126, 0, -30, 3);
    /* Nivel 3 · roof top: volumen de escalera y medio baño + terraza con pérgola y barandal de cristal */
    makeBox(72, 44, 60, -54, -82, -22);
    makeBox(196, 14, 1, 0, -67, 65);
    [[-92, 12], [92, 12], [-92, 62], [92, 62]].forEach(function (p) { makeBox(3, 44, 3, p[0], -82, p[1]); });
    [14, 26, 38, 50, 62].forEach(function (z) { makeBox(188, 3, 4, 0, -105, z); });
    win(-65, 30, 60.5); win(-15, 30, 60.5); win(-45, -30, 66.5); win(35, -30, 66.5); win(-54, -74, 8.5);
    var sec = $('.alb');
    if (sec && !reduce) {
      engine.add(function () {
        if (window.innerWidth < 1024) { model.style.removeProperty('--p'); return; }
        var r = sec.getBoundingClientRect();
        model.style.setProperty('--p', clamp((vh - r.top) / (r.height + vh)).toFixed(4));
      });
    }
  });

  /* ---------------------------------------------------------------- S7 Entorno: polen, luz y parallax */
  safe('entorno', function () {
    var sec = $('.env'); if (!sec) return;
    var pol = $('.pollen', sec);
    if (pol && !reduce) {
      for (var i = 0; i < 24; i++) {
        var p = document.createElement('i'), s = 2 + Math.random() * 3;
        p.style.cssText = 'left:' + (Math.random() * 100) + '%;width:' + s + 'px;height:' + s + 'px;--t:' + (10 + Math.random() * 9) + 's;--dl:-' + (Math.random() * 14) + 's;--dx:' + (Math.round(Math.random() * 60) - 30) + 'px';
        pol.appendChild(p);
      }
    }
    if (reduce) return;
    var frames = $$('.frame', sec), light = $('.env__light', sec);
    engine.add(function () {
      var r = sec.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var d = r.top + r.height / 2 - vh / 2, k = vw < 800 ? .5 : 1;
      frames.forEach(function (f) { f.style.transform = 'translate3d(0,' + (d * parseFloat(f.getAttribute('data-par')) * k).toFixed(1) + 'px,0)'; });
      if (light) {
        var p = clamp((vh - r.top) / (r.height + vh));
        light.style.setProperty('--lx', (vw * .1 + p * vw * .5).toFixed(0) + 'px');
        light.style.setProperty('--ly', (p * (r.height - 500)).toFixed(0) + 'px');
      }
    });
  });

  /* ---------------------------------------------------------------- S10 Camino */
  safe('camino', function () {
    var tl = $('#tl'); if (!tl || reduce) return;
    var steps = $$('.tl-step', tl), sp = 0;
    doc.classList.add('tl-ready');
    engine.add(function () {
      var r = tl.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) { if (r.top > vh) { tl.style.setProperty('--p', 0); } return; }
      var p = clamp((vh * .62 - r.top) / r.height); sp += (p - sp) * .12; if (Math.abs(p - sp) < .0005) sp = p;
      tl.style.setProperty('--p', sp.toFixed(4));
      steps.forEach(function (s) {
        var sr = s.getBoundingClientRect(), f = (sr.top + sr.height / 2 - r.top) / r.height;
        s.classList.toggle('on', sp >= f - .02);
      });
    });
  });

  /* ---------------------------------------------------------------- FAQ: una abierta a la vez */
  safe('faq', function () {
    var all = $$('.acc details');
    all.forEach(function (d) {
      d.addEventListener('toggle', function () { if (d.open) all.forEach(function (o) { if (o !== d) o.open = false; }); });
    });
  });

  /* ---------------------------------------------------------------- Footer: palabra que se rellena */
  safe('footer', function () {
    var w = $('.foot__word'); if (!w || reduce) return;
    engine.add(function () {
      var r = w.getBoundingClientRect();
      if (r.top > vh || r.bottom < 0) return;
      w.style.setProperty('--fw', (clamp((vh - r.top) / (r.height * 1.4)) * 100).toFixed(1) + '%');
    });
  });

  /* ---------------------------------------------------------------- Formulario → WhatsApp */
  safe('form', function () {
    var f = $('#form'); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      var nombre = $('#f-nombre').value.trim(), err = $('#f-err');
      if (nombre.length < 2) {
        if (err) err.textContent = 'Cuéntanos tu nombre para saludarte.';
        $('#f-nombre').setAttribute('aria-invalid', 'true'); $('#f-nombre').focus(); return;
      }
      if (err) err.textContent = ''; $('#f-nombre').removeAttribute('aria-invalid');
      var casa = (f.querySelector('input[name=casa]:checked') || {}).value || 'una de las casas';
      var extra = $('#f-msg').value.trim();
      var msg = 'Hola, soy ' + nombre + '. Me interesa ' + casa + ' de Páramo Ocoyoacac. ' + (extra ? extra + ' ' : '') + '¿Me comparten información y cómo agendar una visita?';
      var url = waLink(msg);
      var w = window.open(url, '_blank', 'noopener');
      if (!w) window.location.href = url;
    });
  });

})();

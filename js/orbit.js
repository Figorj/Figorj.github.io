/* ==========================================================================
   The orbit chart at the top of the page.

   Three points and the Sun are enough to fix a path: every orbit around the
   Sun is a conic section with the Sun at one focus, and that curve can be
   written as

       1 / r = A + B cos(theta) + C sin(theta)

   which is linear in A, B and C. Three sightings give three equations, so
   the path follows from one small linear solve. Kepler's laws then give the
   period and where the body is at any moment.

   This is a flat teaching sketch. Gauss's method proper works in three
   dimensions and from directions in the sky alone, without distances.

   The chart starts on the real size and shape of asteroid 1985 JA
   (3553 Mera): semi-major axis 1.6446 AU, eccentricity 0.320. Its true
   orbit is tilted about 37 degrees to Earth's; here it is laid flat.
   ========================================================================== */

(function () {
  'use strict';

  var svg = document.getElementById('orbit-svg');
  if (!svg || !svg.createSVGPoint) return;

  var TAU = 2 * Math.PI;
  var RAD = Math.PI / 180;
  var AU = 100;                 // chart units per astronomical unit
  var YEARS_PER_SECOND = 1 / 7; // Earth circles the Sun every seven seconds
  var MARS_YEAR = 1.881;
  var MARS_AU = 1.524;

  var JA = { a: 1.6446, e: 0.32, w: 168 * RAD };
  var JA_SIGHTINGS = [-150 * RAD, -60 * RAD, 45 * RAD]; // true anomalies

  var VIEW_WIDE = { x: -205, y: -185, w: 530, h: 390 };
  var VIEW_TALL = { x: -165, y: -190, w: 460, h: 410 };

  function $(id) { return document.getElementById(id); }

  var el = {
    path: $('orbit-path'),
    sun: $('sun'),
    earth: $('earth'),
    mars: $('mars'),
    asteroidGroup: $('asteroid-group'),
    asteroid: $('asteroid'),
    labelAsteroid: $('label-asteroid'),
    labelEarth: $('label-earth'),
    labelMars: $('label-mars'),
    scaleLine: $('scale-line'),
    scaleText: $('scale-text'),
    handles: [$('handle-1'), $('handle-2'), $('handle-3')],
    outE: $('out-e'),
    outA: $('out-a'),
    outT: $('out-t'),
    outQ: $('out-q'),
    status: $('orbit-status'),
    reset: $('orbit-reset'),
    toggle: $('orbit-toggle'),
    fade: $('chart-fade'),
    fadeRect: $('chart-fade-rect'),
    fadeBlur: $('chart-soften-blur')
  };

  var narrow = window.matchMedia('(max-width: 48rem)');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- State -------------------------------------------------------------

  var view = VIEW_WIDE;
  var u = 1;               // chart units per screen pixel
  var pts = jaPoints();    // the three sightings, in AU, y pointing up
  var orbit = null;        // the fitted path, or null when nothing fits
  var anomaly = 0;         // where the asteroid is along its path
  var years = 0.55;        // clock for Earth and Mars
  var isDefault = true;
  var running = !reducedMotion;
  var visible = true;
  var holdUntil = 0;       // keep the asteroid on sighting 1 during the intro
  var intro = [];
  var rafId = 0;
  var last = 0;

  // ---- Maths -------------------------------------------------------------

  function mod(a, n) { return ((a % n) + n) % n; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function jaPoints() {
    var p = JA.a * (1 - JA.e * JA.e);
    return JA_SIGHTINGS.map(function (nu) {
      var r = p / (1 + JA.e * Math.cos(nu));
      return [r * Math.cos(nu + JA.w), r * Math.sin(nu + JA.w)];
    });
  }

  function det3(c0, c1, c2) {
    return c0[0] * (c1[1] * c2[2] - c1[2] * c2[1]) -
           c1[0] * (c0[1] * c2[2] - c0[2] * c2[1]) +
           c2[0] * (c0[1] * c1[2] - c0[2] * c1[1]);
  }

  // Fit the conic with the Sun at its focus through three points.
  function fit(points) {
    var ones = [1, 1, 1], cos = [], sin = [], inv = [], theta = [];
    points.forEach(function (pt) {
      var r = Math.hypot(pt[0], pt[1]);
      cos.push(pt[0] / r);
      sin.push(pt[1] / r);
      inv.push(1 / r);
      theta.push(Math.atan2(pt[1], pt[0]));
    });

    var D = det3(ones, cos, sin);
    if (Math.abs(D) < 0.004) return null;       // sightings line up with the Sun

    var A = det3(inv, cos, sin) / D;
    var B = det3(ones, inv, sin) / D;
    var C = det3(ones, cos, inv) / D;
    if (!(A > 0.02)) return null;               // no path curves around the Sun

    var p = 1 / A;
    var e = Math.hypot(B, C) / A;
    var w = Math.atan2(C, B);
    var o = { p: p, e: e, w: w, q: p / (1 + e) };

    if (e < 0.999) {
      o.kind = 'ellipse';
      o.a = p / (1 - e * e);
      o.b = o.a * Math.sqrt(1 - e * e);
      o.T = Math.pow(o.a, 1.5);                 // Kepler's third law, in years
      o.nu1 = theta[0] - w;
      var d2 = mod(theta[1] - theta[0], TAU);
      var d3 = mod(theta[2] - theta[0], TAU);
      o.dir = d2 < d3 ? 1 : -1;                 // travel 1 -> 2 -> 3
    } else {
      o.kind = 'hyperbola';
      o.e = e = Math.max(e, 1.001);
      o.a = p / (e * e - 1);
      o.n = TAU / Math.pow(o.a, 1.5);
      var Hmax = Math.acosh(Math.max(1.0001, (9 / o.a + 1) / e));
      o.Mmax = e * Math.sinh(Hmax) - Hmax;
      var nu = theta.map(function (t) { return mod(t - w + Math.PI, TAU) - Math.PI; });
      o.dir = nu[0] < nu[2] ? 1 : -1;
    }
    return o;
  }

  function onConic(nu) {
    var r = orbit.p / (1 + orbit.e * Math.cos(nu));
    return [r * Math.cos(nu + orbit.w), r * Math.sin(nu + orbit.w)];
  }

  function meanFromTrue(nu, e) {
    var E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2));
    return E - e * Math.sin(E);
  }

  // Kepler's equation, E - e sin E = M, by Newton's method.
  function kepler(M, e) {
    var E = e < 0.8 ? M : Math.PI;
    for (var i = 0; i < 60; i++) {
      var f = E - e * Math.sin(E) - M;
      E -= f / (1 - e * Math.cos(E));
      if (Math.abs(f) < 1e-10) break;
    }
    return E;
  }

  // The same for an open path: e sinh H - H = M.
  function keplerOpen(M, e) {
    var H = Math.asinh(M / e);
    for (var i = 0; i < 60; i++) {
      var f = e * Math.sinh(H) - H - M;
      H -= f / (e * Math.cosh(H) - 1);
      if (Math.abs(f) < 1e-10) break;
    }
    return H;
  }

  function asteroidPosition() {
    if (!orbit) return null;
    var x, y;
    if (orbit.kind === 'ellipse') {
      var E = kepler(mod(anomaly, TAU), orbit.e);
      x = orbit.a * (Math.cos(E) - orbit.e);
      y = orbit.b * Math.sin(E);
    } else {
      var H = keplerOpen(anomaly, orbit.e);
      x = orbit.a * (orbit.e - Math.cosh(H));
      y = orbit.a * Math.sqrt(orbit.e * orbit.e - 1) * Math.sinh(H);
    }
    var c = Math.cos(orbit.w), s = Math.sin(orbit.w);
    return [x * c - y * s, x * s + y * c];
  }

  function advance(dy, hold) {
    years += dy;
    if (!orbit || hold) return;
    if (orbit.kind === 'ellipse') {
      anomaly += orbit.dir * TAU * dy / orbit.T;
    } else {
      anomaly += orbit.dir * orbit.n * dy;
      if (anomaly > orbit.Mmax) anomaly = -orbit.Mmax;
      else if (anomaly < -orbit.Mmax) anomaly = orbit.Mmax;
    }
  }

  // ---- Drawing -----------------------------------------------------------

  function sx(x) { return (x * AU).toFixed(1); }
  function sy(y) { return (-y * AU).toFixed(1); }

  function refit() {
    var before = orbit && orbit.kind;
    orbit = fit(pts);
    if (orbit && orbit.kind !== before) {
      anomaly = orbit.kind === 'ellipse' ? meanFromTrue(orbit.nu1, orbit.e) : 0;
      // When nothing is moving, start a little past sighting 1 so the asteroid is not hidden behind it.
      if (!running && orbit.kind === 'ellipse') anomaly += orbit.dir * 0.4;
    }
    drawPath();
    drawHandles();
    drawReadouts();
    drawBodies();
  }

  function drawPath() {
    if (!orbit) { el.path.setAttribute('d', ''); return; }
    var d = '', N, k, pt;
    if (orbit.kind === 'ellipse') {
      N = 240;
      for (k = 0; k < N; k++) {
        pt = onConic(orbit.nu1 + orbit.dir * TAU * k / N);
        d += (k ? 'L' : 'M') + sx(pt[0]) + ' ' + sy(pt[1]);
      }
      d += 'Z';
    } else {
      var lim = Math.acos(clamp((orbit.p / 14 - 1) / orbit.e, -1, 1));
      lim = Math.min(lim, Math.acos(-1 / orbit.e) - 0.01);
      N = 160;
      for (k = 0; k <= N; k++) {
        pt = onConic(-lim + 2 * lim * k / N);
        d += (k ? 'L' : 'M') + sx(pt[0]) + ' ' + sy(pt[1]);
      }
    }
    el.path.setAttribute('d', d);
  }

  function drawHandles() {
    el.handles.forEach(function (h, i) {
      h.setAttribute('transform',
        'translate(' + sx(pts[i][0]) + ' ' + sy(pts[i][1]) + ') scale(' + u.toFixed(4) + ')');
    });
  }

  function drawBodies() {
    var ea = TAU * years;
    var ma = TAU * years / MARS_YEAR + 1.2;
    el.earth.setAttribute('cx', sx(Math.cos(ea)));
    el.earth.setAttribute('cy', sy(Math.sin(ea)));
    el.mars.setAttribute('cx', sx(MARS_AU * Math.cos(ma)));
    el.mars.setAttribute('cy', sy(MARS_AU * Math.sin(ma)));

    var pos = asteroidPosition();
    if (!pos) { el.asteroidGroup.setAttribute('visibility', 'hidden'); return; }
    el.asteroidGroup.setAttribute('visibility', 'visible');
    el.asteroid.setAttribute('cx', sx(pos[0]));
    el.asteroid.setAttribute('cy', sy(pos[1]));
    if (isDefault) {
      el.labelAsteroid.setAttribute('x', (pos[0] * AU + 10 * u).toFixed(1));
      el.labelAsteroid.setAttribute('y', (-pos[1] * AU - 9 * u).toFixed(1));
    }
  }

  function drawReadouts() {
    el.labelAsteroid.setAttribute('visibility', isDefault ? 'inherit' : 'hidden');

    if (!orbit) {
      el.outE.textContent = el.outA.textContent = el.outT.textContent = el.outQ.textContent = '–';
      el.status.textContent = 'No orbit around the Sun passes through these three points. Move one of them.';
      return;
    }

    el.outE.textContent = orbit.e.toFixed(2);
    el.outQ.textContent = orbit.q.toFixed(2) + ' AU';

    if (orbit.kind === 'hyperbola') {
      el.outA.textContent = 'not closed';
      el.outT.textContent = 'never returns';
      el.status.textContent = 'An open path. This object passes the Sun once and never comes back.';
      return;
    }

    el.outA.textContent = (orbit.a < 1000 ? orbit.a.toFixed(2) : Math.round(orbit.a).toLocaleString('en-US')) + ' AU';
    el.outT.textContent = (orbit.T < 100 ? orbit.T.toFixed(2) : Math.round(orbit.T).toLocaleString('en-US')) + ' years';

    if (isDefault) {
      el.status.textContent = '1985 JA, a near-Earth asteroid of the Amor group.';
    } else if (orbit.e < 0.05) {
      el.status.textContent = 'Nearly a circle, like the orbits of the planets.';
    } else if (orbit.q < 1.3) {
      el.status.textContent = 'A near-Earth orbit. It comes within 1.3 AU of the Sun.';
    } else {
      el.status.textContent = 'A closed orbit that keeps its distance from Earth.';
    }
  }

  function setText(node, x, y) {
    node.setAttribute('x', x.toFixed(1));
    node.setAttribute('y', y.toFixed(1));
  }

  function setBox(node, x, y, w, h) {
    node.setAttribute('x', x.toFixed(1));
    node.setAttribute('y', y.toFixed(1));
    node.setAttribute('width', w.toFixed(1));
    node.setAttribute('height', h.toFixed(1));
  }

  // Size everything for the current width so marks stay the same size on screen.
  function layout() {
    view = narrow.matches ? VIEW_TALL : VIEW_WIDE;
    svg.setAttribute('viewBox', [view.x, view.y, view.w, view.h].join(' '));
    u = view.w / (svg.getBoundingClientRect().width || view.w);
    svg.style.setProperty('--u', u.toFixed(4));

    el.sun.setAttribute('r', (6.5 * u).toFixed(2));
    el.earth.setAttribute('r', (3.5 * u).toFixed(2));
    el.mars.setAttribute('r', (3 * u).toFixed(2));
    el.asteroid.setAttribute('r', (5.5 * u).toFixed(2));

    var c = Math.cos(300 * RAD), s = Math.sin(300 * RAD);
    setText(el.labelEarth, (AU + 7 * u) * c, -(AU + 7 * u) * s + 4 * u);
    setText(el.labelMars, (MARS_AU * AU + 7 * u) * c, -(MARS_AU * AU + 7 * u) * s + 4 * u);

    var bx = view.x + 4 * u, by = view.y + view.h - 6 * u;
    el.scaleLine.setAttribute('x1', bx.toFixed(1));
    el.scaleLine.setAttribute('x2', (bx + AU).toFixed(1));
    el.scaleLine.setAttribute('y1', by.toFixed(1));
    el.scaleLine.setAttribute('y2', by.toFixed(1));
    setText(el.scaleText, bx + AU + 8 * u, by + 4.5 * u);

    // The path fades out over the last few pixels before the chart's edge.
    var inset = 14 * u;
    setBox(el.fade, view.x, view.y, view.w, view.h);
    setBox(el.fadeRect, view.x + inset, view.y + inset, view.w - 2 * inset, view.h - 2 * inset);
    el.fadeBlur.setAttribute('stdDeviation', (6 * u).toFixed(2));

    if (!isDefault) pts = pts.map(function (pt) { return bounded(pt[0], pt[1]); });
    refit();
  }

  // ---- Moving the sightings ----------------------------------------------

  function bounded(x, y) {
    var pad = 16 * u / AU;
    x = clamp(x, view.x / AU + pad, (view.x + view.w) / AU - pad);
    y = clamp(y, -(view.y + view.h) / AU + pad, -view.y / AU - pad);
    var r = Math.hypot(x, y);
    if (r < 0.25) {                       // keep clear of the Sun
      if (r < 1e-6) { x = 0.25; y = 0; }
      else { x *= 0.25 / r; y *= 0.25 / r; }
    }
    return [x, y];
  }

  function moveSighting(i, x, y) {
    pts[i] = bounded(x, y);
    if (isDefault) {
      isDefault = false;
      el.reset.hidden = false;
    }
    endIntro();
    refit();
  }

  function chartPoint(evt) {
    var pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    pt = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [pt.x / AU, -pt.y / AU];
  }

  el.handles.forEach(function (h, i) {
    var grab = null;

    h.addEventListener('pointerdown', function (evt) {
      if (evt.button) return;
      var at = chartPoint(evt);
      grab = [pts[i][0] - at[0], pts[i][1] - at[1]];
      h.setPointerCapture(evt.pointerId);
      evt.preventDefault();
    });

    h.addEventListener('pointermove', function (evt) {
      if (!grab) return;
      var at = chartPoint(evt);
      moveSighting(i, at[0] + grab[0], at[1] + grab[1]);
    });

    function release() { grab = null; }
    h.addEventListener('pointerup', release);
    h.addEventListener('pointercancel', release);

    // Stop the page scrolling while a mark is dragged on a touch screen.
    h.addEventListener('touchstart', function (evt) { evt.preventDefault(); }, { passive: false });

    h.addEventListener('keydown', function (evt) {
      var step = evt.shiftKey ? 0.2 : 0.05;
      var dx = 0, dy = 0;
      if (evt.key === 'ArrowLeft') dx = -step;
      else if (evt.key === 'ArrowRight') dx = step;
      else if (evt.key === 'ArrowUp') dy = step;
      else if (evt.key === 'ArrowDown') dy = -step;
      else return;
      evt.preventDefault();
      moveSighting(i, pts[i][0] + dx, pts[i][1] + dy);
    });
  });

  el.reset.addEventListener('click', function () {
    pts = jaPoints();
    isDefault = true;
    el.reset.hidden = true;
    orbit = null;          // so the asteroid restarts from sighting 1
    refit();
    el.toggle.focus();
  });

  el.toggle.addEventListener('click', function () {
    running = !running;
    el.toggle.textContent = running ? 'Pause' : 'Play';
    kick();
  });

  // ---- Clock -------------------------------------------------------------

  function tick(now) {
    rafId = 0;
    if (!(running && visible)) { last = 0; return; }
    if (last) advance(Math.min(0.05, (now - last) / 1000) * YEARS_PER_SECOND, now < holdUntil);
    last = now;
    drawBodies();
    rafId = window.requestAnimationFrame(tick);
  }

  function kick() {
    if (!rafId && running && visible) {
      last = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      kick();
    }).observe(svg);
  }

  // ---- Opening sequence: three sightings appear, then the path is drawn ---

  function playIntro() {
    if (reducedMotion || !el.path.animate || !el.path.getTotalLength) return;
    var length = el.path.getTotalLength();
    if (!length) return;

    el.handles.forEach(function (h, i) {
      intro.push(h.animate([{ opacity: 0 }, { opacity: 1 }],
        { duration: 380, delay: 250 + i * 280, easing: 'ease-out', fill: 'backwards' }));
    });

    el.path.style.strokeDasharray = length + ' ' + length;
    var draw = el.path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
      { duration: 1700, delay: 1250, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)', fill: 'backwards' });
    draw.onfinish = draw.oncancel = function () { el.path.style.strokeDasharray = ''; };
    intro.push(draw);

    intro.push(el.asteroidGroup.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 400, delay: 2900, easing: 'ease-out', fill: 'backwards' }));

    holdUntil = window.performance.now() + 3100;
  }

  function endIntro() {
    if (!intro.length) return;
    intro.forEach(function (a) { try { a.finish(); } catch (err) { /* already done */ } });
    intro = [];
    holdUntil = 0;
  }

  // ---- Start -------------------------------------------------------------

  el.toggle.textContent = running ? 'Pause' : 'Play';
  layout();
  playIntro();
  kick();

  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(svg);
  else window.addEventListener('resize', layout);
  if (narrow.addEventListener) narrow.addEventListener('change', layout);
})();

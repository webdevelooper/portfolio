// Home headline hover: the letter under the cursor turns into a dashed outline inside a selection frame,
// with blinking specks around it. Letters can be dragged and spring back; a click kicks them upward.
// Plain JS adaptation of TechText from React Bits (https://reactbits.dev), scaled down for a 32px heading.
// The real heading stays in the page: a canvas covers it only while something moves.
(function () {
  var SPRING = 320, BOUNCE = .4, DASH = [2.5, 1.5], STROKE = 1, SPECKS = 12, GAP = 4, BLEED = 120;
  var hello = document.querySelector(".hello"), name = hello.querySelector(".name");
  var canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.setAttribute("aria-hidden", "true");
  hello.appendChild(canvas);
  var still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var glyphs = [], kicks = [], key = "", size, dpr, width, height, top, bottom, ink, family;
  var raf = 0, last = 0, pulse = 0, dragging = -1, press = { i: -1 }, grab = {}, pointer = { inside: false };
  var frame = { alpha: 0, i: -1 };

  function approach(a, b, dt, s) { return a + (b - a) * (1 - Math.exp(-dt / s)); }
  function noise() {
    var h = 2166136261;
    for (var i = 0; i < arguments.length; i++) {
      h = Math.imul(h ^ (arguments[i] | 0), 16777619);
      h ^= h >>> 13;
      h = Math.imul(h, 0x5bd1e995);
      h ^= h >>> 15;
    }
    return (h >>> 0) / 4294967296;
  }
  function signed(v) { return v > 0 ? "+" + v : v < 0 ? "−" + -v : "0"; }
  function busy() { return name.classList.length > 1; } // hero.js is still drawing or typing

  // A letter drawn once, filled or outlined, on whole device pixels so it matches the page text.
  function sprite(g, font, outline) {
    var pad = 4, left = Math.floor((g.x1 - pad) * dpr), up = Math.floor((g.y1 - pad) * dpr);
    var image = document.createElement("canvas"), c = image.getContext("2d");
    image.width = Math.ceil((g.x2 + pad) * dpr) - left;
    image.height = Math.ceil((g.y2 + pad) * dpr) - up;
    c.setTransform(dpr, 0, 0, dpr, -left, -up);
    c.font = font;
    c.fillStyle = c.strokeStyle = ink;
    if (outline) {
      c.lineJoin = "round";
      c.lineWidth = STROKE * 2;
      c.setLineDash(DASH);
      c.strokeText(g.char, g.x, g.base);
      c.globalCompositeOperation = "destination-out"; // keep only the outer half of the line
    }
    c.fillText(g.char, g.x, g.base);
    return { image: image, left: left, top: up };
  }

  // Letter positions come from the page itself, so kerning and font size always match.
  function layout() {
    var box = hello.getBoundingClientRect(), css = getComputedStyle(hello), page = document.documentElement.clientWidth;
    var color = getComputedStyle(hello.parentNode).color, ratio = Math.min(devicePixelRatio || 1, 3);
    var next = [box.left, box.width, page, css.fontSize, color, ratio].join();
    if (next === key) return;
    key = next;
    ink = color;
    dpr = ratio;
    family = css.fontFamily;
    size = parseFloat(css.fontSize);
    var x0 = Math.round(Math.max(0, box.left - BLEED)), y0 = Math.round(box.top - BLEED);
    width = Math.round(Math.min(page, box.right + BLEED)) - x0;
    height = Math.round(box.height + BLEED * 2);
    canvas.style.cssText = "left:" + (x0 - box.left) + "px;top:" + (y0 - box.top) + "px;width:" + width + "px;height:" + height + "px";
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    var font = css.fontWeight + " " + size + "px " + family;
    ctx.font = font;
    glyphs = [];
    var walker = document.createTreeWalker(hello, NodeFilter.SHOW_TEXT), range = document.createRange(), node;
    while ((node = walker.nextNode())) for (var i = 0; i < node.length; i++) {
      var char = node.data[i];
      if (!char.trim()) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      var r = range.getBoundingClientRect(), m = ctx.measureText(char);
      var g = { char: char, x: r.left - x0, base: Math.round(r.top - y0 + m.fontBoundingBoxAscent), dx: 0, dy: 0, vx: 0, vy: 0, outline: 0 };
      g.x1 = g.x - m.actualBoundingBoxLeft;
      g.x2 = g.x + m.actualBoundingBoxRight;
      g.y1 = g.base - m.actualBoundingBoxAscent;
      g.y2 = g.base + m.actualBoundingBoxDescent;
      g.fill = sprite(g, font);
      g.dashes = sprite(g, font, true);
      glyphs.push(g);
    }
    top = Math.min.apply(0, glyphs.map(function (g) { return g.y1; }));
    bottom = Math.max.apply(0, glyphs.map(function (g) { return g.y2; }));
    dragging = frame.i = -1;
    frame.alpha = 0;
    kicks = [];
  }

  function glyphAt(x, y) {
    if (y < top - 16 || y > bottom + 16) return -1;
    var best = -1, distance = 12;
    glyphs.forEach(function (g, i) {
      var a = g.x1 + g.dx, b = g.x2 + g.dx, d = x < a ? a - x : x > b ? x - b : 0;
      if (d < distance) { distance = d; best = i; }
    });
    return best;
  }
  function blit(art, dx, dy, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(art.image, art.left + Math.round(dx * dpr), art.top + Math.round(dy * dpr));
  }
  function edge(d, w, h) { // a point on the frame, and the direction pointing out of it
    d %= 2 * (w + h);
    if (d < 0) d += 2 * (w + h);
    if (d < w) return [frame.x1 + d, frame.y1, 0, -1];
    if ((d -= w) < h) return [frame.x2, frame.y1 + d, 1, 0];
    if ((d -= h) < w) return [frame.x2 - d, frame.y2, 0, 1];
    return [frame.x1, frame.y2 - (d - w), -1, 0];
  }
  function drawSpecks(a) {
    var w = frame.x2 - frame.x1, h = frame.y2 - frame.y1, seed = frame.i + 1, i, j, p;
    for (i = 0; i < SPECKS; i++) {
      var t = pulse / (.5 + noise(seed, i, 11) * 1.2) + noise(seed, i, 17), cycle = Math.floor(t), life = t - cycle;
      if (life > .7) continue;
      p = edge(noise(seed, i, cycle) * 2 * (w + h), w, h);
      var pick = noise(seed, i, cycle, 2), tone = noise(seed, i, cycle, 3), s = pick < .55 ? 1 : pick < .85 ? 2 : pick < .95 ? 3 : 5;
      var out = 3 + Math.floor(noise(seed, i, cycle, 1) * 5) * 2;
      var x = Math.round(p[0] + p[2] * out - s / 2), y = Math.round(p[1] + p[3] * out - s / 2);
      ctx.globalAlpha = a * (.3 + .6 * tone) * (life < .06 || (life > .32 && life < .36) ? .35 : 1);
      if (s === 5) ctx.strokeRect(x + .5, y + .5, s - 1, s - 1);
      else ctx.fillRect(x, y, s, s);
    }
    for (j = 0; j < 2; j++) for (i = 0; i < 4; i++) { // two short trails running around the frame
      p = edge((pulse * .42 + j * .5) * 2 * (w + h) - i * 4, w, h);
      ctx.globalAlpha = a * [.95, .55, .32, .16][i];
      ctx.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 1, 2, 2);
    }
  }
  function crisp(v) { return (Math.round(v * dpr) + .5) / dpr; }
  function drawFrame() {
    var g = glyphs[frame.i], a = frame.alpha;
    if (!g || a < .01) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    var moved = Math.hypot(g.dx, g.dy) > 1;
    if (moved) { // a line back to where the letter belongs
      var hx = (g.x1 + g.x2) / 2, hy = (g.y1 + g.y2) / 2;
      ctx.globalAlpha = .45 * a;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + g.dx, hy + g.dy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3);
    }
    var x1 = crisp(frame.x1), y1 = crisp(frame.y1), x2 = crisp(frame.x2), y2 = crisp(frame.y2);
    ctx.globalAlpha = .5 * a;
    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    ctx.globalAlpha = .95 * a;
    [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].forEach(function (c) { ctx.fillRect(c[0] - 1.5, c[1] - 1.5, 3, 3); });
    if (!still) drawSpecks(a);
    ctx.font = "10px " + family;
    ctx.globalAlpha = .62 * a;
    ctx.fillText(moved ? signed(Math.round(g.dx)) + ", " + signed(Math.round(-g.dy)) : g.char + "  " + Math.round(g.x2 - g.x1) + " × " + Math.round(g.y2 - g.y1), Math.round(frame.x1), Math.round(frame.y1) - 7);
  }

  function tick(now) {
    raf = 0;
    layout();
    var dt = Math.min(.05, Math.max(.001, (now - last) / 1000)), moving = false, damping = 2 * Math.sqrt(SPRING) * (1 - BOUNCE * .96);
    last = now;
    pulse += dt;
    kicks = kicks.filter(function (k) {
      if (k.at > pulse) return true;
      glyphs[k.i].vy -= k.v;
    });
    glyphs.forEach(function (g, i) {
      if (i === dragging) {
        // The letter stays inside the canvas, so it is never cut off.
        g.dx = approach(g.dx, Math.max(8 - g.x1, Math.min(width - 8 - g.x2, pointer.x - grab.x)), dt, .03);
        g.dy = approach(g.dy, Math.max(24 - g.y1, Math.min(height - 8 - g.y2, pointer.y - grab.y)), dt, .03);
        g.vx = g.vy = 0;
      } else if (Math.hypot(g.dx, g.dy) < .05 && Math.hypot(g.vx, g.vy) < .5) g.dx = g.dy = g.vx = g.vy = 0;
      else {
        g.vx += (-SPRING * g.dx - damping * g.vx) * dt;
        g.vy += (-SPRING * g.dy - damping * g.vy) * dt;
        g.dx += g.vx * dt;
        g.dy += g.vy * dt;
        moving = true;
      }
    });

    var focus = dragging >= 0 ? dragging : pointer.inside ? glyphAt(pointer.x, pointer.y) : -1, g = glyphs[focus];
    if (g) {
      var to = { x1: g.x1 + g.dx - GAP, y1: g.y1 + g.dy - GAP, x2: g.x2 + g.dx + GAP, y2: g.y2 + g.dy + GAP };
      var jump = frame.i < 0 || frame.alpha < .02;
      for (var side in to) frame[side] = jump ? to[side] : approach(frame[side], to[side], dt, focus === dragging ? .02 : .08);
      frame.i = focus;
    }
    frame.alpha = approach(frame.alpha, g ? 1 : 0, dt, .1);
    hello.style.cursor = dragging >= 0 ? "grabbing" : g ? "grab" : "";

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    glyphs.forEach(function (g, i) {
      var target = i === focus && i !== dragging ? 1 : 0, moved = Math.hypot(g.dx, g.dy);
      g.outline = approach(g.outline, target, dt, .09);
      if (Math.abs(g.outline - target) < .002) g.outline = target;
      else moving = true;
      if (moved > 1) blit(g.dashes, 0, 0, Math.min(1, moved / 24) * .55);
    });
    glyphs.forEach(function (g) {
      if (g.outline < 1) blit(g.fill, g.dx, g.dy, 1 - g.outline);
      if (g.outline > 0) blit(g.dashes, g.dx, g.dy, g.outline);
    });
    drawFrame();

    var live = pointer.inside || dragging >= 0 || moving || kicks.length > 0 || frame.alpha > .01;
    hello.classList.toggle("live", live); // at rest the page text itself is shown again
    if (live) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function kick(i) {
    var v = size * 11;
    kicks.push({ i: i, at: pulse, v: v });
    for (var d = 1; d < glyphs.length && (v *= .62) >= 30; d++) [i - d, i + d].forEach(function (j) {
      if (glyphs[j]) kicks.push({ i: j, at: pulse + d * .055, v: v });
    });
  }
  function locate(e) {
    var box = canvas.getBoundingClientRect();
    pointer.x = e.clientX - box.left;
    pointer.y = e.clientY - box.top;
  }
  function move(e) {
    if (busy()) return;
    layout();
    locate(e);
    pointer.inside = true;
    wake();
  }
  function release(e) {
    if (dragging >= 0) {
      dragging = -1;
      var box = hello.getBoundingClientRect();
      pointer.inside = e.pointerType !== "touch" && e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
    }
    if (e.type === "pointerup" && press.i >= 0 && !still && performance.now() - press.time < 450 && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) kick(press.i);
    press.i = -1;
    if (!busy()) wake();
  }
  hello.addEventListener("pointerenter", move);
  hello.addEventListener("pointermove", move);
  hello.addEventListener("pointerdown", function (e) {
    if (busy() || e.button) return;
    move(e);
    var i = glyphAt(pointer.x, pointer.y);
    if (i < 0) return;
    press = { i: i, x: e.clientX, y: e.clientY, time: performance.now() };
    dragging = i;
    grab = { x: pointer.x - glyphs[i].dx, y: pointer.y - glyphs[i].dy };
    hello.setPointerCapture(e.pointerId);
  });
  hello.addEventListener("pointerup", release);
  hello.addEventListener("pointercancel", release);
  hello.addEventListener("pointerleave", function () { if (dragging < 0) pointer.inside = false; });
})();

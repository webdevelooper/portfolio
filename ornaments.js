// A few small national ornaments, scattered in the empty space beside the container.
// They are grey dots at rest; the original colours show around the cursor.
(function () {
  var KINDS = { star: [80, 79], medal: [62, 93], vine: [44, 129] };
  var ORDER = ["star", "medal", "vine"];
  var CLEAR = 88, EDGE = 24;      // px kept free next to the container and at the screen edge
  var SLOT = 640, REACH = 110;    // one ornament per side in every slot; REACH matches the circle in .ornament .colour
  var shell = document.querySelector(".shell"), items = [], last = "", mouse = null, queued = false;

  function side(name) {
    var box = document.createElement("div");
    box.className = "ornaments " + name;
    box.setAttribute("aria-hidden", "true");
    return shell.appendChild(box);
  }
  var left = side("left"), right = side("right");

  function image(kind, name) {
    var img = new Image();
    img.src = "img/ornaments/" + kind + ".webp";
    img.className = name;
    img.alt = "";
    return img;
  }
  // Looks random, but stays the same on every visit and while resizing.
  function chance(n) { var v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }

  function fill(box, edge, side, gutter, height) {
    box.replaceChildren();
    box.style.width = gutter + "px";
    if (gutter < CLEAR + EDGE + 80) return;
    for (var i = 0; ; i++) {
      var kind = ORDER[(i + side * 2) % ORDER.length], size = KINDS[kind], seed = i * 2 + side;
      // The right side starts half a slot lower, so the two sides never line up.
      var top = 96 + (i + side / 2) * SLOT + chance(seed) * (SLOT / 2 - 140);
      if (top + size[1] + 40 > height) break;
      var away = CLEAR + chance(seed + 50) * (gutter - CLEAR - EDGE - size[0]), item = document.createElement("div");
      item.className = "ornament";
      item.style.cssText = "width:" + size[0] + "px;height:" + size[1] + "px;top:" + top + "px;" + edge + ":" + away + "px";
      item.append(image(kind, "grey"), image(kind, "colour"));
      box.append(item);
      items.push(item);
    }
  }
  function layout() {
    var gutter = Math.floor((document.documentElement.clientWidth - shell.offsetWidth) / 2), height = shell.offsetHeight;
    if (last === (last = gutter + "x" + height)) return;
    items = [];
    fill(left, "right", 0, gutter, height);
    fill(right, "left", 1, gutter, height);
    light();
  }

  function light() {
    queued = false;
    items.forEach(function (item) {
      var box = mouse && item.getBoundingClientRect();
      var x = mouse && mouse.x - box.left, y = mouse && mouse.y - box.top;
      var near = mouse && x > -REACH && y > -REACH && x < box.width + REACH && y < box.height + REACH;
      item.classList.toggle("near", !!near);
      if (near) {
        item.style.setProperty("--x", x + "px");
        item.style.setProperty("--y", y + "px");
      }
    });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(light); } }
  if (matchMedia("(hover:hover)").matches) {
    addEventListener("pointermove", function (e) { mouse = { x: e.clientX, y: e.clientY }; queue(); }, { passive: true });
    addEventListener("scroll", queue, { passive: true });
    document.documentElement.addEventListener("pointerleave", function () { mouse = null; queue(); });
  }

  new ResizeObserver(layout).observe(shell);
  addEventListener("resize", layout);
  layout();
})();

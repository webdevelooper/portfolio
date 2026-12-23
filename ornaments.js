// National ornaments in the empty space on both sides of the container.
// They are grey dots at rest; the original colours show around the cursor.
(function () {
  var KINDS = { star: [140, 138], medal: [108, 162], vine: [72, 212] };
  var ORDER = ["star", "medal", "vine"]; // from top to bottom, shifted in every column
  var COLUMN = 148, ROW = 232, FIRST = 92, REACH = 150; // px; REACH matches the circle in .ornament .colour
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
  function fill(box, edge, first, gutter, height) {
    box.replaceChildren();
    box.style.width = gutter + "px";
    // Columns start at the container and may be cut by the screen edge; every second one drops by half a row.
    for (var c = 0; FIRST + c * COLUMN < gutter + 20; c++) {
      for (var r = 0; ; r++) {
        var y = 120 + r * ROW + ((c + first) % 2) * ROW / 2;
        if (y + 110 > height) break;
        var kind = ORDER[(r + c * 2 + first) % ORDER.length], size = KINDS[kind], item = document.createElement("div");
        item.className = "ornament";
        item.style.cssText = "width:" + size[0] + "px;height:" + size[1] + "px;top:" + (y - size[1] / 2) + "px;" + edge + ":" + (FIRST + c * COLUMN - size[0] / 2) + "px";
        item.append(image(kind, "grey"), image(kind, "colour"));
        box.append(item);
        items.push(item);
      }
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

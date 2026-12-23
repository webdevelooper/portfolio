// Dotted shapes in the empty space on both sides of the container.
// Every shape is a vertical block on the same 12px dot grid with its own outline.
(function () {
  var STEP = 12, LANE = 24, BLOCK = 40, GAP = 3, NS = "http://www.w3.org/2000/svg";
  var shell = document.querySelector(".shell");

  // Each shape answers: is there a dot at column c, row r of a w x h block? Column 0 is next to the content.
  var shapes = [
    function stairs(c, r, w, h) {
      return Math.floor(c / 3) + Math.floor(r / 3) >= 4 && Math.floor((w - 1 - c) / 3) + Math.floor((h - 1 - r) / 3) >= 4;
    },
    function doorway(c, r, w, h) {
      var x = Math.abs(c + .5 - w / 2), top = w / 2, door = w / 5, up = h - r - .5;
      if (r + .5 < top && Math.hypot(x, top - r - .5) > top) return false;
      return !(x < door && (up < 13 || Math.hypot(x, up - 13) < door));
    },
    function ribbon(c, r, w, h) {
      var cut = w * .3 * (.5 + .5 * Math.sin(r / h * Math.PI * 3));
      return c + .5 >= cut && c + .5 <= w - (w * .3 - cut);
    },
    function skyline(c, r, w, h) {
      var i = Math.floor(c / 3) % 8;
      return r >= [9, 4, 12, 2, 6, 0, 8, 3][i] && r < h - [0, 7, 3, 10, 5, 12, 1, 6][i];
    },
    function bites(c, r, w, h) {
      var a = w * .36;
      return Math.hypot(c + .5, r - h * .28) > a && Math.hypot(w - c - .5, r - h * .7) > a;
    },
    function arrow(c, r, w, h) {
      var x = Math.abs(c + .5 - w / 2);
      return r >= w / 2 - x - .5 && r <= h - 1 - x;
    },
    function slash(c, r, w, h) {
      var s = .6;
      return r >= c * s && r <= h - 1 - (w - 1 - c) * s && Math.abs(r - h / 2 - (c - w / 2) * s) > 1.6;
    },
    function keyhole(c, r, w, h) {
      var x = Math.min(c, w - 1 - c), y = Math.min(r, h - 1 - r);
      return !(x < w / 4 && y < 7) && Math.abs(c + .5 - w / 2) + Math.abs(r + .5 - h / 2) > w * .3;
    }
  ];

  function side(name) {
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "dots " + name);
    svg.setAttribute("aria-hidden", "true");
    shell.appendChild(svg).appendChild(document.createElementNS(NS, "path"));
    return svg;
  }
  var left = side("left"), right = side("right");

  function draw(svg, mirrored, first, gutter, height) {
    var cols = Math.floor((gutter - 10) / STEP), rows = Math.floor((height - 8) / STEP), d = "";
    if (cols >= 8) {
      var lanes = Math.max(1, Math.round(cols / LANE)), w = Math.floor((cols - (lanes - 1) * 2) / lanes);
      for (var lane = 0; lane < lanes; lane++) {
        var n = Math.max(1, Math.round(rows / (BLOCK + GAP))), start = 0;
        for (var i = 0; i < n; i++) {
          var end = Math.round((i + 1) * (rows + GAP) / n), h = end - start - GAP;
          var shape = shapes[(first + i + lane * 3) % shapes.length];
          for (var r = 0; r < h; r++) for (var c = 0; c < w; c++) if (shape(c, r, w, h)) {
            var x = 14 + (lane * (w + 2) + c) * STEP;
            d += "M" + (mirrored ? gutter - x : x) + " " + (10 + (start + r) * STEP) + "h0";
          }
          start = end;
        }
      }
    }
    svg.style.width = gutter + "px";
    svg.firstChild.setAttribute("d", d);
  }

  var last = "";
  function update() {
    var gutter = Math.floor((document.documentElement.clientWidth - shell.offsetWidth) / 2), height = shell.offsetHeight;
    if (last === (last = gutter + "x" + height)) return;
    draw(left, true, 0, gutter, height);
    draw(right, false, 4, gutter, height);
  }
  new ResizeObserver(update).observe(shell);
  addEventListener("resize", update);
  update();
})();

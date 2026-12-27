// Home hero: draws a Figma-style text frame, types the name inside it, then lets the frame go.
// Loaded right after the heading so the finished name never flashes first.
// Without scripts, or with reduced motion, the finished heading is shown.
(function () {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  var name = document.querySelector(".hello .name"), text = name.querySelector(".text"), frame = name.querySelector(".frame");
  var full = text.textContent, typed = document.createElement("span"), caret = document.createElement("i"), rest = document.createElement("span");
  caret.className = "caret";
  rest.className = "rest"; // transparent, holds the final width so nothing shifts
  rest.textContent = full;
  name.style.width = name.getBoundingClientRect().width + "px"; // kerning changes while typing, the frame must not
  text.replaceChildren(typed, caret, rest);
  name.classList.add("waiting");

  function draw() {
    name.classList.replace("waiting", "drawing");
    frame.animate([{ width: "0", height: "0" }, { width: "100%", height: "100%" }], { duration: 550, easing: "cubic-bezier(.5,0,.2,1)" }).onfinish = function () {
      name.classList.replace("drawing", "typing");
      setTimeout(type, 120, 1);
    };
  }
  function type(n) {
    typed.textContent = full.slice(0, n);
    rest.textContent = full.slice(n);
    // Uneven rhythm, with a short pause at the space, so it reads as a person typing.
    if (n < full.length) return setTimeout(type, full[n] === " " ? 150 : 55 + Math.random() * 60, n + 1);
    name.classList.replace("typing", "typed");
    // The text is placed: the frame and caret fade, and the plain heading stays.
    setTimeout(function () {
      name.classList.replace("typed", "leaving");
      setTimeout(function () { text.textContent = full; name.classList.remove("leaving"); name.style.width = ""; }, 300);
    }, 700);
  }
  function start() { setTimeout(draw, 500); }
  if (!document.hidden) start();
  else document.addEventListener("visibilitychange", start, { once: true });
})();

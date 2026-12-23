// Hero portrait: colour spreads from where the cursor enters, and the portrait leans slightly toward it.
// The look and the timing live in style.css; this only reports where the cursor is. A tap toggles it on touch screens.
(function () {
  var avatar = document.querySelector(".avatar");
  function follow(e, enter) {
    var box = avatar.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    // The spread keeps its starting point while hovering, so the colour never slides around.
    if (enter) {
      avatar.style.setProperty("--x", x + "px");
      avatar.style.setProperty("--y", y + "px");
    }
    avatar.style.setProperty("--lean-x", (x / box.width * 2 - 1).toFixed(3));
    avatar.style.setProperty("--lean-y", (y / box.height * 2 - 1).toFixed(3));
  }
  avatar.addEventListener("pointerenter", function (e) {
    if (e.pointerType === "touch") return;
    follow(e, true);
    avatar.classList.add("on");
  });
  avatar.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") follow(e); });
  avatar.addEventListener("pointerleave", function (e) {
    if (e.pointerType === "touch") return;
    follow(e, true); // colour drains toward the side where the cursor left
    avatar.classList.remove("on");
  });
  avatar.addEventListener("click", function (e) {
    if (e.pointerType !== "touch") return;
    follow(e, true);
    avatar.classList.toggle("on");
  });
})();

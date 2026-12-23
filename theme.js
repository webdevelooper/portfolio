// Loaded in <head> so the theme is set before the first paint.
// Follows the system setting until the visitor picks a theme.
(function () {
  var root = document.documentElement, system = matchMedia("(prefers-color-scheme: dark)");
  function saved() { try { return localStorage.getItem("theme"); } catch (e) { return null; } }
  function apply(dark) {
    root.classList.toggle("dark", dark);
    var b = document.querySelector(".theme");
    if (b) b.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  }
  function current() { var s = saved(); return s ? s === "dark" : system.matches; }
  apply(current());
  system.addEventListener("change", function () { if (!saved()) apply(system.matches); });
  document.addEventListener("DOMContentLoaded", function () {
    apply(current());
    document.querySelector(".theme").addEventListener("click", function () {
      var dark = !root.classList.contains("dark");
      try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
      apply(dark);
    });
  });
})();

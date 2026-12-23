(function () {
  var root = document.documentElement, button = document.querySelector(".menu"), nav = document.getElementById("nav");
  function setMenu(open) {
    root.classList.toggle("nav-open", open);
    button.setAttribute("aria-expanded", open);
  }
  button.addEventListener("click", function () { setMenu(!root.classList.contains("nav-open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  matchMedia("(min-width:881px)").addEventListener("change", function () { setMenu(false); });

  // Local time in Łódź, next to the location in the sidebar.
  var clock = document.querySelector(".clock");
  var format = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Warsaw", hour: "2-digit", minute: "2-digit" });
  function tick() { clock.textContent = format.format(new Date()); }
  tick();
  setInterval(tick, 10000);
})();

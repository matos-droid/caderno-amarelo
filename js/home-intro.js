(function () {
  var root = document.documentElement;
  var title = document.querySelector(".home-title");
  var seenKey = "cadernoHomeSeen";

  function markSeen() {
    try {
      sessionStorage.setItem(seenKey, "1");
    } catch (error) {}
  }

  function showHome() {
    root.classList.remove("home-intro");
    root.classList.remove("home-intro-play");
    if (title) {
      title.style.transition = "";
      title.style.transform = "";
    }
    markSeen();
  }

  if (!root.classList.contains("home-intro") || !title) {
    markSeen();
    return;
  }

  markSeen();

  var started = false;
  function startHold() {
    if (started) return;
    started = true;
    window.setTimeout(play, 2000);
  }

  function play() {
    var first = title.getBoundingClientRect();
    root.classList.remove("home-intro");
    root.classList.add("home-intro-play");
    var last = title.getBoundingClientRect();
    var delta = first.top - last.top;
    title.style.transition = "none";
    title.style.transform = "translateY(" + delta + "px)";
    title.getBoundingClientRect();
    title.style.transition = "";
    title.style.transform = "";
    window.setTimeout(showHome, 800);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(startHold).catch(startHold);
    window.setTimeout(startHold, 400);
  } else {
    startHold();
  }
})();

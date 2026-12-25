(function () {
  var root = document.documentElement;
  var title = document.querySelector(".home-title");
  var seenKey = "cadernoHomeSeen";

  function markSeen() {
    try {
      sessionStorage.setItem(seenKey, "1");
    } catch (error) {}
  }

  function clearIntro() {
    root.classList.remove("home-intro");
    root.classList.remove("home-intro-play");
    root.style.removeProperty("--intro-pad-top");
    root.style.removeProperty("--intro-pad-bottom");
  }

  function showHome() {
    clearIntro();
    markSeen();
  }

  if (!root.classList.contains("home-intro") || !title) {
    markSeen();
    return;
  }

  markSeen();

  function bottomInset() {
    return window.matchMedia("(max-width: 700px)").matches ? 16 : 23;
  }

  function readFinalPadding() {
    var mobile = window.matchMedia("(max-width: 700px)").matches;
    return mobile
      ? { top: "48px", bottom: "46px" }
      : { top: "72px", bottom: "70px" };
  }

  function setIntroPadding() {
    var finalPadding = readFinalPadding();
    var header = document.querySelector(".home-header");
    var headerTop = header.getBoundingClientRect().top;
    var style = getComputedStyle(title);
    var textHeight = title.getBoundingClientRect().height
      - parseFloat(style.paddingTop)
      - parseFloat(style.paddingBottom);
    var textTop = window.innerHeight / 2 - textHeight / 2;
    var padTop = Math.max(0, textTop - headerTop);
    var padBottom = Math.max(0, window.innerHeight - bottomInset() - (textTop + textHeight));
    root.style.setProperty("--intro-pad-top", padTop + "px");
    root.style.setProperty("--intro-pad-bottom", padBottom + "px");
    return finalPadding;
  }

  var finalPadding = setIntroPadding();
  var started = false;

  function startHold() {
    if (started) return;
    started = true;
    finalPadding = setIntroPadding();
    window.setTimeout(play, 2000);
  }

  function play() {
    root.classList.add("home-intro-play");
    title.getBoundingClientRect();
    root.style.setProperty("--intro-pad-top", finalPadding.top);
    root.style.setProperty("--intro-pad-bottom", finalPadding.bottom);
    window.setTimeout(showHome, 800);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(startHold).catch(startHold);
    window.setTimeout(startHold, 400);
  } else {
    startHold();
  }
})();

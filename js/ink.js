(function () {
  var root = document.documentElement;

  function token(name, fallback) {
    var value = parseFloat(getComputedStyle(root).getPropertyValue(name));
    return isNaN(value) ? fallback : value;
  }

  function wearTransfer(wear) {
    var amount = Math.max(0, Math.min(1, wear));
    return (
      '<feComponentTransfer in="fiberAlpha" result="wear">' +
      '<feFuncA type="linear" slope="' +
      amount +
      '" intercept="' +
      (1 - amount) +
      '"></feFuncA>' +
      "</feComponentTransfer>"
    );
  }

  function filterMarkup(id, edge, frequency, wear, seed) {
    return (
      '<filter id="' +
      id +
      '" x="-12%" y="-30%" width="124%" height="160%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="' +
      frequency +
      '" numOctaves="2" seed="' +
      seed +
      '" result="edge"></feTurbulence>' +
      '<feDisplacementMap in="SourceGraphic" in2="edge" scale="' +
      edge +
      '" xChannelSelector="R" yChannelSelector="G" result="rough"></feDisplacementMap>' +
      '<feTurbulence type="fractalNoise" baseFrequency="' +
      (frequency + 0.35) +
      '" numOctaves="3" seed="' +
      (seed + 5) +
      '" result="fiber"></feTurbulence>' +
      '<feColorMatrix in="fiber" type="luminanceToAlpha" result="fiberAlpha"></feColorMatrix>' +
      wearTransfer(wear) +
      '<feComposite in="rough" in2="wear" operator="in"></feComposite>' +
      "</filter>"
    );
  }

  function lineImage(color, edge, frequency, wear) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="6" preserveAspectRatio="none">' +
      filterMarkup("line", edge, frequency, wear, 4) +
      '<rect x="0" y="2.5" width="640" height="1" fill="' +
      color +
      '" filter="url(#line)"></rect>' +
      "</svg>";
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }

  var titleEdge = token("--ink-title-edge", 1.05);
  var titleFrequency = token("--ink-title-frequency", 0.9);
  var titleWear = token("--ink-title-wear", 0.42);
  var lineEdge = token("--ink-line-edge", 1.15);
  var lineFrequency = token("--ink-line-frequency", 0.75);
  var lineWear = token("--ink-line-wear", 0.38);
  var bodyEdge = token("--ink-body-edge", 0.4);
  var bodyFrequency = token("--ink-body-frequency", 1.15);
  var bodyWear = token("--ink-body-wear", 0.2);

  var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  svg.innerHTML =
    "<defs>" +
    filterMarkup("ink-title", titleEdge, titleFrequency, titleWear, 2) +
    filterMarkup("ink-line", lineEdge, lineFrequency, lineWear, 9) +
    filterMarkup("ink-body", bodyEdge, bodyFrequency, bodyWear, 6) +
    "</defs>";
  root.appendChild(svg);

  root.style.setProperty("--ink-rule", lineImage("#010403", lineEdge, lineFrequency, lineWear));
  root.style.setProperty("--ink-rule-gold", lineImage("#e0bc66", lineEdge, lineFrequency, lineWear));
  root.classList.add("ink-ready");

  var LITE_KEY = "cadernoInkLiteUntil";
  var LITE_DAYS = 30;
  var SLOW_FRAME = 40;
  var SAMPLE_TIME = 600;

  var narrowQuery = window.matchMedia("(max-width: 700px)");
  var touchQuery = window.matchMedia("(hover: none) and (pointer: coarse)");
  // WebKit runs SVG filters on the CPU. That is Safari and every browser on iPad and iPhone,
  // where Chrome is WebKit too, so the vendor is what tells them apart from desktop Chrome.
  var webkitFilters = /^Apple/.test(navigator.vendor || "");
  var measuredSlow = false;
  var lite = false;

  function rememberedSlow() {
    try {
      return Number(localStorage.getItem(LITE_KEY)) > Date.now();
    } catch (error) {
      return false;
    }
  }

  function applyMode() {
    lite =
      webkitFilters ||
      narrowQuery.matches ||
      touchQuery.matches ||
      measuredSlow ||
      rememberedSlow();
    root.classList.toggle("ink-lite", lite);
    if (!lite) root.classList.remove("ink-busy");
  }

  var busyTimer = 0;

  window.cadernoInkBusy = function (duration) {
    if (!lite) return;
    root.classList.add("ink-busy");
    window.clearTimeout(busyTimer);
    busyTimer = window.setTimeout(function () {
      root.classList.remove("ink-busy");
    }, duration || 160);
  };

  // Any other browser starts with full ink and is judged by its real frame times while scrolling.
  // Two slow samples in a row are needed, so a single hiccup does not cost a good device its ink.
  var watching = false;
  var lastScroll = 0;
  var lastFrame = 0;
  var sampled = 0;
  var slow = 0;
  var slowSamples = 0;

  function watchFrame(now) {
    if (lite || document.hidden || now - lastScroll > 200) {
      watching = false;
      return;
    }
    if (lastFrame) {
      var delta = now - lastFrame;
      sampled += delta;
      if (delta > SLOW_FRAME) slow += delta;
    }
    lastFrame = now;
    if (sampled >= SAMPLE_TIME) {
      slowSamples = slow / sampled > 0.5 ? slowSamples + 1 : 0;
      sampled = 0;
      slow = 0;
      if (slowSamples === 2) {
        measuredSlow = true;
        try {
          localStorage.setItem(LITE_KEY, String(Date.now() + LITE_DAYS * 86400000));
        } catch (error) {}
        applyMode();
      }
    }
    window.requestAnimationFrame(watchFrame);
  }

  window.addEventListener(
    "scroll",
    function () {
      if (lite) {
        window.cadernoInkBusy(160);
        return;
      }
      lastScroll = performance.now();
      if (watching) return;
      watching = true;
      lastFrame = 0;
      window.requestAnimationFrame(watchFrame);
    },
    { passive: true, capture: true }
  );

  narrowQuery.addEventListener("change", applyMode);
  touchQuery.addEventListener("change", applyMode);
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) applyMode();
  });
  applyMode();
})();

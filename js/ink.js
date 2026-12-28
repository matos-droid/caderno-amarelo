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

  var mobileQuery = window.matchMedia("(max-width: 700px)");
  var busyTimer = 0;

  window.cadernoInkBusy = function (duration) {
    if (!mobileQuery.matches) return;
    root.classList.add("ink-busy");
    window.clearTimeout(busyTimer);
    busyTimer = window.setTimeout(function () {
      root.classList.remove("ink-busy");
    }, duration || 160);
  };

  window.addEventListener(
    "scroll",
    function () {
      window.cadernoInkBusy(160);
    },
    { passive: true, capture: true }
  );

  mobileQuery.addEventListener("change", function () {
    if (!mobileQuery.matches) root.classList.remove("ink-busy");
  });
})();

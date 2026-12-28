(function () {
  var root = document.documentElement;
  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mobileQuery = window.matchMedia("(max-width: 700px)");
  var crossDoc = "onpagereveal" in window;
  var leaving = false;

  function crossDocNav() {
    return crossDoc && !mobileQuery.matches;
  }

  function reducedMotion() {
    return motionQuery.matches;
  }

  function kindOf(href) {
    var url;
    try {
      url = new URL(href, window.location.href);
    } catch (error) {
      return null;
    }
    if (url.origin !== window.location.origin) return null;
    if (/\/recipes\/[^/]+\.html$/.test(url.pathname)) return "forward";
    if (url.pathname === "/" || /\/index\.html$/.test(url.pathname)) return "back";
    return null;
  }

  function remember(kind) {
    try {
      sessionStorage.setItem("cadernoNav", kind);
    } catch (error) {}
  }

  function clearMotion() {
    root.classList.remove(
      "page-enter",
      "page-enter-forward",
      "page-enter-back",
      "page-leave",
      "page-leave-forward",
      "page-leave-back",
      "page-nav-forward",
      "page-nav-back"
    );
  }

  function leave(href, kind) {
    if (leaving) return;
    leaving = true;
    remember(kind);
    root.classList.add("page-leave", "page-leave-" + kind);
    window.setTimeout(function () {
      window.location.href = href;
    }, 680);
  }

  window.cadernoNavigate = function (href) {
    var kind = kindOf(href) || "back";
    if (reducedMotion() || leaving) {
      window.location.href = href;
      return;
    }
    if (crossDocNav()) {
      remember(kind);
      window.location.href = href;
      return;
    }
    leave(href, kind);
  };

  document.addEventListener("click", function (event) {
    if (reducedMotion() || leaving || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest("a[href]");
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

    var onHome = document.body.classList.contains("home");
    var onRecipe = document.body.hasAttribute("data-recipe");
    var kind = kindOf(link.href);
    if (!((onHome && kind === "forward") || (onRecipe && kind === "back"))) return;

    remember(kind);
    if (crossDocNav()) return;
    event.preventDefault();
    leave(link.href, kind);
  });

  function kindFromHistory(event) {
    var activation = event.activation;
    var dest = activation && activation.entry && activation.entry.url;
    if (!dest) return null;
    var kind = kindOf(dest);
    var onHome = document.body.classList.contains("home");
    var onRecipe = document.body.hasAttribute("data-recipe");
    if (onHome && kind === "forward") return "forward";
    if (onRecipe && kind === "back") return "back";
    return null;
  }

  function applyNavClass(kind) {
    if (kind !== "forward" && kind !== "back") return;
    if (crossDocNav()) root.classList.add("page-nav-" + kind);
    else root.classList.add("page-enter", "page-enter-" + kind);
  }

  function unlockWhenIdle() {
    if (document.activeViewTransition) return;
    clearMotion();
  }

  function unlockSoon() {
    window.setTimeout(unlockWhenIdle, 1800);
  }

  function whenDocumentReady() {
    if (document.readyState !== "loading") return Promise.resolve();
    return new Promise(function (resolve) {
      document.addEventListener("DOMContentLoaded", resolve, { once: true });
    });
  }

  function preparePage() {
    if (typeof window.cadernoPreparePage === "function") window.cadernoPreparePage();
  }

  function pageReady() {
    return whenDocumentReady()
      .then(function () {
        preparePage();
        if (document.fonts && document.fonts.ready) return document.fonts.ready;
      })
      .then(function () {
        preparePage();
      })
      .catch(function () {
        preparePage();
      });
  }

  window.addEventListener("pageswap", function (event) {
    if (reducedMotion()) return;
    var kind = null;
    try {
      kind = sessionStorage.getItem("cadernoNav");
    } catch (error) {}
    if (kind !== "forward" && kind !== "back") kind = kindFromHistory(event);
    if (kind !== "forward" && kind !== "back") return;
    remember(kind);
    if (!event.viewTransition || !crossDocNav()) {
      if (!mobileQuery.matches) clearMotion();
      return;
    }
    try {
      event.viewTransition.types.add(kind);
    } catch (error) {}
    root.classList.add("page-nav-" + kind);
    event.viewTransition.finished.finally(clearMotion);
    unlockSoon();
  });

  window.addEventListener("pagereveal", function (event) {
    if (reducedMotion()) {
      clearMotion();
      return;
    }
    var kind = null;
    try {
      kind = sessionStorage.getItem("cadernoNav");
      if (kind === "forward" || kind === "back") sessionStorage.removeItem("cadernoNav");
    } catch (error) {}
    if (kind === "forward" || kind === "back") applyNavClass(kind);
    if (!event.viewTransition || !crossDocNav()) {
      if (!mobileQuery.matches) clearMotion();
      return;
    }
    root.classList.remove("page-enter", "page-enter-forward", "page-enter-back");
    if (typeof event.viewTransition.waitUntil === "function") {
      event.viewTransition.waitUntil(pageReady());
    } else {
      pageReady();
    }
    event.viewTransition.finished.finally(clearMotion);
    unlockSoon();
  });

  if (document.readyState === "complete") unlockSoon();
  else window.addEventListener("load", unlockSoon);

  document.body.addEventListener("animationend", function (event) {
    if (event.target !== document.body) return;
    if (root.classList.contains("page-enter-forward")) clearMotion();
  });

  root.addEventListener("animationend", function (event) {
    if (event.target !== root) return;
    if (root.classList.contains("page-enter-back")) clearMotion();
  });

  window.addEventListener("pageshow", function (event) {
    leaving = false;
    if (event.persisted) clearMotion();
    else unlockSoon();
  });
})();

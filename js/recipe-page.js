(function () {
  try {
    sessionStorage.setItem("cadernoFromRecipe", "1");
  } catch (error) {}

  var recipeClosing = false;

  function closeRecipeOnEscape(event) {
    if (event.key !== "Escape" && event.key !== "Esc") return;
    if (event.repeat || recipeClosing) return;
    recipeClosing = true;
    event.preventDefault();
    event.stopPropagation();
    if (document.activeViewTransition) {
      try {
        document.activeViewTransition.skipTransition();
      } catch (error) {}
    }
    if (window.cadernoNavigate) window.cadernoNavigate("../index.html");
    else window.location.href = "../index.html";
    window.setTimeout(function () {
      if (document.body && document.body.hasAttribute("data-recipe")) recipeClosing = false;
    }, 800);
  }

  document.addEventListener("keydown", closeRecipeOnEscape, true);
  document.addEventListener("keyup", closeRecipeOnEscape, true);

  setupWakeLock();
  placeHandNote();
  fillRecipeCategories();
  setupShoppingList();
  window.cadernoPreparePage = function () {
    setupWakeLock();
    placeHandNote();
    fillRecipeCategories();
    setupShoppingList();
  };

  const recipeBody = document.querySelector(".recipe-body");
  const method = recipeBody && recipeBody.querySelector(".method");
  const methodList = method && method.querySelector("ol");
  if (methodList) {
    methodList.setAttribute("role", "list");
  }
  const notes = recipeBody && recipeBody.querySelector(":scope > .notes");
  if (method && notes) {
    const column = document.createElement("div");
    column.className = "method-column";
    method.parentNode.insertBefore(column, method);
    column.appendChild(method);
    column.appendChild(notes);
  }

  function placeHandNote() {
    const handNote = document.querySelector(".hand-note");
    if (!handNote || handNote.dataset.placed === "1") return;
    const rotate = (Math.random() * 8 - 4).toFixed(2);
    const right = Math.round(32 + Math.random() * 58);
    const shift = Math.round(Math.random() * 16 - 8);
    handNote.style.setProperty("--hand-note-rotate", rotate + "deg");
    handNote.style.setProperty("--hand-note-shift", shift + "px");
    handNote.style.right = right + "px";
    handNote.dataset.placed = "1";
  }

  function fillRecipeCategories() {
    const recipe = window.RECIPE;
    const root = document.getElementById("categories");
    if (!recipe || !window.RecipeClassify || !root || root.childNodes.length) return;
    fillChips("categories", window.RecipeClassify.classify(recipe).categories);
  }

  function fillChips(id, items) {
    const root = document.getElementById(id);
    if (!root) return;
    root.innerHTML = items
      .map(function (item) {
        return '<span class="chip chip-category">' + escapeHtml(item) + "</span>";
      })
      .join("");
  }

  function setupShoppingList() {
    const section = document.querySelector(".ingredients");
    const head = section && section.querySelector(".ingredients-head");
    if (!section || !head || head.dataset.shopReady === "1") return;
    head.dataset.shopReady = "1";

    const slug = document.body.getAttribute("data-recipe") || "recipe";
    const storageKey = "cadernoShop:" + slug;
    const items = Array.prototype.slice.call(section.querySelectorAll("ul > li"));
    const button = document.createElement("button");
    button.className = "shop-toggle";
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "Lista de compras");
    button.innerHTML =
      '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
      '<rect class="shop-toggle-frame" x="0.75" y="0.75" width="30.5" height="30.5" fill="none" stroke="currentColor" stroke-width="1.5"></rect>' +
      '<path d="M7.2 10.2 8.6 11.6 11.4 8.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"></path>' +
      '<path d="M14 10.4h11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"></path>' +
      '<path d="M7.2 16.2 8.6 17.6 11.4 14.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"></path>' +
      '<path d="M14 16.4h11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"></path>' +
      '<path d="M7.2 22.2 8.6 23.6 11.4 20.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"></path>' +
      '<path d="M14 22.4h11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"></path>' +
      "</svg>";
    head.appendChild(button);

    function readChecks() {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
        return Array.isArray(saved) ? saved : [];
      } catch (error) {
        return [];
      }
    }

    function writeChecks(checks) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(checks));
      } catch (error) {}
    }

    function saveChecks() {
      const next = items
        .map(function (entry, entryIndex) {
          const box = entry.querySelector("input");
          return box && box.checked ? entryIndex : -1;
        })
        .filter(function (entryIndex) {
          return entryIndex !== -1;
        });
      writeChecks(next);
    }

    function applyCheck(item, checked) {
      const input = item && item.querySelector("input");
      if (!input || input.checked === checked) return;
      input.checked = checked;
      item.classList.toggle("is-checked", checked);
    }

    let painting = false;
    let paintChecked = false;
    let suppressClick = false;
    let shopMotion = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function stopPaint() {
      painting = false;
      section.classList.remove("is-painting");
    }

    function mountChecks() {
      const checks = readChecks();
      items.forEach(function (item, index) {
        let label = item.querySelector(".shop-item");
        if (!label) {
          const text = item.textContent;
          item.textContent = "";
          label = document.createElement("label");
          label.className = "shop-item";
          const input = document.createElement("input");
          input.type = "checkbox";
          input.checked = checks.indexOf(index) !== -1;
          const span = document.createElement("span");
          span.textContent = text;
          label.appendChild(input);
          label.appendChild(span);
          item.appendChild(label);
          input.addEventListener("change", function () {
            item.classList.toggle("is-checked", input.checked);
            saveChecks();
          });
        }
        const input = label.querySelector("input");
        item.classList.toggle("is-checked", !!(input && input.checked));
      });
    }

    function unmountChecks() {
      items.forEach(function (item) {
        const label = item.querySelector(".shop-item");
        if (label) item.textContent = label.querySelector("span").textContent;
        item.classList.remove("is-checked");
      });
      section.classList.remove("is-shopping", "is-shop-collapsed");
    }

    function setShopping(on) {
      const token = ++shopMotion;
      button.setAttribute("aria-pressed", on ? "true" : "false");
      if (!on) stopPaint();
      if (typeof window.cadernoInkBusy === "function") window.cadernoInkBusy(280);

      if (on) {
        section.classList.add("is-shopping", "is-shop-collapsed");
        mountChecks();
        if (reduceMotion.matches) {
          section.classList.remove("is-shop-collapsed");
          return;
        }
        section.offsetWidth;
        window.requestAnimationFrame(function () {
          if (token !== shopMotion) return;
          section.classList.remove("is-shop-collapsed");
        });
        return;
      }

      if (!section.querySelector(".shop-item")) {
        section.classList.remove("is-shopping", "is-shop-collapsed");
        return;
      }

      section.classList.add("is-shop-collapsed");
      if (reduceMotion.matches) {
        unmountChecks();
        return;
      }

      const sample = section.querySelector(".shop-item input");
      let finished = false;
      function finish(event) {
        if (finished || token !== shopMotion) return;
        if (event && (event.target !== sample || event.propertyName !== "transform")) return;
        finished = true;
        if (sample) sample.removeEventListener("transitionend", finish);
        unmountChecks();
      }
      if (sample) sample.addEventListener("transitionend", finish);
      window.setTimeout(finish, 280);
    }

    section.addEventListener("pointerdown", function (event) {
      if (!section.classList.contains("is-shopping") || event.button !== 0) return;
      const row = event.target.closest(".shop-item");
      if (!row || !section.contains(row)) return;
      if (event.pointerType === "touch" && event.target !== row.querySelector("input")) return;
      const item = row.closest("li");
      const input = row.querySelector("input");
      if (!item || !input) return;
      painting = true;
      paintChecked = !input.checked;
      applyCheck(item, paintChecked);
      saveChecks();
      section.classList.add("is-painting");
      section.setPointerCapture(event.pointerId);
      suppressClick = true;
      event.preventDefault();
    });

    section.addEventListener("click", function (event) {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);

    section.addEventListener("pointermove", function (event) {
      if (!painting) return;
      const target = document.elementFromPoint(event.clientX, event.clientY);
      const row = target && target.closest(".shop-item");
      if (!row || !section.contains(row)) return;
      applyCheck(row.closest("li"), paintChecked);
      saveChecks();
    });

    section.addEventListener("pointerup", stopPaint);
    section.addEventListener("pointercancel", stopPaint);

    button.addEventListener("click", function () {
      setShopping(button.getAttribute("aria-pressed") !== "true");
    });
  }

  function setupWakeLock() {
    const control = document.querySelector(".wake-control");
    const button = control && control.querySelector(".wake-switch");
    const text = button && button.querySelector(".wake-switch-text");
    if (!control || !button || !text || control.dataset.ready === "1") return;
    control.dataset.ready = "1";

    if (!("wakeLock" in navigator)) {
      control.hidden = true;
      const reveal = document.querySelector(".wake-reveal");
      if (reveal) reveal.hidden = true;
      return;
    }

    let sentinel = null;
    let wanted = false;
    let pending = false;

    function render(on) {
      button.setAttribute("aria-checked", on ? "true" : "false");
      text.textContent = on ? "On" : "Off";
    }

    async function acquire() {
      try {
        const next = await navigator.wakeLock.request("screen");
        sentinel = next;
        next.addEventListener("release", function () {
          if (sentinel === next) sentinel = null;
        });
        return true;
      } catch (error) {
        sentinel = null;
        return false;
      }
    }

    async function release() {
      const current = sentinel;
      sentinel = null;
      if (!current) return;
      try {
        await current.release();
      } catch (error) {}
    }

    const label = control.querySelector(".wake-label");
    if (label) {
      label.addEventListener("click", function () {
        button.focus();
        button.click();
      });
    }

    button.addEventListener("click", async function () {
      if (pending) return;
      pending = true;
      try {
        if (wanted) {
          wanted = false;
          render(false);
          await release();
          return;
        }
        wanted = true;
        const ok = await acquire();
        if (!ok || !wanted) {
          wanted = false;
          render(false);
          await release();
          return;
        }
        render(true);
      } finally {
        pending = false;
      }
    });

    document.addEventListener("visibilitychange", async function () {
      if (document.visibilityState !== "visible" || !wanted || sentinel || pending) return;
      pending = true;
      try {
        const ok = await acquire();
        if (!ok) {
          wanted = false;
          render(false);
        }
      } finally {
        pending = false;
      }
    });

    window.addEventListener("pagehide", function () {
      wanted = false;
      release();
    });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
})();

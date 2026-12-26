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
  window.cadernoPreparePage = function () {
    setupWakeLock();
    placeHandNote();
    fillRecipeCategories();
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

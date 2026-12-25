(function () {
  try {
    sessionStorage.setItem("cadernoFromRecipe", "1");
  } catch (error) {}

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (window.cadernoNavigate) window.cadernoNavigate("../index.html");
      else window.location.href = "../index.html";
    }
  });

  const handNote = document.querySelector(".hand-note");
  if (handNote) {
    const rotate = (Math.random() * 8 - 4).toFixed(2);
    const right = Math.round(32 + Math.random() * 58);
    const shift = Math.round(Math.random() * 16 - 8);
    handNote.style.setProperty("--hand-note-rotate", rotate + "deg");
    handNote.style.setProperty("--hand-note-shift", shift + "px");
    handNote.style.right = right + "px";
  }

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

  const recipe = window.RECIPE;
  if (!recipe || !window.RecipeClassify) return;

  const result = window.RecipeClassify.classify(recipe);
  fillChips("categories", result.categories);

  function fillChips(id, items) {
    const root = document.getElementById(id);
    if (!root) return;
    root.innerHTML = items
      .map(function (item) {
        return '<span class="chip chip-category">' + escapeHtml(item) + "</span>";
      })
      .join("");
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
})();

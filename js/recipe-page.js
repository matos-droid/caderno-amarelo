(function () {
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      window.location.href = "../index.html";
    }
  });

  const recipeBody = document.querySelector(".recipe-body");
  const method = recipeBody && recipeBody.querySelector(".method");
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
  fillChips("tags", result.tags);

  function fillChips(id, items) {
    const root = document.getElementById(id);
    if (!root) return;
    const chipClass = id === "categories" ? "chip chip-category" : "chip chip-tag";
    root.innerHTML = items
      .map(function (item) {
        return '<span class="' + chipClass + '">' + escapeHtml(item) + "</span>";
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

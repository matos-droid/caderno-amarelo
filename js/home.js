(function () {
  const recipes = window.RECIPES || [];
  const classify = window.RecipeClassify;
  if (!classify) return;

  const searchForm = document.getElementById("search-form");
  const searchInput = document.getElementById("search");
  const filtersRoot = document.getElementById("filters");
  const listRoot = document.getElementById("recipe-list");
  const emptyRoot = document.getElementById("empty");

  const catalog = recipes.map(function (recipe) {
    const result = classify.classify(recipe);
    return {
      recipe: recipe,
      categories: result.categories,
      tags: result.tags,
      haystack: normalize(
        [recipe.name, recipe.subtitle, recipe.notes]
          .concat(recipe.ingredients || [], recipe.steps || [], result.categories, result.tags)
          .join(" ")
      ),
    };
  });

  const categories = unique(
    catalog.reduce(function (all, item) {
      return all.concat(item.categories);
    }, [])
  );

  let activeCategory = "";

  renderFilters();
  renderList();

  searchInput.addEventListener("input", renderList);
  searchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    renderList();
  });

  function renderFilters() {
    filtersRoot.innerHTML = categories
      .map(function (category) {
        return (
          '<button type="button" class="chip chip-category chip-filter" data-category="' +
          escapeHtml(category) +
          '" aria-pressed="false">' +
          escapeHtml(category) +
          "</button>"
        );
      })
      .join("");

    filtersRoot.addEventListener("click", function (event) {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      const category = button.getAttribute("data-category");
      activeCategory = activeCategory === category ? "" : category;
      Array.prototype.forEach.call(filtersRoot.querySelectorAll("[data-category]"), function (item) {
        item.setAttribute("aria-pressed", item.getAttribute("data-category") === activeCategory ? "true" : "false");
      });
      renderList();
    });
  }

  function renderList() {
    const query = normalize(searchInput.value);
    const visible = catalog.filter(function (item) {
      const matchesQuery = !query || item.haystack.indexOf(query) !== -1;
      const matchesCategory = !activeCategory || item.categories.indexOf(activeCategory) !== -1;
      return matchesQuery && matchesCategory;
    });

    listRoot.innerHTML = visible
      .map(function (item) {
        return (
          "<li><a href=\"" +
          escapeHtml(item.recipe.href) +
          '"><span class="recipe-name">' +
          escapeHtml(item.recipe.name) +
          "</span>" +
          (item.recipe.subtitle
            ? '<span class="recipe-subtitle">' + escapeHtml(item.recipe.subtitle) + "</span>"
            : "") +
          "</a></li>"
        );
      })
      .join("");

    emptyRoot.hidden = visible.length > 0;
    listRoot.hidden = visible.length === 0;
  }

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  function unique(list) {
    return list.filter(function (item, index) {
      return list.indexOf(item) === index;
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

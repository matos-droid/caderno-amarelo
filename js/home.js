(function () {
  const recipes = window.RECIPES || [];
  const classify = window.RecipeClassify;
  if (!classify) return;

  const searchForm = document.getElementById("search-form");
  const searchInput = document.getElementById("search");
  const filtersRoot = document.getElementById("filters");
  const moreRoot = document.getElementById("filters-more");
  const toggle = document.getElementById("filter-toggle");
  const listRoot = document.getElementById("recipe-list");
  const emptyRoot = document.getElementById("empty");
  const leafRoot = document.getElementById("home-leaf");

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

  const featured = ["Pratos principais", "Acompanhamentos", "Molhos", "Sobremesas", "Arrozes"];
  const overflowGroups = [
    ["Carnes", "Aves", "Peixes e frutos do mar"],
    ["Assados", "Grelhados", "Fritos", "Salteados"],
    ["Brasileira", "Italiana", "Peruana"],
  ];
  const featuredVisible = featured.filter(function (category) {
    return categories.indexOf(category) !== -1;
  });
  const overflow = categories.filter(function (category) {
    return featuredVisible.indexOf(category) === -1;
  });

  let activeCategory = "";
  let expanded = false;

  renderFilters();
  renderList();

  searchInput.addEventListener("input", renderList);
  searchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    renderList();
  });

  toggle.addEventListener("click", function () {
    expanded = !expanded;
    syncExpanded();
  });

  function renderFilters() {
    filtersRoot.innerHTML = featuredVisible.map(chipHtml).join("");
    moreRoot.innerHTML = groupedOverflowHtml();
    toggle.hidden = overflow.length === 0;
    syncExpanded();

    document.querySelector(".filter-bar").addEventListener("click", function (event) {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      const category = button.getAttribute("data-category");
      activeCategory = activeCategory === category ? "" : category;
      Array.prototype.forEach.call(document.querySelectorAll("[data-category]"), function (item) {
        item.setAttribute("aria-pressed", item.getAttribute("data-category") === activeCategory ? "true" : "false");
      });
      if (overflow.indexOf(activeCategory) !== -1) {
        expanded = true;
        syncExpanded();
      }
      renderList();
    });
  }

  function groupedOverflowHtml() {
    const known = overflowGroups.reduce(function (all, group) {
      return all.concat(group);
    }, []);
    const groups = overflowGroups
      .map(function (group) {
        return group.filter(function (category) {
          return overflow.indexOf(category) !== -1;
        });
      })
      .filter(function (group) {
        return group.length > 0;
      });
    const rest = overflow.filter(function (category) {
      return known.indexOf(category) === -1;
    });
    if (rest.length) groups.push(rest);

    return groups
      .map(function (group) {
        return group.map(chipHtml).join("");
      })
      .join('<span class="filter-sep" aria-hidden="true"></span>');
  }

  function chipHtml(category) {
    return (
      '<button type="button" class="chip chip-category chip-filter" data-category="' +
      escapeHtml(category) +
      '" aria-pressed="false">' +
      escapeHtml(category) +
      "</button>"
    );
  }

  function syncExpanded() {
    moreRoot.hidden = !expanded;
    toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
    toggle.setAttribute("aria-label", expanded ? "Mostrar menos categorias" : "Mostrar mais categorias");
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
          '</span><span class="recipe-list-tags chip-list">' +
          item.categories
            .map(function (category) {
              return '<span class="chip chip-category">' + escapeHtml(category) + "</span>";
            })
            .join("") +
          "</span></a></li>"
        );
      })
      .join("");

    emptyRoot.hidden = visible.length > 0;
    listRoot.hidden = visible.length === 0;
    leafRoot.hidden = visible.length === 0;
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

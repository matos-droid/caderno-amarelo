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
  const mealTypes = ["Pratos principais", "Acompanhamentos", "Lanches", "Molhos", "Sobremesas", "Arrozes", "Massas"];
  const overflowGroups = [
    ["Lanches", "Massas"],
    ["Carnes", "Aves", "Peixes e frutos do mar"],
    ["Assados", "Grelhados", "Fritos", "Salteados"],
    ["Brasileira", "Italiana", "Peruana"],
  ];
  const mobileQuery = window.matchMedia("(max-width: 700px)");
  const featuredVisible = featured.filter(function (category) {
    return categories.indexOf(category) !== -1;
  });
  const overflow = categories.filter(function (category) {
    return featuredVisible.indexOf(category) === -1;
  });

  let activeCategory = "";
  let expanded = false;
  let searchOpen = false;

  renderFilters();
  renderList();
  window.cadernoPreparePage = function () {
    if (!filtersRoot.childNodes.length) renderFilters();
    if (!listRoot.childNodes.length) renderList();
  };

  const searchClear = document.getElementById("search-clear");
  const searchGlass = searchClear && searchClear.querySelector(".search-icon-glass");
  const searchClearIcon = searchClear && searchClear.querySelector(".search-icon-clear");

  function syncSearchClear() {
    if (!searchClear || !searchGlass || !searchClearIcon) return;
    const hasQuery = searchInput.value.length > 0;
    searchForm.classList.toggle("has-query", hasQuery);
    searchClear.classList.toggle("is-clear", hasQuery);
    searchClear.setAttribute("aria-label", hasQuery ? "Limpar busca" : "Buscar");
    searchClear.tabIndex = hasQuery || mobileQuery.matches ? 0 : -1;
    if (hasQuery) {
      searchGlass.setAttribute("hidden", "");
      searchClearIcon.removeAttribute("hidden");
    } else {
      searchGlass.removeAttribute("hidden");
      searchClearIcon.setAttribute("hidden", "");
    }
  }

  function clearSearch() {
    searchInput.value = "";
    syncSearchClear();
    syncMobileChrome();
    renderList();
    searchInput.focus({ preventScroll: true });
  }

  searchInput.addEventListener("input", function () {
    syncSearchClear();
    syncMobileChrome();
    renderList();
  });
  searchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    renderList();
    searchInput.blur();
  });
  searchInput.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      event.preventDefault();
      clearSearch();
    }
  });
  if (searchClear) {
    searchClear.addEventListener("click", function () {
      if (mobileQuery.matches && !searchOpen) {
        openMobileSearch();
        return;
      }
      if (!searchInput.value) {
        searchInput.focus({ preventScroll: true });
        return;
      }
      clearSearch();
    });
  }
  syncSearchClear();
  syncMobileChrome();

  searchInput.addEventListener("focus", function () {
    if (!mobileQuery.matches) return;
    searchOpen = true;
    expanded = false;
    syncExpanded();
    syncMobileChrome();
  });

  searchInput.addEventListener("blur", function () {
    if (!mobileQuery.matches || searchInput.value) return;
    window.setTimeout(function () {
      if (document.activeElement === searchInput || document.activeElement === searchClear) return;
      searchOpen = false;
      syncMobileChrome();
    }, 0);
  });

  toggle.addEventListener("click", function () {
    expanded = !expanded;
    if (mobileQuery.matches && expanded) {
      searchOpen = false;
      searchInput.blur();
    }
    syncExpanded();
    syncMobileChrome();
  });

  document.querySelector(".filter-bar").addEventListener("click", function (event) {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    const category = button.getAttribute("data-category");
    activeCategory = activeCategory === category ? "" : category;
    Array.prototype.forEach.call(document.querySelectorAll("[data-category]"), function (item) {
      item.setAttribute("aria-pressed", item.getAttribute("data-category") === activeCategory ? "true" : "false");
    });
    if (!mobileQuery.matches && overflow.indexOf(activeCategory) !== -1) {
      expanded = true;
      syncExpanded();
    }
    renderList();
  });

  mobileQuery.addEventListener("change", function () {
    searchOpen = false;
    expanded = false;
    renderFilters();
    syncMobileChrome();
  });

  function openMobileSearch() {
    searchOpen = true;
    expanded = false;
    syncExpanded();
    syncMobileChrome();
    searchInput.focus({ preventScroll: true });
  }

  function syncMobileChrome() {
    const toolbar = document.querySelector(".home-toolbar");
    if (!toolbar) return;
    const mobile = mobileQuery.matches;
    if (!mobile) searchOpen = false;
    const searchWasOpen = toolbar.classList.contains("is-search-open");
    const categoriesWereOpen = toolbar.classList.contains("is-categories-open");
    const searchIsOpen = mobile && (searchOpen || searchInput.value.length > 0);
    const categoriesAreOpen = mobile && expanded;
    toolbar.classList.toggle("is-search-open", searchIsOpen);
    toolbar.classList.toggle("is-categories-open", categoriesAreOpen);
    if (
      mobile &&
      (searchWasOpen !== searchIsOpen || categoriesWereOpen !== categoriesAreOpen) &&
      typeof window.cadernoInkBusy === "function"
    ) {
      window.cadernoInkBusy(400);
    }
    if (typeof searchClear !== "undefined" && searchClear && mobile) searchClear.tabIndex = 0;
  }

  function renderFilters() {
    if (mobileQuery.matches) {
      filtersRoot.innerHTML = "";
      moreRoot.innerHTML = '<div class="filter-groups">' + groupedHtml(mobileGroups()) + "</div>";
    } else {
      filtersRoot.innerHTML = featuredVisible.map(chipHtml).join("");
      moreRoot.innerHTML = groupedOverflowHtml();
    }
    toggle.hidden = overflow.length === 0;
    syncExpanded();
    syncPressed();
  }

  function mobileGroups() {
    return [mealTypes]
      .concat(overflowGroups.slice(1))
      .map(function (group) {
        return group.filter(function (category) {
          return categories.indexOf(category) !== -1;
        });
      })
      .filter(function (group) {
        return group.length > 0;
      });
  }

  function groupedHtml(groups) {
    return groups
      .map(function (group) {
        return '<div class="filter-group">' + group.map(chipHtml).join("") + "</div>";
      })
      .join("");
  }

  function syncPressed() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-category]"), function (item) {
      item.setAttribute("aria-pressed", item.getAttribute("data-category") === activeCategory ? "true" : "false");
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
    moreRoot.hidden = mobileQuery.matches ? false : !expanded;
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

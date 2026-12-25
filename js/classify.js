/**
 * Derives categories and tags from recipe text so the same dish
 * can be found through different mental models.
 */
(function (global) {
  const CATEGORY_RULES = [
    { label: "Carnes", sources: ["identity", "ingredients"], pattern: /\b(file|carne|bife|picanha|alcatra|costela|porco|lombo|bacon|linguica|cordeiro|aparas de carne)\b/i },
    { label: "Aves", sources: ["identity", "ingredients"], pattern: /\b(frango|galinha|chester|pato)\b/i },
    { label: "Peixes e frutos do mar", sources: ["identity", "ingredients"], pattern: /\b(peixe|salmao|atum|bacalhau|camarao|lula|polvo|marisco|lagosta|caranguejo|anchova|ceviche)\b/i },
    { label: "Massas", sources: ["identity", "ingredients"], pattern: /\b(massa(?! folhada)|macarrao|espaguete|nhoque|lasanha|ravioli|penne)\b/i },
    { label: "Arrozes", sources: ["identity", "ingredients"], pattern: /\b(arroz|risoto|paella)\b/i },
    { label: "Molhos", sources: ["identity"], pattern: /\b(molho|fundo|roux)\b/i },
    { label: "Acompanhamentos", sources: ["identity"], pattern: /\b(batatas?|pure|couscous|arroz|farofa|farofinha|feijao)\b/i },
    { label: "Sopas e caldos", sources: ["identity"], pattern: /\b(sopa|caldo|canja)\b/i },
    { label: "Saladas", sources: ["identity"], pattern: /\bsalada\b/i },
    { label: "Sobremesas", sources: ["identity"], pattern: /\b(sobremesa|bolo|pudim|mousse|brigadeiro|sorvete|pera|suspiro|taca)\b/i },
    { label: "Lanches", sources: ["identity"], pattern: /\b(lanche|sanduiche|hamburguer|wrap|tapioca|pao de queijo)\b/i },
    { label: "Pratos principais", sources: ["identity"], pattern: /\b(file|carne|frango|peixe|lomo|ceviche|causa|pato|picanha|estrogonofe|steakes?)\b/i },
    { label: "Peruana", sources: ["identity", "ingredients"], pattern: /\b(peruana|peruano|lomo saltado|aji panco|ceviche|causa|aji)\b/i },
    { label: "Brasileira", sources: ["identity"], pattern: /\b(brasileira|brasileiro|feijoada|moqueca|farofa|farofinha|feijao|estrogonofe|pao de queijo|mineiro)\b/i },
    { label: "Italiana", sources: ["identity"], pattern: /\b(italiana|italiano|risoto|nhoque|carbonara|piamontese|putanesca|pesto|sugo|burro|fungado)\b/i },
    { label: "Salteados", sources: ["identity", "method"], pattern: /\b(saltead[oa]|salteia|saltear|wok)\b/i },
    { label: "Fritos", sources: ["identity", "method"], pattern: /\b(frit[oa]s?|fritar|frite)\b/i },
    { label: "Assados", sources: ["identity", "method"], pattern: /\b(assad[oa]s?|assar|asse|forno|gratin)/i },
    { label: "Grelhados", sources: ["identity", "method"], pattern: /\b(grelhad[oa]s?|grelhar|grelhe|churrasco)\b/i },
  ];

  const TAG_RULES = [
    { label: "filé mignon", pattern: /\bfile mignon\b/i },
    { label: "cebola", pattern: /\bcebola/i },
    { label: "tomate", pattern: /\btomate/i },
    { label: "pimentão", pattern: /\bpimentao\b/i },
    { label: "alho", pattern: /\balho\b/i },
    { label: "coentro", pattern: /\bcoentro\b/i },
    { label: "batata", pattern: /\bbatatas?/i },
    { label: "batata frita", pattern: /\bbatatas? em palitos|\bfrite as batatas|\bfritas\b/i },
    { label: "arroz", pattern: /\barroz\b/i },
    { label: "açafrão", pattern: /\bacafrao\b/i },
    { label: "molho inglês", pattern: /\bmolho ingles\b/i },
    { label: "vinagre", pattern: /\bvinagre\b/i },
    { label: "aji panco", pattern: /\baji panco\b/i },
    { label: "picante", pattern: /\b(aji panco|pasta de pimenta|picante|pimenta dedo)\b/i },
    { label: "salteado", pattern: /\b(saltead[oa]|salteia|saltear)\b/i },
    { label: "frito", pattern: /\b(frit[oa]s?|fritar|frite)\b/i },
    { label: "peruana", pattern: /\b(peruana|peruano|lomo saltado|ceviche|causa)\b/i },
    { label: "bacon", pattern: /\bbacon\b/i },
    { label: "cogumelo", pattern: /\b(champignon|funghi|cogumelo)\b/i },
    { label: "queijo", pattern: /\b(queijo|parmesao|mussarela|provolone|gorgonzola|requeijao)\b/i },
    { label: "creme de leite", pattern: /\bcreme de leite\b/i },
    { label: "vinho", pattern: /\bvinho\b/i },
    { label: "manjericão", pattern: /\bmanjericao\b/i },
    { label: "limão", pattern: /\blimao\b/i },
    { label: "forno", pattern: /\b(forno|asse|assar|gratin)/i },
    { label: "manteiga", pattern: /\bmanteiga\b/i },
    { label: "farinha", pattern: /\bfarinha\b/i },
  ];

  function join(parts) {
    return parts.filter(Boolean).join(" \n ");
  }

  function texts(recipe) {
    const ingredients = join(recipe.ingredients || []);
    const method = join(recipe.steps || []);
    const identity = join([recipe.name, recipe.subtitle]);
    const full = join([identity, ingredients, method, recipe.notes]);

    return {
      identity: fold(identity),
      ingredients: fold(ingredients),
      method: fold(method),
      full: fold(full),
    };
  }

  function fold(text) {
    return stripSpoonMeasures(text)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function stripSpoonMeasures(text) {
    return text
      .replace(/colher(?:es)?\s*\(\s*sopa\s*\)/gi, "colher")
      .replace(/colher(?:es)?\s+de\s+sopa/gi, "colher");
  }

  function unique(list) {
    return [...new Set(list)];
  }

  function matches(rule, source) {
    return rule.sources.some(function (key) {
      return rule.pattern.test(source[key] || "");
    });
  }

  function classify(recipe) {
    const source = texts(recipe);
    const categories = CATEGORY_RULES.filter(function (rule) {
      return matches(rule, source);
    }).map(function (rule) {
      return rule.label;
    });
    const tags = TAG_RULES.filter(function (rule) {
      return rule.pattern.test(source.full);
    }).map(function (rule) {
      return rule.label;
    });

    return {
      categories: unique(categories),
      tags: unique(tags),
    };
  }

  global.RecipeClassify = { classify: classify };
})(window);

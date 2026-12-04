
import type { Locale } from "@/lib/i18n/config";

import {
  localizeIngredient,
  matchesIngredient,
} from "@/lib/i18n/ingredientVocabulary";

export function searchKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, " ");
}

type Labels = readonly [
  string,
  string,
  string,
  ...string[]
];

// Canonical ingredient names and approved aliases.
// Preserve the team's existing ingredient identities.
const ingredients: readonly Labels[] = [
  ["Rice", "Arroz", "Arroz"],
  ["Chicken", "Pollo", "Frango"],
  [
    "Chicken Breast",
    "Pechuga de pollo",
    "Peito de frango",
  ],
  ["Beef", "Carne de res", "Carne bovina"],
  ["Pork", "Cerdo", "Carne suína"],
  ["Eggs", "Huevos", "Ovos", "egg", "huevo", "ovo"],
  ["Milk", "Leche", "Leite"],
  ["Butter", "Mantequilla", "Manteiga"],
  ["Sugar", "Azúcar", "Açúcar"],
  ["Salt", "Sal", "Sal"],
  ["Flour", "Harina", "Farinha"],
  ["Olive Oil", "Aceite de oliva", "Azeite de oliva"],
  ["Garlic", "Ajo", "Alho"],
  ["Onion", "Cebolla", "Cebola", "onions"],
  ["Tomatoes", "Tomates", "Tomates", "tomato", "tomate"],
  [
    "Potatoes",
    "Papas",
    "Batatas",
    "potato",
    "papa",
    "patata",
    "patatas",
    "batata",
  ],
  [
    "Carrots",
    "Zanahorias",
    "Cenouras",
    "carrot",
    "zanahoria",
    "cenoura",
  ],
  ["Lemon", "Limón", "Limão"],
  ["Cinnamon", "Canela", "Canela"],
  ["Pasta", "Pasta", "Macarrão"],
  ["Bread", "Pan", "Pão"],
  ["Cheese", "Queso", "Queijo"],
  ["Salmon", "Salmón", "Salmão"],
  ["Lentils", "Lentejas", "Lentilhas"],
  ["Chickpeas", "Garbanzos", "Grão-de-bico"],
];

// Shared category translations.
const categories: readonly Labels[] = [
  ["Beef", "Carne de res", "Carne bovina"],
  ["Breakfast", "Desayuno", "Café da manhã"],
  ["Chicken", "Pollo", "Frango"],
  ["Dessert", "Postres", "Sobremesas", "Postre", "Sobremesa"],
  ["Goat", "Cabrito", "Cabrito"],
  ["Lamb", "Cordero", "Cordeiro"],
  ["Miscellaneous", "Otros", "Diversos", "Varios"],
  ["Pasta", "Pasta", "Massas"],
  ["Pork", "Cerdo", "Carne suína"],
  [
    "Seafood",
    "Pescados y mariscos",
    "Peixes e frutos do mar",
    "Mariscos y pescado",
    "Frutos do mar",
  ],
  [
    "Side",
    "Guarniciones",
    "Acompanhamentos",
    "Acompañamiento",
    "Acompanhamento",
  ],
  [
    "Starter",
    "Entradas",
    "Entradas",
    "Entrante",
    "Entrada",
  ],
  ["Vegan", "Vegano", "Vegano"],
  ["Vegetarian", "Vegetariano", "Vegetariano"],
];

// Common recipe-name search aliases.
const titles: readonly Labels[] = [
  ["Rice pudding", "Arroz con leche", "Arroz doce"],
  ["Chicken soup", "Sopa de pollo", "Sopa de frango"],
  [
    "Chocolate cake",
    "Pastel de chocolate",
    "Bolo de chocolate",
    "torta de chocolate",
  ],
  ["Apple pie", "Tarta de manzana", "Torta de maçã"],
];

function indexLabels(rows: readonly Labels[]) {
  const index = new Map<string, Labels>();
  const ambiguous = new Set<string>();

  // Do not silently overwrite conflicting aliases.
  for (const row of rows) {
    for (const label of row) {
      const key = searchKey(label);

      if (!key || ambiguous.has(key)) {
        continue;
      }

      const existing = index.get(key);

      if (
        existing &&
        searchKey(existing[0]) !== searchKey(row[0])
      ) {
        index.delete(key);
        ambiguous.add(key);
        continue;
      }

      index.set(key, row);
    }
  }

  // Exact canonical names always take priority.
  for (const row of rows) {
    index.set(searchKey(row[0]), row);
  }

  return index;
}

const ingredientLabels = indexLabels(ingredients);
const categoryLabels = indexLabels(categories);
const titleLabels = indexLabels(titles);

function localized(
  value: string,
  locale: Locale,
  labels: Map<string, Labels>
): string {
  const index =
    locale === "es"
      ? 1
      : locale === "pt-BR"
        ? 2
        : 0;

  return labels.get(searchKey(value))?.[index] ?? value;
}

// Main ingredient display function.
// Use approved aliases first, then our larger dictionary.
export function ingredientLabel(
  value: string,
  locale: Locale
): string {
  const row = ingredientLabels.get(searchKey(value));

  if (row) {
    return localized(value, locale, ingredientLabels);
  }

  return localizeIngredient(value, locale);
}

// Main category display function.
export function categoryLabel(
  value: string,
  locale: Locale
): string {
  return localized(value, locale, categoryLabels);
}

// Preserve canonical ingredient identities for pantry
// storage, shopping lists and recipe matching.
export function ingredientIdentity(
  value: string
): string {
  return searchKey(
    ingredientLabels.get(searchKey(value))?.[0] ??
      value
  );
}

export function resolveCategory(
  value: string
): string {
  return (
    categoryLabels.get(searchKey(value))?.[0] ??
    value
  );
}

export function resolveIngredient(
  value: string
): string {
  return (
    ingredientLabels.get(searchKey(value))?.[0] ??
    value
  );
}

// Resolve an ingredient against the actual API catalog.
// Ambiguous translated names must not select an
// unrelated ingredient automatically.
export function resolveCatalogIngredient(
  value: string,
  options: string[]
): string | undefined {
  const key = searchKey(value);

  if (!key) return undefined;

  const exact = options.filter(
    (option) => searchKey(option) === key
  );

  if (exact.length === 1) {
    return exact[0];
  }

  const identity = ingredientIdentity(value);

  const aliases = options.filter(
    (option) =>
      ingredientIdentity(option) === identity
  );

  if (aliases.length === 1) {
    return aliases[0];
  }

  if (aliases.length > 1 || exact.length > 1) {
    return undefined;
  }

  // Try exact translated labels from our expanded
  // vocabulary, never partial matches.
  const translatedMatches = options.filter(
    (option) =>
      searchKey(ingredientLabel(option, "es")) === key ||
      searchKey(ingredientLabel(option, "pt-BR")) === key ||
      searchKey(localizeIngredient(option, "es")) === key ||
      searchKey(localizeIngredient(option, "pt-BR")) === key
  );

  return translatedMatches.length === 1
    ? translatedMatches[0]
    : undefined;
}

// Search English, Spanish and Portuguese labels,
// regardless of the currently selected language.
export function ingredientMatches(
  value: string,
  input: string,
  locale: Locale
): boolean {
  const term = searchKey(input);

  if (!term) return true;

  const row = ingredientLabels.get(
    ingredientIdentity(value)
  );

  const labels = [
    value,
    ingredientLabel(value, locale),
    ingredientLabel(value, "en"),
    ingredientLabel(value, "es"),
    ingredientLabel(value, "pt-BR"),
    ...(row ?? []),
  ];

  return (
    labels.some((label) =>
      searchKey(label).includes(term)
    ) ||
    matchesIngredient(value, input, locale)
  );
}

// Preserve the original recipe query and add a known
// English alias when available.
export function titleQueries(
  query: string
): string[] {
  const key = searchKey(query);

  const alias =
    titleLabels.get(key)?.[0] ??
    ingredientLabels.get(key)?.[0];

  if (
    alias &&
    searchKey(alias) !== key
  ) {
    return [query, alias];
  }

  return [query];
}

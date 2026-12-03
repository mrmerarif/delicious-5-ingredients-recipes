import type { Locale } from "@/lib/i18n/config";

export function searchKey(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase().replace(/[\s_]+/g, " ");
}

const ingredients = [
  ["Rice", "Arroz", "Arroz"], ["Chicken", "Pollo", "Frango"],
  ["Chicken Breast", "Pechuga de pollo", "Peito de frango"],
  ["Beef", "Carne de res", "Carne bovina"], ["Pork", "Cerdo", "Carne suína"],
  ["Eggs", "Huevos", "Ovos", "egg", "huevo", "ovo"],
  ["Milk", "Leche", "Leite"], ["Butter", "Mantequilla", "Manteiga"],
  ["Sugar", "Azúcar", "Açúcar"], ["Salt", "Sal", "Sal"],
  ["Flour", "Harina", "Farinha"], ["Olive Oil", "Aceite de oliva", "Azeite de oliva"],
  ["Garlic", "Ajo", "Alho"], ["Onion", "Cebolla", "Cebola", "onions"],
  ["Tomatoes", "Tomates", "Tomates", "tomato", "tomate"],
  ["Potatoes", "Papas", "Batatas", "potato", "papa", "patata", "patatas", "batata"],
  ["Carrots", "Zanahorias", "Cenouras", "carrot", "zanahoria", "cenoura"],
  ["Lemon", "Limón", "Limão"], ["Cinnamon", "Canela", "Canela"],
  ["Pasta", "Pasta", "Macarrão"], ["Bread", "Pan", "Pão"],
  ["Cheese", "Queso", "Queijo"], ["Salmon", "Salmón", "Salmão"],
  ["Lentils", "Lentejas", "Lentilhas"], ["Chickpeas", "Garbanzos", "Grão-de-bico"],
] as const;

const categories = [
  ["Beef", "Carne de res", "Carne bovina"], ["Breakfast", "Desayuno", "Café da manhã"],
  ["Chicken", "Pollo", "Frango"], ["Dessert", "Postre", "Sobremesa"],
  ["Goat", "Cabrito", "Cabrito"], ["Lamb", "Cordero", "Cordeiro"],
  ["Miscellaneous", "Otros", "Diversos"], ["Pasta", "Pasta", "Massas"],
  ["Pork", "Cerdo", "Carne suína"], ["Seafood", "Mariscos y pescado", "Frutos do mar"],
  ["Side", "Acompañamiento", "Acompanhamento"], ["Starter", "Entrante", "Entrada"],
  ["Vegan", "Vegano", "Vegano"], ["Vegetarian", "Vegetariano", "Vegetariano"],
] as const;

type Labels = readonly [string, string, string, ...string[]];

function indexLabels(rows: readonly Labels[]) {
  const index = new Map<string, Labels>();
  for (const row of rows) for (const label of row) index.set(searchKey(label), row);
  return index;
}

const ingredientLabels = indexLabels(ingredients);
const categoryLabels = indexLabels(categories);
const titleLabels = indexLabels([
  ["Rice pudding", "Arroz con leche", "Arroz doce"],
  ["Chicken soup", "Sopa de pollo", "Sopa de frango"],
  ["Chocolate cake", "Pastel de chocolate", "Bolo de chocolate", "torta de chocolate"],
  ["Apple pie", "Tarta de manzana", "Torta de maçã"],
]);

function localized(value: string, locale: Locale, labels: Map<string, Labels>) {
  return labels.get(searchKey(value))?.[locale === "es" ? 1 : locale === "pt-BR" ? 2 : 0] ?? value;
}

export const ingredientLabel = (value: string, locale: Locale) => localized(value, locale, ingredientLabels);
export const categoryLabel = (value: string, locale: Locale) => localized(value, locale, categoryLabels);
export const ingredientIdentity = (value: string) => searchKey(ingredientLabels.get(searchKey(value))?.[0] ?? value);
export const resolveCategory = (value: string) => categoryLabels.get(searchKey(value))?.[0] ?? value;
export const resolveIngredient = (value: string) => ingredientLabels.get(searchKey(value))?.[0] ?? value;

export function resolveCatalogIngredient(value: string, options: string[]) {
  const matches = options.filter((option) => searchKey(option) === searchKey(value));
  if (matches.length === 1) return matches[0];
  const aliases = options.filter((option) => ingredientIdentity(option) === ingredientIdentity(value));
  return aliases.length === 1 ? aliases[0] : undefined;
}

export function ingredientMatches(value: string, input: string, locale: Locale) {
  const term = searchKey(input);
  return [value, ingredientLabel(value, locale), ...(ingredientLabels.get(ingredientIdentity(value)) ?? [])]
    .some((label) => searchKey(label).includes(term));
}

export function titleQueries(query: string) {
  const alias = titleLabels.get(searchKey(query))?.[0] ?? ingredientLabels.get(searchKey(query))?.[0];
  return alias && searchKey(alias) !== searchKey(query) ? [query, alias] : [query];
}

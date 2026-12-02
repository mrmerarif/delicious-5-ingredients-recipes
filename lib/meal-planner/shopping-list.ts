import type { RecipeIngredient } from "@/types/recipe";
import { ingredientIdentity } from "@/lib/recipes/vocabulary";

const unitAliases: Record<string, [string, number]> = {
  g: ["g", 1], gram: ["g", 1], grams: ["g", 1],
  kg: ["g", 1000], kilogram: ["g", 1000], kilograms: ["g", 1000],
  ml: ["ml", 1], l: ["ml", 1000], liter: ["ml", 1000], litre: ["ml", 1000],
  cup: ["cup", 1], cups: ["cup", 1],
  tbsp: ["tbsp", 1], tablespoon: ["tbsp", 1], tablespoons: ["tbsp", 1],
  tsp: ["tsp", 1], teaspoon: ["tsp", 1], teaspoons: ["tsp", 1],
  oz: ["oz", 1], lb: ["lb", 1], lbs: ["lb", 1],
};

const fractionChars: Record<string, string> = {
  "¼": "1/4", "½": "1/2", "¾": "3/4", "⅓": "1/3", "⅔": "2/3", "⅛": "1/8",
};

function parseMeasurement(text: string) {
  const normalized = text.replace(/[¼½¾⅓⅔⅛]/g, (char) => " " + fractionChars[char]).trim();
  const match = normalized.match(/^(?:(\d+)\s+)?(\d+\/\d+|\d+(?:\.\d+)?)\s*([a-z]+)?\.?$/i);
  if (!match) return null;
  const [, whole, measure, rawUnit] = match;
  const [numerator, denominator = "1"] = measure.split("/");
  const quantity = Number(whole ?? 0) + Number(numerator) / Number(denominator);
  const unit = rawUnit ? unitAliases[rawUnit.toLowerCase()] : ["", 1] as const;
  if (!unit || !Number.isFinite(quantity)) return null;
  return { unit: unit[0], quantity: quantity * unit[1] };
}

export function combineIngredients(ingredients: RecipeIngredient[]) {
  const groups = new Map<string, {
    key: string;
    name: string;
    totals: Map<string, number>;
    separate: Map<string, number>;
  }>();

  for (const ingredient of ingredients) {
    const key = ingredientIdentity(ingredient.sourceName ?? ingredient.name);
    const group = groups.get(key) ?? { key, name: ingredient.name, totals: new Map(), separate: new Map() };
    groups.set(key, group);
    const raw = ingredient.measurement ?? (ingredient.quantity !== undefined
      ? [ingredient.quantity, ingredient.unit].filter(Boolean).join(" ")
      : ingredient.originalText === ingredient.name ? "" : ingredient.originalText ?? "");
    const amount = parseMeasurement(raw);
    if (amount) {
      group.totals.set(amount.unit, (group.totals.get(amount.unit) ?? 0) + amount.quantity);
    } else if (raw) {
      group.separate.set(raw, (group.separate.get(raw) ?? 0) + 1);
    }
  }

  return [...groups.values()];
}

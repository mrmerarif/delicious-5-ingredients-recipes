
import type { Locale } from "./config";

const categories: Record<string, [string, string]> = {
  beef: ["Carne de res", "Carne bovina"],
  chicken: ["Pollo", "Frango"],
  dessert: ["Postres", "Sobremesas"],
  lamb: ["Cordero", "Cordeiro"],
  miscellaneous: ["Varios", "Diversos"],
  pasta: ["Pasta", "Massas"],
  pork: ["Cerdo", "Carne suína"],
  seafood: ["Pescados y mariscos", "Peixes e frutos do mar"],
  side: ["Guarniciones", "Acompanhamentos"],
  starter: ["Entradas", "Entradas"],
  vegan: ["Vegano", "Vegano"],
  vegetarian: ["Vegetariano", "Vegetariano"],
  breakfast: ["Desayuno", "Café da manhã"],
  goat: ["Cabrito", "Cabrito"],
};

export function localizeCategory(
  value: string,
  locale: Locale
): string {
  if (locale === "en") return value;

  return (
    categories[value.trim().toLowerCase()]?.[
      locale === "es" ? 0 : 1
    ] ?? value
  );
}

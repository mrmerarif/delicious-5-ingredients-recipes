
import type { Recipe, RecipeIngredient } from "@/types/recipe";

export type MealType =
  | "breakfast"
  | "lunch"
  | "dinner"
  | "snack";

export interface PlannedIngredient {
  key: string;
  ingredient: RecipeIngredient;
  available: boolean;
}

export interface PlannedMeal {
  id: string;
  recipeId: string;
  source?: string;
  title: string;
  imageUrl?: string;
  date: string;
  mealType: MealType;
  addedAt: string;
  ingredients?: PlannedIngredient[];
}

export type NewPlannedMeal = Omit<
  PlannedMeal,
  "id" | "addedAt"
>;

const STORAGE_KEY = "delicious5:meal-planner:v1";

export const MEAL_PLANNER_UPDATED =
  "delicious5:meal-planner-updated";

export const RECIPE_INGREDIENTS_UPDATED =
  "delicious5:ingredients-updated";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function notifyMealPlannerUpdated(): void {
  if (!isBrowser()) return;

  window.dispatchEvent(
    new Event(MEAL_PLANNER_UPDATED)
  );
}

function isMealType(value: unknown): value is MealType {
  return (
    value === "breakfast" ||
    value === "lunch" ||
    value === "dinner" ||
    value === "snack"
  );
}

export function getRecipeIngredientStorageKey(
  recipe: Pick<Recipe, "id" | "source">
): string {
  return `delicious5:recipe:${recipe.source}:${recipe.id}:ingredients`;
}

export function readRecipeIngredientChecks(
  recipe: Pick<Recipe, "id" | "source">
): boolean[] {
  if (!isBrowser()) return [];

  try {
    const raw = window.localStorage.getItem(
      getRecipeIngredientStorageKey(recipe)
    );

    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);

    if (
      Array.isArray(parsed) &&
      parsed.every(
        (item) => typeof item === "boolean"
      )
    ) {
      return parsed;
    }

    return [];
  } catch {
    return [];
  }
}

export function saveRecipeIngredientChecks(
  recipe: Pick<Recipe, "id" | "source">,
  checked: boolean[]
): void {
  if (!isBrowser()) return;

  window.localStorage.setItem(
    getRecipeIngredientStorageKey(recipe),
    JSON.stringify(checked)
  );

  window.dispatchEvent(
    new Event(RECIPE_INGREDIENTS_UPDATED)
  );
}

export function createPlannedIngredients(
  recipe: Recipe
): PlannedIngredient[] {
  const checked = readRecipeIngredientChecks(recipe);

  return recipe.ingredients.map(
    (ingredient, index) => ({
      key: `${recipe.source}:${recipe.id}:${index}`,
      ingredient: { ...ingredient },
      available: checked[index] ?? false,
    })
  );
}

function isPlannedIngredient(
  value: unknown
): value is PlannedIngredient {
  if (
    typeof value !== "object" ||
    value === null
  ) {
    return false;
  }

  const item = value as Partial<PlannedIngredient>;

  return (
    typeof item.key === "string" &&
    typeof item.available === "boolean" &&
    typeof item.ingredient === "object" &&
    item.ingredient !== null &&
    typeof item.ingredient.name === "string"
  );
}

export function getPlannedMeals(): PlannedMeal[] {
  if (!isBrowser()) return [];

  try {
    const stored = window.localStorage.getItem(
      STORAGE_KEY
    );

    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (item): item is PlannedMeal =>
          typeof item === "object" &&
          item !== null &&
          typeof item.id === "string" &&
          typeof item.recipeId === "string" &&
          typeof item.title === "string" &&
          typeof item.date === "string" &&
          isMealType(item.mealType)
      )
      .map((meal) => ({
        ...meal,
        ingredients: Array.isArray(meal.ingredients)
          ? meal.ingredients.filter(isPlannedIngredient)
          : undefined,
      }));
  } catch (error) {
    console.error(
      "Unable to read saved meal plans:",
      error
    );

    return [];
  }
}

function writeMeals(meals: PlannedMeal[]): void {
  if (!isBrowser()) {
    throw new Error(
      "Meal Planner storage is only available in the browser."
    );
  }

  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(meals)
  );

  notifyMealPlannerUpdated();
}

export function addPlannedMeal(
  meal: NewPlannedMeal
): PlannedMeal {
  const meals = getPlannedMeals();

  const duplicate = meals.some(
    (existing) =>
      existing.recipeId === meal.recipeId &&
      existing.source === meal.source &&
      existing.date === meal.date &&
      existing.mealType === meal.mealType
  );

  if (duplicate) {
    throw new Error(
      "This recipe is already scheduled for that date and meal."
    );
  }

  const plannedMeal: PlannedMeal = {
    ...meal,
    ingredients: meal.ingredients?.map((item) => ({
      ...item,
      ingredient: { ...item.ingredient },
    })),
    id: crypto.randomUUID(),
    addedAt: new Date().toISOString(),
  };

  writeMeals([
    ...meals,
    plannedMeal,
  ]);

  return plannedMeal;
}

export function updatePlannedMeal(
  id: string,
  changes: Partial<
    Pick<
      PlannedMeal,
      "date" | "mealType" | "ingredients"
    >
  >
): PlannedMeal | null {
  const meals = getPlannedMeals();

  const existing = meals.find(
    (meal) => meal.id === id
  );

  if (!existing) return null;

  const updated: PlannedMeal = {
    ...existing,
    ...changes,
  };

  const duplicate = meals.some(
    (meal) =>
      meal.id !== id &&
      meal.recipeId === updated.recipeId &&
      meal.source === updated.source &&
      meal.date === updated.date &&
      meal.mealType === updated.mealType
  );

  if (duplicate) {
    throw new Error(
      "This recipe is already scheduled for that date and meal."
    );
  }

  writeMeals(
    meals.map((meal) =>
      meal.id === id ? updated : meal
    )
  );

  return updated;
}

export function updatePlannedMealIngredient(
  mealId: string,
  ingredientKey: string,
  available: boolean
): PlannedMeal | null {
  const meal = getPlannedMeals().find(
    (item) => item.id === mealId
  );

  if (!meal?.ingredients) return null;

  if (
    !meal.ingredients.some(
      (item) => item.key === ingredientKey
    )
  ) {
    return null;
  }

  const ingredients = meal.ingredients.map(
    (item) =>
      item.key === ingredientKey
        ? { ...item, available }
        : item
  );

  return updatePlannedMeal(mealId, {
    ingredients,
  });
}

export function removePlannedMeal(
  id: string
): void {
  if (!isBrowser()) return;

  writeMeals(
    getPlannedMeals().filter(
      (meal) => meal.id !== id
    )
  );
}

export function getMealsForDate(
  date: string
): PlannedMeal[] {
  return getPlannedMeals().filter(
    (meal) => meal.date === date
  );
}

export function getMealsForRecipe(
  recipeId: string
): PlannedMeal[] {
  return getPlannedMeals().filter(
    (meal) => meal.recipeId === recipeId
  );
}

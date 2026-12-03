
import RecipeCookingExperience from "./RecipeCookingExperience";

import type { Recipe } from "../../types/recipe";
import type { Dictionary } from "../../lib/i18n/dictionaries";

interface RecipeDetailsProps {
  recipe: Recipe;
  dictionary: Dictionary;
  pantryLabels?: string[];
}

export default function RecipeDetails({
  recipe,
  dictionary,
  pantryLabels,
}: RecipeDetailsProps) {
  return (
    <RecipeCookingExperience
      recipe={recipe}
      dictionary={dictionary}
      pantryLabels={pantryLabels}
    />
  );
}

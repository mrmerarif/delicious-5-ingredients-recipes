
import Form from "next/form";
import Link from "next/link";

import { getCurrentUser } from "@/lib/auth/session";
import { getPantry } from "@/lib/pantry/inventory";
import { pantryCopy } from "@/lib/pantry/copy";
import { maxIngredients } from "@/lib/recipes/search";

import {
  getLocalizedIngredients,
} from "@/lib/recipes/getLocalizedIngredients";

import type { Locale } from "@/lib/i18n/config";

import PantrySearchPicker from "./PantrySearchPicker";

export default async function PantrySearch({
  locale,
}: {
  locale: Locale;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const text = pantryCopy[locale];

  const inventory = await getPantry(
    user.id
  ).catch(() => null);

  if (!inventory) {
    return (
      <p role="status" className="text-sm">
        {text.unavailable}
      </p>
    );
  }

  if (!inventory.length) {
    return (
      <Link
        href={`/${locale}/pantry`}
        className="block underline"
      >
        {text.title}
      </Link>
    );
  }

  // Preserve the original canonical ingredient
  // names stored in the user's pantry.
  const options = inventory.map(
    (item) => item.ingredient_name
  );

  // When the pantry contains more than five
  // ingredients, allow the user to select
  // which ingredients to use in the search.
  if (options.length > maxIngredients) {
    // Retrieve persistent translated labels
    // using the shared server-side service.
    //
    // This operation does not call Google.
    const localizedIngredients =
      await getLocalizedIngredients(
        options,
        locale
      );

    return (
      <PantrySearchPicker
        key={JSON.stringify(options)}
        locale={locale}
        options={options}
        localizedIngredients={localizedIngredients}
        limit={maxIngredients}
      />
    );
  }

  // When the pantry contains five ingredients
  // or fewer, preserve the original direct
  // search functionality.
  return (
    <Form
      action={`/${locale}/search`}
      scroll={false}
    >
      {options.map((name) => (
        <input
          key={name}
          type="hidden"
          name="ingredients"
          value={name}
        />
      ))}

      <button
        type="submit"
        className="btn-accent"
      >
        {text.use}
      </button>
    </Form>
  );
}

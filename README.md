# delicious-5-ingredients-recipes
CSE 499 Senior Project – A recipe search website that helps users discover meals using one or more ingredients.

## Recipe search coverage

TheMealDB v1 provides separate name, single-ingredient, and category searches.
The app intersects the returned recipe IDs for exact matches. Native
multi-ingredient filtering requires supporter access. The v1 results depend on
the provider's catalog, ingredient labels, and returned lists. The app does not
infer that Rice matches every rice variety, and an empty intersection does not
prove that no such recipe exists.

For example, TheMealDB's Rice filter includes Arroz con Leche Recipe (53522).
With Dessert selected, that recipe can only count as exact if its ID also appears
in the Dessert filter response. To investigate a missing recipe, compare
`filter.php?i=rice` with `filter.php?c=Dessert`, then check the recipe's
category and ingredient labels using `lookup.php?i=<id>`.

When a filtered search returns fewer than five exact matches, the app uses the
same API results to offer similar recipes. These keep the selected category,
rank name matches first and then by ingredient overlap, and state which filters
were relaxed. If no category was selected and these suggestions leave gaps,
the app uses the categories of up to two exact matches to suggest more recipes.
Remaining slots use the site's Supabase visit rankings when
available. Suggestions exclude duplicates, and five results are a target.
Failed API requests show a search error separately from a successful search
with no exact matches.

[TheMealDB API guide](https://www.themealdb.com/docs_api_guide.php)

## Favorite Quote

"Great things are done by a series of small things brought together."
— Vincent van Gogh

"Code never lies, comments sometimes do."
— Ron Jeffries

## Authentication (Sign up / Sign in)

Email + password accounts with Supabase Auth.

- Pages: `/{locale}/signup` and `/{locale}/login` (links are in the header, which also shows a Sign out button when signed in).
- Tokens are kept in httpOnly cookies. `proxy.ts` refreshes them automatically so users stay signed in.
- Sign up creates a row in `public.profiles` (migration `20261125000000_create_profiles.sql`).

### Setup

1. Add `SUPABASE_PUBLISHABLE_KEY` to `.env.local` (Supabase dashboard → Project Settings → API Keys). See `.env.example`.
2. Run the new migration (`supabase db push`, or paste it into the SQL Editor).
3. Supabase dashboard → Authentication → Sign In / Providers → Email: keep it enabled. For quick testing you can turn **Confirm email** off; with it on, users must click the email link before signing in.

### Saving data for the signed-in user

```ts
import { getCurrentUser, getUserSupabase, requireUser } from "@/lib/auth/session";

// API route: reject signed-out users
const user = await getCurrentUser();
if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

// Query as the user, so RLS applies (rows need a user_id column)
const supabase = await getUserSupabase();
await supabase!.from("meal_plans").insert({ user_id: user.id, /* ... */ });

// Page that requires login (redirects to /{locale}/login and back)
const user = await requireUser(locale, `/${locale}/meal-planner`);
```

For a new per-user table, add `user_id uuid not null references auth.users (id) on delete cascade`, enable RLS, and add policies with `using ((select auth.uid()) = user_id)`. See the profiles migration for an example.

## Community and My Account

- `/[locale]/community` explains how the community works in EN/ES/PT. Signed-in users can submit a recipe (1 to 5 ingredients), see their own submissions with a review status, and withdraw pending ones. Submissions are private until reviewed, so there are no unmoderated public posts.
- `/[locale]/account` lets a signed-in user see their email and member date, update the display name shown in the header, and jump to their pantry, community recipes and meal planner. The display name is saved to `public.profiles`.
- `/[locale]/privacy`, `/[locale]/terms` and `/[locale]/contact` back the footer links.

### Setup

Run the migration `20261203000000_create_community_recipes.sql` (`supabase db push`, or paste it into the SQL Editor). It creates `public.community_recipes` with RLS so each user can only read, add and withdraw their own submissions. To approve a recipe, update its `status` to `approved` from the dashboard (service role).

Apply `20261203000100_backfill_profiles.sql` to create missing profiles for older accounts. Existing profiles are preserved.

The shared translation cache is defined in `20261203000200_create_shared_translation_cache.sql`. If you already applied the shared-cache SQL in the Dashboard, verify that the table and both reservation functions exist before applying migrations again.

Environment variables used: `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (server only) and `SUPABASE_PUBLISHABLE_KEY` (sign in / sign up). Make sure all three are set in Vercel for Production and Preview.

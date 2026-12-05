# delicious-5-ingredients-recipes
CSE 499 Senior Project – A recipe search website that helps users discover meals using one or more ingredients.

**[Try the live app](https://delicious-5-ingredients-recipes.vercel.app/)**

## Run the project locally

You need Git, **Node.js 22 or newer**, and npm. From the repository root:

```sh
npm ci
```

1. Create `.env.local` from `.env.example`. In PowerShell, run
   `Copy-Item .env.example .env.local`. On macOS or Linux, run
   `cp .env.example .env.local`.
2. For the full app, add the following values from the same Supabase project:

   | Variable | Value |
   | --- | --- |
   | `SUPABASE_URL` | The project's API URL |
   | `SUPABASE_PUBLISHABLE_KEY` | The project's publishable key for sign-up, sign-in, and user-scoped queries |
   | `SUPABASE_SECRET_KEY` | The project's server-only secret key for visits and translation services |

   Keep real keys in `.env.local`, which Git ignores. The public recipe search
   uses TheMealDB and can run without Supabase. Sign-in, pantry, Community
   submissions, visit rankings, and cached translations require Supabase.
3. For a **new** Supabase project, enable email sign-in and apply the SQL files in
   [`supabase/migrations/`](supabase/migrations) in filename order. If using an
   existing team project, check which migrations have been applied before
   running SQL. The team project has used SQL Editor, so the CLI migration
   history may differ from the schema already in place.
4. Start the development server:

   ```sh
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). Try
   [Recipes](http://localhost:3000/en/search) as a visitor or sign in to use
   [My Pantry](http://localhost:3000/en/pantry). Restart the server after editing
   environment variables.

TheMealDB uses its educational test endpoint by default. Set
`RECIPE_API_BASE_URL` to your team's provider endpoint if needed.
Automatic Google translation is optional. Leave
`ENABLE_AUTOMATIC_RECIPE_TRANSLATION=false` for basic setup. To enable it,
configure `GOOGLE_TRANSLATE_API_KEY`, apply the translation migrations, and set
the flag to `true`. Existing cached translations can still be used when new
automatic translations are disabled.

Run `npm run lint` for lint checks. To run the production build locally, run
`npm run build` followed by `npm start`.

## Search and My Pantry

- **Search:** The [search form](components/recipes/RecipeSearchForm.tsx) places
  recipe name, selected ingredients, and category in the URL. The server
  resolves localized selections to TheMealDB's values, and
  [`rankSearch`](lib/recipes/search.ts) compares results by recipe ID. With one
  ingredient there is one ingredient list. With several, an exact match must
  appear in each selected ingredient list and meet any active name and category
  filters. The results show recipe titles, images when available, and links to
  details. Related and popular suggestions have their own sections.
- **My Pantry:** A signed-in user finds ingredients in the TheMealDB catalog
  through the [pantry picker](components/recipes/PantryControls.tsx). The picker
  displays localized labels and sends the provider ingredient keys to the
  [server actions](lib/pantry/actions.ts). The actions validate the selection and
  add or remove rows in Supabase under the account's user ID. Row-level security
  protects each user's inventory. Switching languages changes the displayed
  labels while keeping the same saved ingredients.
- **Use my pantry:** The [search shortcut](components/recipes/PantrySearch.tsx)
  reads the inventory from Supabase and submits the saved ingredients through
  the normal search route. It searches directly for one to five ingredients.
  For a larger pantry, the user chooses up to five to include.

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

import { getRecipeById } from "@/lib/recipes/getRecipeById";

export async function GET(request: Request) {
  const ids = [...new Set(new URL(request.url).searchParams.getAll("id"))];
  if (!ids.length || ids.length > 10 || ids.some((id) => !/^\d{1,20}$/.test(id))) {
    return Response.json({ error: "Expected 1 to 10 recipe IDs" }, { status: 400 });
  }

  const recipes = await Promise.all(ids.map(async (id) => {
    const recipe = await getRecipeById(id);
    return { id, ingredients: recipe?.ingredients ?? null };
  }));

  return Response.json({ recipes });
}

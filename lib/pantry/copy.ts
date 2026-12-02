export const pantryCopy = {
  en: {
    onHand: "On hand", missing: "Missing from pantry",
    title: "My pantry", intro: "Keep track of the ingredients you have at home.",
    ingredient: "Find an ingredient", add: "Add", remove: "Remove", empty: "Your pantry is empty.",
    unavailable: "Could not load your pantry. Please try again.", optionsError: "Ingredient choices are temporarily unavailable.",
    saveError: "Could not save the change. Please try again.", use: "Use my pantry",
    choose: "Choose up to five pantry ingredients. Recipes must match all selected ingredients.",
    search: "Find recipes", groups: ["Proteins", "Produce", "Grains & starches", "Other"],
  },
  es: {
    onHand: "En tu despensa", missing: "Falta en tu despensa",
    title: "Mi despensa", intro: "Lleva un registro de los ingredientes que tienes en casa.",
    ingredient: "Buscar un ingrediente", add: "Añadir", remove: "Quitar", empty: "Tu despensa está vacía.",
    unavailable: "No se pudo cargar tu despensa. Inténtalo de nuevo.", optionsError: "Las opciones de ingredientes no están disponibles.",
    saveError: "No se pudo guardar el cambio. Inténtalo de nuevo.", use: "Usar mi despensa",
    choose: "Elige hasta cinco ingredientes. Las recetas deben incluir todos los seleccionados.",
    search: "Buscar recetas", groups: ["Proteínas", "Frutas y verduras", "Cereales y almidones", "Otros"],
  },
  "pt-BR": {
    onHand: "Na sua despensa", missing: "Falta na sua despensa",
    title: "Minha despensa", intro: "Organize os ingredientes que você tem em casa.",
    ingredient: "Buscar um ingrediente", add: "Adicionar", remove: "Remover", empty: "Sua despensa está vazia.",
    unavailable: "Não foi possível carregar sua despensa. Tente novamente.", optionsError: "As opções de ingredientes estão indisponíveis.",
    saveError: "Não foi possível salvar a alteração. Tente novamente.", use: "Usar minha despensa",
    choose: "Escolha até cinco ingredientes. As receitas devem incluir todos os selecionados.",
    search: "Buscar receitas", groups: ["Proteínas", "Frutas e verduras", "Grãos e amidos", "Outros"],
  },
};

export function ingredientGroup(name: string) {
  if (/\b(chicken|beef|pork|lamb|turkey|salmon|tuna|fish|prawn|shrimp|eggs?|tofu|beans|lentils|chickpeas)\b/i.test(name)) return 0;
  if (/\b(apples?|bananas?|pears?|oranges?|lemons?|limes?|onions?|garlic|tomato(?:es)?|carrots?|peppers?|spinach|lettuce|broccoli|mushrooms?|cucumber|celery|cabbage|courgettes?|zucchini)\b/i.test(name)) return 1;
  if (/\b(rice|pasta|noodles?|flour|bread|potato(?:es)?|oats|quinoa|couscous|barley)\b/i.test(name)) return 2;
  return 3;
}

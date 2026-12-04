import type { Locale } from "@/lib/i18n/config";

export const maxCommunityIngredients = 5;

export type CommunityStatus = "pending" | "approved" | "rejected";

export type CommunityErrorCode =
  | "titleLength"
  | "ingredientsCount"
  | "instructionsLength"
  | "saveFailed";

export type CommunityCopy = {
  title: string;
  intro: string;
  howTitle: string;
  steps: { title: string; text: string }[];
  guidelinesTitle: string;
  guidelines: string[];
  signedOutTitle: string;
  signedOutText: string;
  formTitle: string;
  formIntro: string;
  recipeTitle: string;
  ingredient: (position: number) => string;
  ingredientsLegend: string;
  ingredientsHint: string;
  instructions: string;
  submit: string;
  submitted: string;
  withdrawn: string;
  myRecipesTitle: string;
  noRecipes: string;
  withdraw: string;
  submittedOn: string;
  status: Record<CommunityStatus, string>;
  unavailable: string;
  errors: Record<CommunityErrorCode, string>;
};

export const communityCopy: Record<Locale, CommunityCopy> = {
  en: {
    title: "Community",
    intro: "Share your favorite homemade recipes made with 5 ingredients or fewer, and find inspiration from other home cooks.",
    howTitle: "How it works",
    steps: [
      { title: "Pick up to 5 ingredients", text: "Simple recipes are easier to cook, share and translate." },
      { title: "Write the steps", text: "Explain how to cook it so anyone can follow along." },
      { title: "We review it", text: "Our team checks every recipe before it is shared with the community." },
    ],
    guidelinesTitle: "Community guidelines",
    guidelines: [
      "Share recipes you have cooked yourself.",
      "Use up to 5 main ingredients (salt, pepper, water and oil don't count).",
      "Be clear and kind. No links, ads or personal information.",
    ],
    signedOutTitle: "Join the community",
    signedOutText: "Sign in or create a free account to submit your recipes and track their review.",
    formTitle: "Submit a recipe",
    formIntro: "Your recipe will stay private until our team reviews it.",
    recipeTitle: "Recipe name",
    ingredient: (position) => `Ingredient ${position}`,
    ingredientsLegend: "Ingredients",
    ingredientsHint: "Add between 1 and 5 ingredients.",
    instructions: "Instructions",
    submit: "Submit a recipe",
    submitted: "Thank you! Your recipe was submitted for review.",
    withdrawn: "Your recipe was withdrawn.",
    myRecipesTitle: "My recipes",
    noRecipes: "You haven't submitted any recipes yet.",
    withdraw: "Withdraw",
    submittedOn: "Submitted on",
    status: { pending: "Pending review", approved: "Approved", rejected: "Not approved" },
    unavailable: "Community recipes are unavailable right now. Please try again later.",
    errors: {
      titleLength: "The recipe name must be 3 to 80 characters.",
      ingredientsCount: "Add between 1 and 5 ingredients (up to 60 characters each).",
      instructionsLength: "Instructions must be 10 to 2,000 characters.",
      saveFailed: "We couldn't save your recipe. Please try again.",
    },
  },
  es: {
    title: "Comunidad",
    intro: "Comparte tus recetas caseras favoritas con 5 ingredientes o menos e inspírate con otros cocineros.",
    howTitle: "Cómo funciona",
    steps: [
      { title: "Elige hasta 5 ingredientes", text: "Las recetas sencillas son más fáciles de cocinar, compartir y traducir." },
      { title: "Escribe los pasos", text: "Explica cómo prepararla para que cualquiera pueda seguirla." },
      { title: "La revisamos", text: "Nuestro equipo revisa cada receta antes de compartirla con la comunidad." },
    ],
    guidelinesTitle: "Normas de la comunidad",
    guidelines: [
      "Comparte recetas que hayas cocinado tú mismo.",
      "Usa hasta 5 ingredientes principales (sal, pimienta, agua y aceite no cuentan).",
      "Sé claro y amable. Sin enlaces, anuncios ni datos personales.",
    ],
    signedOutTitle: "Únete a la comunidad",
    signedOutText: "Inicia sesión o crea una cuenta gratis para enviar tus recetas y seguir su revisión.",
    formTitle: "Enviar una receta",
    formIntro: "Tu receta será privada hasta que nuestro equipo la revise.",
    recipeTitle: "Nombre de la receta",
    ingredient: (position) => `Ingrediente ${position}`,
    ingredientsLegend: "Ingredientes",
    ingredientsHint: "Agrega entre 1 y 5 ingredientes.",
    instructions: "Instrucciones",
    submit: "Enviar una receta",
    submitted: "¡Gracias! Tu receta fue enviada para revisión.",
    withdrawn: "Tu receta fue retirada.",
    myRecipesTitle: "Mis recetas",
    noRecipes: "Todavía no has enviado recetas.",
    withdraw: "Retirar",
    submittedOn: "Enviada el",
    status: { pending: "Pendiente de revisión", approved: "Aprobada", rejected: "No aprobada" },
    unavailable: "Las recetas de la comunidad no están disponibles. Inténtalo más tarde.",
    errors: {
      titleLength: "El nombre de la receta debe tener de 3 a 80 caracteres.",
      ingredientsCount: "Agrega entre 1 y 5 ingredientes (hasta 60 caracteres cada uno).",
      instructionsLength: "Las instrucciones deben tener de 10 a 2000 caracteres.",
      saveFailed: "No pudimos guardar tu receta. Inténtalo de nuevo.",
    },
  },
  "pt-BR": {
    title: "Comunidade",
    intro: "Compartilhe suas receitas caseiras favoritas com 5 ingredientes ou menos e inspire-se com outros cozinheiros.",
    howTitle: "Como funciona",
    steps: [
      { title: "Escolha até 5 ingredientes", text: "Receitas simples são mais fáceis de cozinhar, compartilhar e traduzir." },
      { title: "Escreva o modo de preparo", text: "Explique como fazer para que qualquer pessoa consiga seguir." },
      { title: "Nós revisamos", text: "Nossa equipe revisa cada receita antes de compartilhá-la com a comunidade." },
    ],
    guidelinesTitle: "Regras da comunidade",
    guidelines: [
      "Compartilhe receitas que você mesmo já preparou.",
      "Use até 5 ingredientes principais (sal, pimenta, água e óleo não contam).",
      "Seja claro e gentil. Sem links, anúncios ou dados pessoais.",
    ],
    signedOutTitle: "Participe da comunidade",
    signedOutText: "Entre ou crie uma conta grátis para enviar suas receitas e acompanhar a revisão.",
    formTitle: "Enviar receita",
    formIntro: "Sua receita ficará privada até nossa equipe revisá-la.",
    recipeTitle: "Nome da receita",
    ingredient: (position) => `Ingrediente ${position}`,
    ingredientsLegend: "Ingredientes",
    ingredientsHint: "Adicione de 1 a 5 ingredientes.",
    instructions: "Modo de preparo",
    submit: "Enviar receita",
    submitted: "Obrigado! Sua receita foi enviada para revisão.",
    withdrawn: "Sua receita foi retirada.",
    myRecipesTitle: "Minhas receitas",
    noRecipes: "Você ainda não enviou nenhuma receita.",
    withdraw: "Retirar",
    submittedOn: "Enviada em",
    status: { pending: "Aguardando revisão", approved: "Aprovada", rejected: "Não aprovada" },
    unavailable: "As receitas da comunidade estão indisponíveis agora. Tente novamente mais tarde.",
    errors: {
      titleLength: "O nome da receita deve ter de 3 a 80 caracteres.",
      ingredientsCount: "Adicione de 1 a 5 ingredientes (até 60 caracteres cada).",
      instructionsLength: "O modo de preparo deve ter de 10 a 2.000 caracteres.",
      saveFailed: "Não foi possível salvar sua receita. Tente novamente.",
    },
  },
};

export function isCommunityError(value: unknown): value is CommunityErrorCode {
  return (
    value === "titleLength" ||
    value === "ingredientsCount" ||
    value === "instructionsLength" ||
    value === "saveFailed"
  );
}

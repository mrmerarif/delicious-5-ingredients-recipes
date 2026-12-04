
import type { Locale } from "./config";

const ingredients: Record<string, [string, string]> = {
  "chicken": ["Pollo", "Frango"],
  "chicken breast": ["Pechuga de pollo", "Peito de frango"],
  "chicken breasts": ["Pechugas de pollo", "Peitos de frango"],
  "chicken thighs": ["Muslos de pollo", "Sobrecoxas de frango"],
  "beef": ["Carne de res", "Carne bovina"],
  "ground beef": ["Carne molida", "Carne moída"],
  "minced beef": ["Carne molida", "Carne moída"],
  "pork": ["Cerdo", "Carne suína"],
  "lamb": ["Cordero", "Cordeiro"],
  "turkey": ["Pavo", "Peru"],
  "bacon": ["Tocino", "Bacon"],
  "ham": ["Jamón", "Presunto"],
  "sausage": ["Salchicha", "Linguiça"],
  "fish": ["Pescado", "Peixe"],
  "salmon": ["Salmón", "Salmão"],
  "tuna": ["Atún", "Atum"],
  "shrimp": ["Camarones", "Camarão"],
  "prawns": ["Camarones", "Camarões"],
  "egg": ["Huevo", "Ovo"],
  "eggs": ["Huevos", "Ovos"],
  "milk": ["Leche", "Leite"],
  "butter": ["Mantequilla", "Manteiga"],
  "cheese": ["Queso", "Queijo"],
  "cream": ["Crema", "Creme de leite"],
  "yogurt": ["Yogur", "Iogurte"],
  "sour cream": ["Crema agria", "Creme azedo"],
  "cream cheese": ["Queso crema", "Cream cheese"],
  "onion": ["Cebolla", "Cebola"],
  "onions": ["Cebollas", "Cebolas"],
  "red onion": ["Cebolla morada", "Cebola roxa"],
  "garlic": ["Ajo", "Alho"],
  "garlic cloves": ["Dientes de ajo", "Dentes de alho"],
  "tomato": ["Tomate", "Tomate"],
  "tomatoes": ["Tomates", "Tomates"],
  "potato": ["Papa", "Batata"],
  "potatoes": ["Papas", "Batatas"],
  "sweet potatoes": ["Camotes", "Batatas-doces"],
  "carrot": ["Zanahoria", "Cenoura"],
  "carrots": ["Zanahorias", "Cenouras"],
  "celery": ["Apio", "Aipo"],
  "broccoli": ["Brócoli", "Brócolis"],
  "cauliflower": ["Coliflor", "Couve-flor"],
  "spinach": ["Espinaca", "Espinafre"],
  "lettuce": ["Lechuga", "Alface"],
  "cabbage": ["Repollo", "Repolho"],
  "cucumber": ["Pepino", "Pepino"],
  "mushrooms": ["Champiñones", "Cogumelos"],
  "zucchini": ["Calabacín", "Abobrinha"],
  "courgettes": ["Calabacines", "Abobrinhas"],
  "aubergine": ["Berenjena", "Berinjela"],
  "eggplant": ["Berenjena", "Berinjela"],
  "avocado": ["Aguacate", "Abacate"],
  "corn": ["Maíz", "Milho"],
  "peas": ["Guisantes", "Ervilhas"],
  "green beans": ["Ejotes", "Vagem"],
  "bell pepper": ["Pimiento", "Pimentão"],
  "red pepper": ["Pimiento rojo", "Pimentão vermelho"],
  "green pepper": ["Pimiento verde", "Pimentão verde"],
  "apple": ["Manzana", "Maçã"],
  "apples": ["Manzanas", "Maçãs"],
  "banana": ["Plátano", "Banana"],
  "bananas": ["Plátanos", "Bananas"],
  "orange": ["Naranja", "Laranja"],
  "lemon": ["Limón amarillo", "Limão-siciliano"],
  "lime": ["Limón verde", "Limão-taiti"],
  "pineapple": ["Piña", "Abacaxi"],
  "strawberries": ["Fresas", "Morangos"],
  "blueberries": ["Arándanos", "Mirtilos"],
  "rice": ["Arroz", "Arroz"],
  "white rice": ["Arroz blanco", "Arroz branco"],
  "brown rice": ["Arroz integral", "Arroz integral"],
  "pasta": ["Pasta", "Massa"],
  "spaghetti": ["Espagueti", "Espaguete"],
  "noodles": ["Fideos", "Macarrão"],
  "bread": ["Pan", "Pão"],
  "flour": ["Harina", "Farinha"],
  "all purpose flour": ["Harina de trigo", "Farinha de trigo"],
  "plain flour": ["Harina de trigo", "Farinha de trigo"],
  "corn flour": ["Harina de maíz", "Farinha de milho"],
  "cornstarch": ["Maicena", "Amido de milho"],
  "oats": ["Avena", "Aveia"],
  "beans": ["Frijoles", "Feijão"],
  "black beans": ["Frijoles negros", "Feijão preto"],
  "lentils": ["Lentejas", "Lentilhas"],
  "chickpeas": ["Garbanzos", "Grão-de-bico"],
  "tofu": ["Tofu", "Tofu"],
  "salt": ["Sal", "Sal"],
  "black pepper": ["Pimienta negra", "Pimenta-do-reino"],
  "sugar": ["Azúcar", "Açúcar"],
  "brown sugar": ["Azúcar morena", "Açúcar mascavo"],
  "honey": ["Miel", "Mel"],
  "olive oil": ["Aceite de oliva", "Azeite de oliva"],
  "vegetable oil": ["Aceite vegetal", "Óleo vegetal"],
  "vinegar": ["Vinagre", "Vinagre"],
  "soy sauce": ["Salsa de soja", "Molho de soja"],
  "tomato sauce": ["Salsa de tomate", "Molho de tomate"],
  "tomato paste": ["Pasta de tomate", "Extrato de tomate"],
  "mayonnaise": ["Mayonesa", "Maionese"],
  "mustard": ["Mostaza", "Mostarda"],
  "cumin": ["Comino", "Cominho"],
  "paprika": ["Pimentón", "Páprica"],
  "oregano": ["Orégano", "Orégano"],
  "basil": ["Albahaca", "Manjericão"],
  "parsley": ["Perejil", "Salsinha"],
  "coriander": ["Cilantro", "Coentro"],
  "cilantro": ["Cilantro", "Coentro"],
  "ginger": ["Jengibre", "Gengibre"],
  "cinnamon": ["Canela", "Canela"],
  "turmeric": ["Cúrcuma", "Cúrcuma"],
  "rosemary": ["Romero", "Alecrim"],
  "thyme": ["Tomillo", "Tomilho"],
  "bay leaf": ["Hoja de laurel", "Folha de louro"],
  "water": ["Agua", "Água"],
  "chicken stock": ["Caldo de pollo", "Caldo de frango"],
  "beef stock": ["Caldo de res", "Caldo de carne"],
  "vegetable stock": ["Caldo de verduras", "Caldo de legumes"],
  "coconut milk": ["Leche de coco", "Leite de coco"],
  "baking powder": ["Polvo para hornear", "Fermento em pó"],
  "baking soda": ["Bicarbonato de sodio", "Bicarbonato de sódio"],
  "yeast": ["Levadura", "Fermento biológico"],
  "vanilla extract": ["Extracto de vainilla", "Extrato de baunilha"],
  "chocolate": ["Chocolate", "Chocolate"],
  "almonds": ["Almendras", "Amêndoas"],
  "peanuts": ["Cacahuates", "Amendoim"],
  "achiote paste": ["Pasta de achiote", "Pasta de urucum"],
  "achiote seeds": ["Semillas de achiote", "Sementes de urucum"],
};

export function normalizeVocabulary(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/_/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function localizeIngredient(
  value: string,
  locale: Locale
): string {
  if (locale === "en") return value;

  const key = normalizeVocabulary(value);

  return (
    ingredients[key]?.[locale === "es" ? 0 : 1] ??
    value
  );
}

export function matchesIngredient(
  value: string,
  query: string,
  locale: Locale
): boolean {
  const search = normalizeVocabulary(query);

  if (!search) return true;

  const original = normalizeVocabulary(value);
  const localized = normalizeVocabulary(
    localizeIngredient(value, locale)
  );

  const translations = ingredients[original] ?? [];

  return (
    original.includes(search) ||
    localized.includes(search) ||
    translations.some((translation) =>
      normalizeVocabulary(translation).includes(search)
    )
  );
}

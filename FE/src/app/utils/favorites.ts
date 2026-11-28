export interface FavoriteRecipe {
  id: string;
  name: string;
  calories: number;
  cookTime?: number;
  cookingTime?: number;
  servings?: number;
  image?: string;
  ingredients?: string[];
  ingredientsList?: string[];
  available_ingredients?: string[];
  missing_ingredients?: string[];
  instructions?: string[];
  nutrition?: { protein: number; carbs: number; fat: number };
  savedAt: string;
}

const STORAGE_KEY = "smartchef_favorites";

export function getFavorites(): FavoriteRecipe[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function isFavorite(name: string): boolean {
  if (!name) return false;
  const list = getFavorites();
  return list.some((item) => item.name.toLowerCase() === name.toLowerCase());
}

export function toggleFavorite(recipe: any): boolean {
  if (!recipe || !recipe.name) return false;
  const list = getFavorites();
  const existingIndex = list.findIndex(
    (item) => item.name.toLowerCase() === recipe.name.toLowerCase()
  );

  if (existingIndex >= 0) {
    list.splice(existingIndex, 1);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return false; // Removed
  } else {
    const newItem: FavoriteRecipe = {
      id: recipe.id || String(Date.now()),
      name: recipe.name,
      calories: recipe.calories || 250,
      cookTime: recipe.cookTime || recipe.cookingTime || 20,
      cookingTime: recipe.cookTime || recipe.cookingTime || 20,
      servings: recipe.servings || 2,
      image: recipe.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
      ingredients: recipe.ingredientsList || recipe.ingredients || [],
      ingredientsList: recipe.ingredientsList || recipe.ingredients || [],
      available_ingredients: recipe.available_ingredients || [],
      missing_ingredients: recipe.missing_ingredients || [],
      instructions: recipe.instructions || [],
      nutrition: recipe.nutrition,
      savedAt: new Date().toISOString(),
    };
    list.unshift(newItem);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true; // Added
  }
}

export function removeFavorite(name: string): FavoriteRecipe[] {
  const list = getFavorites().filter(
    (item) => item.name.toLowerCase() !== name.toLowerCase()
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return list;
}
